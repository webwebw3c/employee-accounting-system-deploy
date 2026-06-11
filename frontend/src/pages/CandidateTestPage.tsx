import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  FormControl,
  FormControlLabel,
  FormLabel,
  Grid2 as Grid,
  LinearProgress,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { testingApi } from '../api/endpoints';
import { TestCategory, TestQuestion } from '../types';
import { getErrorMessage } from '../utils/format';

type TestResultView = {
  id: number;
  fullName: string;
  category: string;
  desiredPosition: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
};

export function CandidateTestPage() {
  const { token = '' } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [linkTitle, setLinkTitle] = useState('Тестирование кандидата');
  const [categories, setCategories] = useState<TestCategory[]>([]);
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [desiredPosition, setDesiredPosition] = useState('');
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [result, setResult] = useState<TestResultView | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await testingApi.publicInfo(token);
        setLinkTitle(data.link.title);
        setCategories(data.categories);
        setCategoryId(data.categories[0]?.id ?? '');
        setDesiredPosition(data.categories[0]?.positionTitle ?? '');
      } catch (e) {
        setError(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const selectedCategory = useMemo(() => categories.find((category) => category.id === Number(categoryId)), [categories, categoryId]);
  const answeredCount = Object.keys(answers).length;
  const progress = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  const startTest = async () => {
    if (!fullName || !email || !categoryId || !desiredPosition) {
      setError('Заполните ФИО, email, направление и желаемую должность.');
      return;
    }
    try {
      setError('');
      const data = await testingApi.publicQuestions(token, Number(categoryId));
      setQuestions(data);
      setAnswers({});
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const submit = async () => {
    if (answeredCount < questions.length) {
      setError('Ответьте на все вопросы перед завершением теста.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const response = await testingApi.submitPublic(token, {
        fullName,
        email,
        categoryId: Number(categoryId),
        desiredPosition,
        answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId: Number(questionId), answer }))
      });
      setResult(response);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box minHeight="100vh" display="grid" sx={{ placeItems: 'center', background: '#f8fafc' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', py: 5, background: 'linear-gradient(135deg, #ecfeff 0%, #f8fafc 55%, #f0fdfa 100%)' }}>
      <Container maxWidth="lg">
        <Stack spacing={3}>
          <Card sx={{ borderRadius: 4 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h2">HR Pro Ledger</Typography>
              <Typography variant="h4" mt={1}>{linkTitle}</Typography>
              <Typography color="text.secondary" mt={1}>
                Выберите направление, пройдите 30 вопросов и сразу увидите свой результат. Балл автоматически сохранится в системе HR.
              </Typography>
            </CardContent>
          </Card>

          {error ? <Alert severity="error">{error}</Alert> : null}

          {result ? (
            <Card sx={{ borderRadius: 4 }}>
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h3" mb={1}>Тест завершен</Typography>
                <Typography color="text.secondary" mb={3}>{result.fullName}, ваш результат сохранен.</Typography>
                <Typography variant="h1" color={result.passed ? 'success.main' : 'error.main'}>
                  {result.score}/{result.totalQuestions}
                </Typography>
                <Typography variant="h4" mt={1}>{result.percentage}%</Typography>
                <Typography mt={2} fontWeight={800}>
                  {result.passed ? 'Тест пройден' : 'Тест не пройден'}
                </Typography>
                <Typography color="text.secondary" mt={1}>
                  Направление: {result.category}. Желаемая должность: {result.desiredPosition}
                </Typography>
              </CardContent>
            </Card>
          ) : questions.length === 0 ? (
            <Paper sx={{ p: 3, borderRadius: 4 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="ФИО" value={fullName} onChange={(event) => setFullName(event.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel>Направление</FormLabel>
                    {categories.length ? (
                      <RadioGroup
                        value={String(categoryId)}
                        onChange={(event) => {
                          const nextId = Number(event.target.value);
                          setCategoryId(nextId);
                          const nextCategory = categories.find((category) => category.id === nextId);
                          setDesiredPosition(nextCategory?.positionTitle ?? '');
                        }}
                      >
                        {categories.map((category) => (
                          <FormControlLabel
                            key={category.id}
                            value={String(category.id)}
                            control={<Radio />}
                            label={`${category.name} (${category.questionCount ?? 30} вопросов)`}
                          />
                        ))}
                      </RadioGroup>
                    ) : (
                      <Alert severity="warning">Направления тестирования пока недоступны.</Alert>
                    )}
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Желаемая должность" value={desiredPosition} onChange={(event) => setDesiredPosition(event.target.value)} />
                </Grid>
                <Grid size={12}>
                  <Alert severity="info">
                    Для направления “{selectedCategory?.name ?? '-'}” будет показано 30 вопросов. Проходной балл: 70%.
                  </Alert>
                </Grid>
                <Grid size={12}>
                  <Button size="large" variant="contained" onClick={startTest}>
                    Начать тест
                  </Button>
                </Grid>
              </Grid>
            </Paper>
          ) : (
            <Stack spacing={2}>
              <Paper sx={{ p: 2, borderRadius: 3, position: 'sticky', top: 12, zIndex: 2 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ xs: 'stretch', md: 'center' }} justifyContent="space-between" spacing={2}>
                  <Box flex={1}>
                    <Typography fontWeight={800}>Прогресс: {answeredCount}/{questions.length}</Typography>
                    <LinearProgress variant="determinate" value={progress} sx={{ mt: 1 }} />
                  </Box>
                  <Button variant="contained" onClick={submit} disabled={submitting}>
                    Завершить тест
                  </Button>
                </Stack>
              </Paper>

              {questions.map((question, index) => (
                <Paper key={question.id} sx={{ p: 3, borderRadius: 3 }}>
                  <FormControl>
                    <FormLabel>
                      <Typography fontWeight={800} color="text.primary">
                        {index + 1}. {question.questionText}
                      </Typography>
                    </FormLabel>
                    <RadioGroup
                      value={answers[question.id] ?? ''}
                      onChange={(event) => setAnswers((prev) => ({ ...prev, [question.id]: event.target.value as 'A' | 'B' | 'C' | 'D' }))}
                    >
                      <FormControlLabel value="A" control={<Radio />} label={question.optionA} />
                      <FormControlLabel value="B" control={<Radio />} label={question.optionB} />
                      <FormControlLabel value="C" control={<Radio />} label={question.optionC} />
                      <FormControlLabel value="D" control={<Radio />} label={question.optionD} />
                    </RadioGroup>
                  </FormControl>
                </Paper>
              ))}
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
