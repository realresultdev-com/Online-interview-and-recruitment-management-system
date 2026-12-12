import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Building2, CheckCircle2, DollarSign, MapPin } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import Modal from '../components/common/Modal';
import { jobService } from '../services/jobService';
import { applicationService } from '../services/applicationService';
import { aiInterviewService } from '../services/aiInterviewService';
import { candidateService } from '../services/candidateService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadJob = async () => {
    setLoading(true);
    try {
      const data = await jobService.getById(id);
      setJob(data);
    } catch (err) {
      toast.error(err, 'Job not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
  }, [id]);

  const openApplyModal = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const profileData = await candidateService.getProfile();
      const list = profileData.resumes || [];
      setResumes(list);
      const primary = list.find((r) => r.is_primary) || list[0];
      if (primary) setSelectedResumeId(String(primary.id));
    } catch {
      // Allow applying even without resume uploaded yet
    }
    setApplyOpen(true);
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await applicationService.apply({
        job_id: Number(id),
        resume_id: selectedResumeId ? Number(selectedResumeId) : null,
        cover_note: coverNote,
      });
      toast.success('Application submitted successfully!');
      setApplyOpen(false);
      await loadJob();
    } catch (err) {
      toast.error(err, 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-8">
        <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 mb-5">
          <ArrowLeft className="h-4 w-4" /> Back to Jobs
        </Link>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : !job ? (
          <div className="card p-8 text-center">Job posting not found.</div>
        ) : (
          <div className="space-y-6">
            <div className="card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold">{job.title}</h1>
                  <Badge variant="blue">{job.job_type}</Badge>
                  <Badge variant="slate">{job.work_mode}</Badge>
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-4 w-4" /> {job.company?.name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" /> {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4" /> {job.experience_min}-{job.experience_max} years
                  </span>
                  {job.salary_min && (
                    <span className="inline-flex items-center gap-1.5">
                      <DollarSign className="h-4 w-4" />
                      {formatCurrency(job.salary_min, job.salary_currency)} -{' '}
                      {formatCurrency(job.salary_max, job.salary_currency)}
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                {user?.role === 'candidate' ? (
                  job.hasApplied ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const session = await aiInterviewService.start({
                              mode: 'screening',
                              application_id: job.userApplicationId,
                            });
                            navigate(`/ai-interview/${session.id}`);
                          } catch (err) {
                            toast.error(err, 'Opening application tracker');
                            navigate('/candidate/applications');
                          }
                        }}
                        className="btn-primary"
                      >
                        Start AI Screening Interview
                      </button>
                      <Link to="/candidate/applications" className="btn-secondary">
                        <CheckCircle2 className="h-4 w-4" /> Track Status
                      </Link>
                    </div>
                  ) : (
                    <Button onClick={openApplyModal}>Apply Now</Button>
                  )
                ) : !user ? (
                  <Link to="/login" className="btn-primary">
                    Sign in to Apply
                  </Link>
                ) : (
                  <Link to={`/recruiter/jobs/${job.id}/kanban`} className="btn-secondary">
                    Manage Applicants
                  </Link>
                )}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-6">
                <div className="card p-6 space-y-4">
                  <h2 className="text-lg font-semibold">Role Description</h2>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {job.description}
                  </p>
                  {job.requirements && (
                    <>
                      <h3 className="text-base font-semibold pt-2">Requirements</h3>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {job.requirements}
                      </p>
                    </>
                  )}
                </div>

                {job.tests?.length > 0 && (
                  <div className="card p-5 border-blue-200 dark:border-blue-900">
                    <h3 className="text-sm font-semibold">Pre-Screen Assessment Included</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      After applying, you can complete &quot;{job.tests[0].title}&quot; ({job.tests[0].duration_minutes} mins) from your Application Tracker.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <div className="card p-6 space-y-4">
                  <h2 className="text-base font-semibold">Required Skills</h2>
                  <div className="flex flex-wrap gap-2">
                    {(job.skills || []).map((s) => (
                      <Badge key={s.id} variant={s.JobSkill?.is_required ? 'blue' : 'slate'}>
                        {s.name} {s.JobSkill?.is_required ? '• Required' : ''}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="card p-6 space-y-3 text-sm">
                  <h2 className="text-base font-semibold">Hiring Pipeline</h2>
                  <ol className="space-y-2">
                    {(job.pipelineStages || [])
                      .filter((s) => s.stage_type !== 'rejected')
                      .map((st, idx) => (
                        <li key={st.id} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                            {idx + 1}
                          </span>
                          {st.name}
                        </li>
                      ))}
                  </ol>
                  <p className="pt-2 text-xs text-slate-500">
                    Openings: {job.openings} • Deadline: {formatDate(job.deadline)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply for ${job?.title}`}>
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Select Resume</label>
            {resumes.length > 0 ? (
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="input-field"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.file_name} {r.is_primary ? '(Primary)' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-amber-600">
                No resume uploaded yet.{' '}
                <Link to="/candidate/profile" className="underline font-medium">
                  Upload a resume
                </Link>{' '}
                for higher match accuracy, or continue with your profile.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Cover Note (optional)</label>
            <textarea
              rows={4}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Briefly share why you are a strong fit for this role..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
