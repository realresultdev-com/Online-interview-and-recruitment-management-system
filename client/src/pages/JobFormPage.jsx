import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { jobService } from '../services/jobService';
import { useToast } from '../hooks/useToast';

const DEFAULT_STAGES = [
  { name: 'Applied', stage_type: 'applied' },
  { name: 'Screening', stage_type: 'screening' },
  { name: 'Technical', stage_type: 'technical' },
  { name: 'HR', stage_type: 'hr' },
  { name: 'Offer', stage_type: 'offer' },
  { name: 'Hired', stage_type: 'hired' },
  { name: 'Rejected', stage_type: 'rejected' },
];

export default function JobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [skillsText, setSkillsText] = useState('JavaScript, React, Node.js, MySQL');
  const [stages, setStages] = useState(DEFAULT_STAGES);

  const [form, setForm] = useState({
    title: '',
    description: '',
    requirements: '',
    experience_min: 1,
    experience_max: 5,
    location: '',
    job_type: 'full-time',
    work_mode: 'hybrid',
    salary_min: '',
    salary_max: '',
    salary_currency: 'USD',
    openings: 1,
    deadline: '',
    status: 'open',
  });

  useEffect(() => {
    if (!isEdit) return;
    jobService
      .getById(id)
      .then((job) => {
        setForm({
          title: job.title || '',
          description: job.description || '',
          requirements: job.requirements || '',
          experience_min: job.experience_min ?? 0,
          experience_max: job.experience_max ?? 5,
          location: job.location || '',
          job_type: job.job_type || 'full-time',
          work_mode: job.work_mode || 'hybrid',
          salary_min: job.salary_min ?? '',
          salary_max: job.salary_max ?? '',
          salary_currency: job.salary_currency || 'USD',
          openings: job.openings ?? 1,
          deadline: job.deadline ? job.deadline.slice(0, 10) : '',
          status: job.status || 'open',
        });
        setSkillsText((job.skills || []).map((s) => s.name).join(', '));
        if (job.pipelineStages?.length) {
          setStages(job.pipelineStages);
        }
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name, is_required: true }));

      const payload = {
        ...form,
        salary_min: form.salary_min ? Number(form.salary_min) : null,
        salary_max: form.salary_max ? Number(form.salary_max) : null,
        deadline: form.deadline || null,
        skills,
        pipeline_stages: stages.map((st) => ({
          id: st.id,
          name: st.name,
          stage_type: st.stage_type,
        })),
      };

      if (isEdit) {
        await jobService.update(id, payload);
        toast.success('Job updated successfully');
      } else {
        await jobService.create(payload);
        toast.success('Job posted successfully');
      }
      navigate('/recruiter/dashboard');
    } catch (err) {
      toast.error(err, 'Failed to save job');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <h1 className="text-2xl font-bold">{isEdit ? 'Edit Job Posting' : 'Post a New Job'}</h1>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <form onSubmit={handleSubmit} className="card p-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Job Title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Senior Backend Engineer"
              />
              <Input
                label="Location"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Remote / San Francisco, CA"
              />
              <div>
                <label className="block text-sm font-medium mb-1">Job Type</label>
                <select
                  value={form.job_type}
                  onChange={(e) => setForm({ ...form, job_type: e.target.value })}
                  className="input-field"
                >
                  <option value="full-time">Full-time</option>
                  <option value="intern">Internship</option>
                  <option value="contract">Contract</option>
                  <option value="part-time">Part-time</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Work Mode</label>
                <select
                  value={form.work_mode}
                  onChange={(e) => setForm({ ...form, work_mode: e.target.value })}
                  className="input-field"
                >
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                  <option value="onsite">Onsite</option>
                </select>
              </div>
              <Input
                label="Min Experience (Years)"
                type="number"
                step="0.5"
                min="0"
                value={form.experience_min}
                onChange={(e) => setForm({ ...form, experience_min: e.target.value })}
              />
              <Input
                label="Max Experience (Years)"
                type="number"
                step="0.5"
                min="0"
                value={form.experience_max}
                onChange={(e) => setForm({ ...form, experience_max: e.target.value })}
              />
              <Input
                label="Min Salary (USD)"
                type="number"
                value={form.salary_min}
                onChange={(e) => setForm({ ...form, salary_min: e.target.value })}
              />
              <Input
                label="Max Salary (USD)"
                type="number"
                value={form.salary_max}
                onChange={(e) => setForm({ ...form, salary_max: e.target.value })}
              />
              <Input
                label="Number of Openings"
                type="number"
                min="1"
                value={form.openings}
                onChange={(e) => setForm({ ...form, openings: e.target.value })}
              />
              <Input
                label="Application Deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="input-field"
                >
                  <option value="open">Open</option>
                  <option value="draft">Draft</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Required Skills (comma-separated)</label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Job Description</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Requirements</label>
              <textarea
                rows={3}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Hiring Pipeline Stages</h2>
                {!isEdit && (
                  <button
                    type="button"
                    onClick={() => setStages([...stages, { name: 'Custom Round', stage_type: 'custom' }])}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    + Add Stage
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {stages.map((st, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={st.name}
                    onChange={(e) => {
                      const next = [...stages];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setStages(next);
                    }}
                    className="input-field w-32 py-1 text-xs"
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => navigate('/recruiter/dashboard')}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {isEdit ? 'Update Job' : 'Publish Job'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
