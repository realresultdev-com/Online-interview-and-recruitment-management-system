import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, ClipboardCheck, Clock, Mic } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { applicationService } from '../services/applicationService';
import { aiInterviewService } from '../services/aiInterviewService';
import { useToast } from '../hooks/useToast';
import { formatDate, formatDateTime } from '../utils/formatters';

export default function ApplicationTrackerPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    applicationService
      .getMine({ limit: 50 })
      .then((res) => setApplications(res.items || []))
      .finally(() => setLoading(false));
  }, []);

  const handleStartScreening = async (applicationId) => {
    try {
      const session = await aiInterviewService.start({
        mode: 'screening',
        application_id: applicationId,
      });
      navigate(`/ai-interview/${session.id}`);
    } catch (err) {
      toast.error(err, 'Could not start AI screening');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Application Tracker</h1>
          <p className="text-sm text-slate-500">Live status, stage history, pre-screen quizzes, and offers.</p>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No applications yet"
            description="Browse open roles and apply in one click."
            action={
              <Link to="/jobs" className="btn-primary">
                Browse Jobs
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {applications.map((app) => {
              const jobTest = app.job?.tests?.[0];
              const attempt = app.testAttempts?.find((t) => t.test_id === jobTest?.id);

              return (
                <div key={app.id} className="card p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link to={`/jobs/${app.job_id}`} className="text-lg font-semibold hover:text-blue-600">
                        {app.job?.title}
                      </Link>
                      <p className="text-sm text-slate-500">
                        {app.job?.company?.name} • Applied {formatDate(app.applied_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="blue">Stage: {app.currentStage?.name}</Badge>
                      <Badge
                        variant={
                          app.status === 'hired'
                            ? 'green'
                            : app.status === 'rejected'
                            ? 'red'
                            : 'amber'
                        }
                      >
                        {app.status}
                      </Badge>
                      <Badge variant="slate">{app.match_score}% Match</Badge>
                    </div>
                  </div>

                  {/* Pre-screen Assessment, AI Screening, or Offer CTA */}
                  <div className="flex flex-wrap items-center gap-3">
                    {!app.aiInterview || app.aiInterview.status !== 'completed' ? (
                      <button
                        type="button"
                        onClick={() => handleStartScreening(app.id)}
                        className="btn-primary py-1.5 px-3 text-xs"
                      >
                        <Mic className="h-4 w-4" />{' '}
                        {app.aiInterview ? 'Resume AI Screening Interview' : 'Start 1st Round AI Screening'}
                      </button>
                    ) : (
                      <Link
                        to={`/ai-interview/${app.aiInterview.id}`}
                        className="btn-secondary py-1.5 px-3 text-xs"
                      >
                        AI Screening Score: {app.ai_interview_score}/100 — View Report
                      </Link>
                    )}
                    {jobTest && !attempt && (
                      <Link
                        to={`/tests/${jobTest.id}/attempt/${app.id}`}
                        className="btn-primary py-1.5 px-3 text-xs"
                      >
                        <ClipboardCheck className="h-4 w-4" /> Take Pre-Screen Quiz ({jobTest.duration_minutes}m)
                      </Link>
                    )}
                    {attempt && (
                      <Badge variant={attempt.passed ? 'green' : 'amber'}>
                        Quiz Score: {attempt.percentage}% ({attempt.passed ? 'Passed' : 'Completed'})
                      </Badge>
                    )}
                    {app.offer && (
                      <Link to={`/offers/${app.offer.id}`} className="btn-primary bg-emerald-600 hover:bg-emerald-700 py-1.5 px-3 text-xs">
                        <Award className="h-4 w-4" /> View Offer ({app.offer.status})
                      </Link>
                    )}
                  </div>

                  {/* Stage History Timeline */}
                  {app.stageHistory?.length > 0 && (
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                      <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> Stage History
                      </p>
                      <div className="space-y-1.5">
                        {app.stageHistory.map((h) => (
                          <div key={h.id} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                            <span>
                              {h.fromStage ? `${h.fromStage.name} → ` : ''}
                              <strong>{h.toStage?.name}</strong> {h.notes ? `(${h.notes})` : ''}
                            </span>
                            <span className="text-slate-400">{formatDateTime(h.changed_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
