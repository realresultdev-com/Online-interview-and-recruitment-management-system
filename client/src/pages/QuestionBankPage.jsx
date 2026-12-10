import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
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

        {questions.length === 0 ? (
          <div className="card p-8 text-center text-sm text-[#6B7280]">
            No questions match this filter yet.
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold uppercase tracking-wide text-[#4B5563]">
                <tr>
                  <th className="px-4 py-3">Question</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Skill</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {questions.map((q) => (
                  <tr key={q.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3.5 max-w-md">
                      <p className="font-semibold text-[#1F1F1F]">{q.title}</p>
                      <p className="mt-0.5 text-xs text-[#6B7280] line-clamp-2">{q.description}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium capitalize text-[#374151]">
                      {q.category.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium capitalize">
                      <span
                        className={
                          q.difficulty === 'hard'
                            ? 'text-[#B91C1C]'
                            : q.difficulty === 'medium'
                            ? 'text-[#B45309]'
                            : 'text-[#15803D]'
                        }
                      >
                        {q.difficulty}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                      {q.skill_tag || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await testService.deleteQuestion(q.id);
                          loadQuestions();
                        }}
                        className="text-slate-400 hover:text-red-600 p-1"
                        aria-label="Delete question"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
