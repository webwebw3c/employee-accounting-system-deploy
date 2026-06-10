import { Add, ContentCopy, Delete, DeleteSweep, Link as LinkIcon, ToggleOff, ToggleOn } from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  Grid2 as Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { testingApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNotification } from '../hooks/useNotification';
import { TestCategory, TestLink, TestResult } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

export function TestingPage() {
  const { notify } = useNotification();
  const [categories, setCategories] = useState<TestCategory[]>([]);
  const [links, setLinks] = useState<TestLink[]>([]);
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('Тестирование кандидатов');
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [deleteResultId, setDeleteResultId] = useState<number | null>(null);
  const [clearMode, setClearMode] = useState<'all' | 'failed' | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [categoryData, linkData, resultData] = await Promise.all([
        testingApi.categories(),
        testingApi.links(),
        testingApi.results({ search, categoryId: categoryId || undefined })
      ]);
      setCategories(categoryData);
      setLinks(linkData);
      setResults(resultData);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [categoryId, notify, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const summary = useMemo(() => {
    const passed = results.filter((item) => item.passed).length;
    const average = results.length ? Math.round(results.reduce((sum, item) => sum + item.percentage, 0) / results.length) : 0;
    return { total: results.length, passed, failed: results.length - passed, average };
  }, [results]);

  const createLink = async () => {
    try {
      const link = await testingApi.createLink({ title, expiresInDays });
      await navigator.clipboard.writeText(link.publicUrl);
      notify('Ссылка создана и скопирована', 'success');
      setTitle('Тестирование кандидатов');
      setExpiresInDays(30);
      await loadData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const copyLink = async (link: TestLink) => {
    await navigator.clipboard.writeText(link.publicUrl);
    notify('Ссылка скопирована', 'success');
  };

  const toggleLink = async (id: number) => {
    try {
      await testingApi.toggleLink(id);
      await loadData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const deleteLink = async (id: number) => {
    try {
      await testingApi.deleteLink(id);
      notify('Ссылка удалена', 'success');
      await loadData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const deleteResult = async () => {
    if (!deleteResultId) return;
    try {
      await testingApi.deleteResult(deleteResultId);
      notify('Результат удален', 'success');
      setDeleteResultId(null);
      await loadData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const clearResults = async () => {
    if (!clearMode) return;
    try {
      const response = await testingApi.clearResults(clearMode === 'failed');
      notify(`Очищено результатов: ${response.deleted}`, 'success');
      setClearMode(null);
      await loadData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Тестирование кандидатов"
        subtitle="Ссылки для прохождения тестов, автоматический подсчет баллов и хранение результатов кандидатов"
      />

      <Grid container spacing={2} mb={2}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Всего результатов</Typography>
              <Typography variant="h3">{summary.total}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Прошли тест</Typography>
              <Typography variant="h3" color="success.main">{summary.passed}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Не прошли</Typography>
              <Typography variant="h3" color="error.main">{summary.failed}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Средний балл</Typography>
              <Typography variant="h3">{summary.average}%</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h4" mb={2}>Создать ссылку тестирования</Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField fullWidth label="Название ссылки" value={title} onChange={(event) => setTitle(event.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              fullWidth
              type="number"
              label="Срок действия, дней"
              value={expiresInDays}
              onChange={(event) => setExpiresInDays(Number(event.target.value))}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Button fullWidth variant="contained" startIcon={<Add />} sx={{ height: '100%' }} onClick={createLink}>
              Создать и скопировать
            </Button>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h4" mb={2}>Активные ссылки</Typography>
        {links.length === 0 ? (
          <EmptyState title="Ссылок пока нет" description="Создайте ссылку, чтобы отправить кандидату тестирование." />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Название</TableCell>
                <TableCell>Ссылка</TableCell>
                <TableCell>Срок</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Результатов</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {links.map((link) => (
                <TableRow key={link.id} hover>
                  <TableCell>{link.title}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <LinkIcon fontSize="small" color="primary" />
                      <Typography variant="body2" sx={{ maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {link.publicUrl}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>{link.expiresAt ? formatDate(link.expiresAt) : 'Без срока'}</TableCell>
                  <TableCell>
                    <Chip size="small" label={link.isActive ? 'Активна' : 'Отключена'} color={link.isActive ? 'success' : 'default'} />
                  </TableCell>
                  <TableCell>{link._count?.results ?? 0}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Скопировать">
                      <IconButton onClick={() => copyLink(link)}><ContentCopy fontSize="small" /></IconButton>
                    </Tooltip>
                    <Tooltip title={link.isActive ? 'Отключить' : 'Включить'}>
                      <IconButton onClick={() => toggleLink(link.id)}>{link.isActive ? <ToggleOn /> : <ToggleOff />}</IconButton>
                    </Tooltip>
                    <Tooltip title="Удалить ссылку">
                      <IconButton color="error" onClick={() => deleteLink(link.id)}><Delete fontSize="small" /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField fullWidth label="Поиск по ФИО, email, должности" value={search} onChange={(event) => setSearch(event.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FormControl fullWidth>
              <InputLabel>Направление</InputLabel>
              <Select label="Направление" value={categoryId} onChange={(event) => setCategoryId(event.target.value as number | '')}>
                <MenuItem value="">Все направления</MenuItem>
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button color="warning" variant="outlined" startIcon={<DeleteSweep />} onClick={() => setClearMode('failed')}>
                Очистить непройденные
              </Button>
              <Button color="error" variant="outlined" startIcon={<DeleteSweep />} onClick={() => setClearMode('all')}>
                Очистить все
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}><CircularProgress /></Box>
      ) : results.length === 0 ? (
        <EmptyState title="Результатов пока нет" description="Когда кандидат пройдет тест по ссылке, его балл появится здесь." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Дата</TableCell>
                <TableCell>Кандидат</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Направление</TableCell>
                <TableCell>Должность</TableCell>
                <TableCell>Балл</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {results.map((result) => (
                <TableRow key={result.id} hover>
                  <TableCell>{formatDate(result.finishedAt)}</TableCell>
                  <TableCell>{result.fullName}</TableCell>
                  <TableCell>{result.email}</TableCell>
                  <TableCell>{result.category?.name}</TableCell>
                  <TableCell>{result.desiredPosition}</TableCell>
                  <TableCell>
                    <Typography fontWeight={800}>{result.score}/{result.totalQuestions} ({result.percentage}%)</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={result.passed ? 'Прошел' : 'Не прошел'} color={result.passed ? 'success' : 'error'} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Удалить результат">
                      <IconButton color="error" onClick={() => setDeleteResultId(result.id)}><Delete fontSize="small" /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <ConfirmDialog
        open={Boolean(deleteResultId)}
        title="Удалить результат теста?"
        description="Результат кандидата будет удален из системы."
        onClose={() => setDeleteResultId(null)}
        onConfirm={deleteResult}
      />

      <ConfirmDialog
        open={Boolean(clearMode)}
        title={clearMode === 'failed' ? 'Очистить непройденные результаты?' : 'Очистить все результаты?'}
        description={clearMode === 'failed' ? 'Будут удалены только результаты кандидатов, которые не прошли тест.' : 'Будут удалены все сохраненные результаты тестирования.'}
        onClose={() => setClearMode(null)}
        onConfirm={clearResults}
      />
    </Box>
  );
}
