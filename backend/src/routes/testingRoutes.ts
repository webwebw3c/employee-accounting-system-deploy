import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/asyncHandler';
import { authMiddleware } from '../middleware/auth';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { writeAuditLog } from '../services/auditService';
import { getClientIp } from '../utils/network';

const router = Router();

const createLinkSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(120).default('Ссылка тестирования кандидатов'),
    expiresInDays: z.number().int().min(1).max(365).optional()
  })
});

const submitSchema = z.object({
  body: z.object({
    fullName: z.string().min(3).max(160),
    email: z.string().email().max(160),
    categoryId: z.number().int().positive(),
    desiredPosition: z.string().min(2).max(120),
    answers: z.array(
      z.object({
        questionId: z.number().int().positive(),
        answer: z.enum(['A', 'B', 'C', 'D'])
      })
    ).min(1)
  })
});

function buildPublicUrl(req: { headers: Record<string, unknown> }, token: string) {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : 'http://localhost:5173';
  return `${origin}/test/${token}`;
}

async function getActiveLink(token: string) {
  const link = await prisma.testLink.findUnique({ where: { token } });
  if (!link || !link.isActive) return null;
  if (link.expiresAt && link.expiresAt < new Date()) return null;
  return link;
}

router.get(
  '/public/:token',
  asyncHandler(async (req, res) => {
    const link = await getActiveLink(String(req.params.token));
    if (!link) {
      return res.status(404).json({ message: 'Test link is not active or has expired' });
    }

    const categories = await prisma.testCategory.findMany({
      include: { _count: { select: { questions: true } } },
      orderBy: { id: 'asc' }
    });

    res.json({
      link: {
        token: link.token,
        title: link.title,
        expiresAt: link.expiresAt
      },
      categories: categories.map((category) => ({
        id: category.id,
        code: category.code,
        name: category.name,
        description: category.description,
        positionTitle: category.positionTitle,
        questionCount: category._count.questions
      }))
    });
  })
);

