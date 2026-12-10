import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import { testService } from '../services/testService';
import { useToast } from '../hooks/useToast';

export default function QuestionBankPage() {
  const toast = useToast();
  const [questions, setQuestions] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'coding',
    difficulty: 'medium',
    skill_tag: '',
    starter_code: '',
    language: 'javascript',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correct_answer: 'A',
  });

  const loadQuestions = () => {
    testService
      .listQuestions({ category: categoryFilter || undefined, limit: 50 })
      .then((res) => setQuestions(res.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadQuestions();
  }, [categoryFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: form.title,
        description: form.description,
        category: form.category,
        difficulty: form.difficulty,
        skill_tag: form.skill_tag || null,
        language: form.language,
        starter_code: form.category === 'coding' ? form.starter_code : null,
        options:
          form.category === 'mcq'
            ? [
                { id: 'A', text: form.optionA },
                { id: 'B', text: form.optionB },
                { id: 'C', text: form.optionC },
                { id: 'D', text: form.optionD },
              ]
            : null,
        correct_answer: form.category === 'mcq' ? form.correct_answer : null,
      };
      await testService.createQuestion(payload);
      toast.success('Question added to bank');
      setModalOpen(false);
      loadQuestions();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Question Bank</h1>
            <p className="text-sm text-slate-500">Coding challenges, MCQs, and system design prompts.</p>
          </div>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Question
          </Button>
        </div>

        <div className="flex gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field w-48"
          >
            <option value="">All Categories</option>
            <option value="coding">Coding</option>
            <option value="mcq">MCQ</option>
            <option value="system_design">System Design</option>
            <option value="behavioral">Behavioral</option>
          </select>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {questions.map((q) => (
            <div key={q.id} className="card p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{q.title}</h2>
                <button
                  type="button"
                  onClick={async () => {
                    await testService.deleteQuestion(q.id);
                    loadQuestions();
                  }}
                  className="text-slate-400 hover:text-red-600"
                  aria-label="Delete question"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="blue">{q.category}</Badge>
                <Badge variant={q.difficulty === 'hard' ? 'red' : q.difficulty === 'medium' ? 'amber' : 'green'}>
                  {q.difficulty}
                </Badge>
                {q.skill_tag && <Badge variant="slate">{q.skill_tag}</Badge>}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">{q.description}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Question" maxWidth="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-3">
          <Input
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                <option value="coding">Coding</option>
                <option value="mcq">MCQ</option>
                <option value="system_design">System Design</option>
                <option value="behavioral">Behavioral</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="input-field"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <Input
              label="Skill Tag"
              value={form.skill_tag}
              onChange={(e) => setForm({ ...form, skill_tag: e.target.value })}
              placeholder="React"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Prompt / Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>

          {form.category === 'coding' && (
            <div>
              <label className="block text-xs font-medium mb-1">Starter Code</label>
              <textarea
                rows={4}
                value={form.starter_code}
                onChange={(e) => setForm({ ...form, starter_code: e.target.value })}
                className="input-field font-mono text-xs"
              />
            </div>
          )}

          {form.category === 'mcq' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Input label="Option A" required value={form.optionA} onChange={(e) => setForm({ ...form, optionA: e.target.value })} />
                <Input label="Option B" required value={form.optionB} onChange={(e) => setForm({ ...form, optionB: e.target.value })} />
                <Input label="Option C" required value={form.optionC} onChange={(e) => setForm({ ...form, optionC: e.target.value })} />
                <Input label="Option D" required value={form.optionD} onChange={(e) => setForm({ ...form, optionD: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Correct Option</label>
                <select
                  value={form.correct_answer}
                  onChange={(e) => setForm({ ...form, correct_answer: e.target.value })}
                  className="input-field w-28"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Question</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
