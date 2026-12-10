import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { jobService } from '../services/jobService';
import { testService } from '../services/testService';
import { useToast } from '../hooks/useToast';

export default function TestBuilderPage() {
  const toast = useToast();
  const [tests, setTests] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [mcqQuestions, setMcqQuestions] = useState([]);

  const [form, setForm] = useState({
    job_id: '',
    title: '',
    description: '',
    duration_minutes: 20,
    passing_score: 60,
  });
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);

  const loadAll = async () => {
    const [t, j, q] = await Promise.all([
      testService.listTests(),
      jobService.list({ mine: 'true', limit: 50 }),
      testService.listQuestions({ category: 'mcq', limit: 50 }),
    ]);
    setTests(t || []);
    setJobs(j.items || []);
    setMcqQuestions(q.items || []);
    if (!form.job_id && j.items?.[0]) {
      setForm((f) => ({ ...f, job_id: String(j.items[0].id) }));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateTest = async (e) => {
    e.preventDefault();
    if (selectedQuestionIds.length === 0) {
      toast.error('Select at least one MCQ question');
      return;
    }
    try {
      await testService.createTest({
        ...form,
        job_id: Number(form.job_id),
        questions: selectedQuestionIds.map((qid) => ({ question_id: qid, points: 10 })),
      });
      toast.success('Pre-screen assessment created');
      setForm((f) => ({ ...f, title: '', description: '' }));
      setSelectedQuestionIds([]);
      await loadAll();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Pre-Screen Assessments</h1>

        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateTest} className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold">Create Job MCQ Assessment</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Attach to Job</label>
              <select
                required
                value={form.job_id}
                onChange={(e) => setForm({ ...form, job_id: e.target.value })}
                className="input-field"
              >
                <option value="">Select job...</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Test Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Frontend Screening Quiz"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Duration (Minutes)"
                type="number"
                min="5"
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
              <Input
                label="Passing Score (%)"
                type="number"
                min="1"
                max="100"
                value={form.passing_score}
                onChange={(e) => setForm({ ...form, passing_score: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Select MCQ Questions</label>
              <div className="max-h-48 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                {mcqQuestions.map((q) => (
                  <label key={q.id} className="flex items-start gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedQuestionIds.includes(q.id)}
                      onChange={(e) =>
                        setSelectedQuestionIds((prev) =>
                          e.target.checked ? [...prev, q.id] : prev.filter((id) => id !== q.id)
                        )
                      }
                    />
                    <span>{q.title}</span>
                  </label>
                ))}
              </div>
            </div>

            <Button type="submit" className="w-full">
              <Plus className="h-4 w-4" /> Create Assessment
            </Button>
          </form>

          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold">Active Assessments</h2>
            <div className="space-y-3">
              {tests.map((t) => (
                <div key={t.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm">{t.title}</p>
                    <Badge variant="blue">{t.duration_minutes} min</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Job: {t.job?.title} • Questions: {t.testQuestions?.length || 0} • Pass: {t.passing_score}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