router.get(
  '/public/:token/questions',
  asyncHandler(async (req, res) => {
    const link = await getActiveLink(String(req.params.token));
    if (!link) {
      return res.status(404).json({ message: 'Test link is not active or has expired' });
    }

    const categoryId = Number(req.query.categoryId);
    if (!categoryId) {
      return res.status(400).json({ message: 'categoryId is required' });
    }

    const questions = await prisma.testQuestion.findMany({
      where: { categoryId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      take: 30,
      select: {
        id: true,
        questionText: true,
        optionA: true,
        optionB: true,
        optionC: true,
        optionD: true,
        sortOrder: true
      }
    });

    if (questions.length === 0) {
      return res.status(404).json({ message: 'Questions for selected category were not found' });
    }

    res.json(questions);
  })
);

router.post(
  '/public/:token/submit',
  validate(submitSchema),
  asyncHandler(async (req, res) => {
    const link = await getActiveLink(String(req.params.token));
    if (!link) {
      return res.status(404).json({ message: 'Test link is not active or has expired' });
    }

    const payload = req.body as z.infer<typeof submitSchema>['body'];
    const questions = await prisma.testQuestion.findMany({
      where: { categoryId: payload.categoryId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      take: 30
    });

    if (questions.length === 0) {
      return res.status(404).json({ message: 'Questions for selected category were not found' });
    }

    const answerMap = new Map(payload.answers.map((answer) => [answer.questionId, answer.answer]));
    const checkedAnswers = questions.map((question) => {
      const selected = answerMap.get(question.id) ?? '';
      const isCorrect = selected === question.correctOption;
      return {
        questionId: question.id,
        selected,
        correct: question.correctOption,
        isCorrect
      };
    });

    const score = checkedAnswers.filter((answer) => answer.isCorrect).length;
    const totalQuestions = questions.length;
    const percentage = Math.round((score / totalQuestions) * 10000) / 100;
    const passed = percentage >= 70;

    const result = await prisma.testResult.create({
      data: {
        testLinkId: link.id,
        categoryId: payload.categoryId,
        fullName: payload.fullName,
        email: payload.email,
        desiredPosition: payload.desiredPosition,
        score,
        totalQuestions,
        percentage,
        passed,
        answersJson: JSON.stringify(checkedAnswers),
        finishedAt: new Date(),
        ipAddress: getClientIp(req)
      },
      include: { category: true }
    });

    res.status(201).json({
      id: result.id,
      fullName: result.fullName,
      category: result.category.name,
      desiredPosition: result.desiredPosition,
      score: result.score,
      totalQuestions: result.totalQuestions,
      percentage: result.percentage,
      passed: result.passed
    });
  })
);

router.use(authMiddleware);

router.get(
  '/categories',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (_req, res) => {
    const categories = await prisma.testCategory.findMany({
      include: { _count: { select: { questions: true, results: true } } },
      orderBy: { id: 'asc' }
    });
    res.json(categories);
  })
);

router.get(
  '/links',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const links = await prisma.testLink.findMany({
      include: {
        createdBy: { select: { id: true, fullName: true, username: true } },
        _count: { select: { results: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(
      links.map((link) => ({
        ...link,
        publicUrl: buildPublicUrl(req, link.token)
      }))
    );
  })
);

router.post(
  '/links',
  authorize('ADMIN', 'DIRECTOR'),
  validate(createLinkSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body as z.infer<typeof createLinkSchema>['body'];
    const token = crypto.randomBytes(12).toString('hex').toUpperCase();
    const expiresAt = payload.expiresInDays ? new Date(Date.now() + payload.expiresInDays * 24 * 60 * 60 * 1000) : null;

    const link = await prisma.testLink.create({
      data: {
        token,
        title: payload.title,
        expiresAt,
        createdByUserId: req.user!.id
      }
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CREATE',
      entity: 'TEST_LINK',
      entityId: String(link.id),
      details: `Создана ссылка тестирования ${link.title}`,
      ipAddress: getClientIp(req)
    });

    res.status(201).json({ ...link, publicUrl: buildPublicUrl(req, link.token) });
  })
);

router.patch(
  '/links/:id/toggle',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.testLink.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Test link not found' });
    }

    const link = await prisma.testLink.update({
      where: { id },
      data: { isActive: !existing.isActive }
    });

    res.json({ ...link, publicUrl: buildPublicUrl(req, link.token) });
  })
);

router.delete(
  '/links/:id',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.testLink.delete({ where: { id } });
    await writeAuditLog({
      userId: req.user?.id,
      action: 'DELETE',
      entity: 'TEST_LINK',
      entityId: String(id),
      details: `Удалена ссылка тестирования ${id}`,
      ipAddress: getClientIp(req)
    });
    res.json({ message: 'Test link deleted' });
  })
);

router.get(
  '/results',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const search = String(req.query.search ?? '').trim();

    const results = await prisma.testResult.findMany({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(search
          ? {
              OR: [
                { fullName: { contains: search } },
                { email: { contains: search } },
                { desiredPosition: { contains: search } }
              ]
            }
          : {})
      },
      include: {
        category: true,
        testLink: true
      },
      orderBy: { finishedAt: 'desc' }
    });

    res.json(results);
  })
);

router.delete(
  '/results/:id',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await prisma.testResult.delete({ where: { id } });
    res.json({ message: 'Test result deleted' });
  })
);

router.delete(
  '/results',
  authorize('ADMIN', 'DIRECTOR'),
  asyncHandler(async (req, res) => {
    const failedOnly = req.query.failedOnly === 'true';
    const result = await prisma.testResult.deleteMany({
      where: failedOnly ? { passed: false } : {}
    });

    await writeAuditLog({
      userId: req.user?.id,
      action: 'CLEAR',
      entity: 'TEST_RESULT',
      entityId: failedOnly ? 'failed-only' : 'all',
      details: failedOnly ? 'Очищены только непройденные результаты тестирования' : 'Очищены все результаты тестирования',
      ipAddress: getClientIp(req)
    });

    res.json({ deleted: result.count });
  })
);

export default router;
