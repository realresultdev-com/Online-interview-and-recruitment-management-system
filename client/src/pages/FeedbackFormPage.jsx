import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import { interviewService } from '../services/interviewService';
import { useToast } from '../hooks/useToast';

const CRITERIA = [
  { key: 'technical_rating', label: 'Technical Proficiency' },
  { key: 'communication_rating', label: 'Communication Clarity' },
  { key: 'problem_solving_rating', label: 'Problem Solving & Analytical Thinking' },
  { key: 'culture_fit_rating', label: 'Collaboration & Culture Fit' },
];

export default function FeedbackFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    technical_rating: 4,
    communication_rating: 4,
    problem_solving_rating: 4,
    culture_fit_rating: 4,
    strengths: '',
    concerns: '',
    recommendation: 'hire',
    private_notes: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await interviewService.submitFeedback({
        interview_id: Number(id),
        ...form,
      });
      toast.success('Interview evaluation submitted!');
      navigate('/interviewer/dashboard');
    } catch (err) {
      toast.error(err, 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Structured Interview Feedback</h1>
          <p className="text-sm text-slate-500">Rate each competency from 1 (Needs Improvement) to 5 (Exceptional).</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {CRITERIA.map((c) => (
              <div key={c.key} className="space-y-1">
                <label className="block text-sm font-medium">{c.label}</label>
                <select
                  value={form[c.key]}
                  onChange={(e) => setForm({ ...form, [c.key]: Number(e.target.value) })}
                  className="input-field"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Hiring Recommendation</label>
            <select
              value={form.recommendation}
              onChange={(e) => setForm({ ...form, recommendation: e.target.value })}
              className="input-field"
            >
              <option value="strong_hire">Strong Hire</option>
              <option value="hire">Hire</option>
              <option value="no_hire">No Hire</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Key Strengths</label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={form.strengths}
              onChange={(e) => setForm({ ...form, strengths: e.target.value })}
              placeholder="Highlight technical depth, clean code, communication..."
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Concerns / Growth Areas</label>
            <textarea
              rows={2}
              value={form.concerns}
              onChange={(e) => setForm({ ...form, concerns: e.target.value })}
              placeholder="Optional gaps or follow-up areas..."
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Private Notes (HR/Team only)</label>
            <textarea
              rows={2}
              value={form.private_notes}
              onChange={(e) => setForm({ ...form, private_notes: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Submit Evaluation
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
