import { prisma } from '../config/prisma';

type AuditInput = {
  userId?: number;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
};

export async function writeAuditLog(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      userId: input.userId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      details: input.details,
      ipAddress: input.ipAddress
    }
  });
}
