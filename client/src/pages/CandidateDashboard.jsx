import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Briefcase, Calendar, FileText, Mic, Video } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { applicationService } from '../services/applicationService';
import { interviewService } from '../services/interviewService';
import { offerService } from '../services/offerService';
import { formatDateTime } from '../utils/formatters';

export default function CandidateDashboard() {
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      applicationService.getMine({ limit: 5 }),
      interviewService.list({ limit: 5 }),
      offerService.list(),
    ])
      .then(([appRes, intRes, offRes]) => {
        setApplications(appRes.items || []);
        setInterviews(intRes.items || []);
        setOffers(offRes || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Candidate Dashboard</h1>
            <p className="text-sm text-slate-500">Track applications, upcoming interviews, and offers.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/candidate/mock-interview" className="btn-secondary">
              <Mic className="h-4 w-4" /> Practice Mock Interview
            </Link>
            <Link to="/jobs" className="btn-primary">
              <Briefcase className="h-4 w-4" /> Browse Open Jobs
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="card p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#6B7280]">Active Applications</p>
                  <p className="mt-1 text-2xl font-bold text-[#1F1F1F]">{applications.length}</p>
                </div>
                <FileText className="h-5 w-5 text-[#0056D2]" />
              </div>
              <div className="card p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#6B7280]">Scheduled Interviews</p>
                  <p className="mt-1 text-2xl font-bold text-[#1F1F1F]">{interviews.length}</p>
                </div>
                <Calendar className="h-5 w-5 text-[#0056D2]" />
              </div>
              <div className="card p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#6B7280]">Job Offers</p>
                  <p className="mt-1 text-2xl font-bold text-[#1F1F1F]">{offers.length}</p>
                </div>
                <Award className="h-5 w-5 text-[#0056D2]" />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Recent Applications</h2>
                  <Link to="/candidate/applications" className="text-xs text-blue-600 hover:underline">
                    View all
                  </Link>
                </div>
                {applications.length === 0 ? (
                  <p className="text-sm text-slate-500">You have not applied to any jobs yet.</p>
                ) : (
                  <div className="space-y-3">
                    {applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 dark:border-slate-800 p-3"
                      >
                        <div>
                          <p className="font-medium text-sm">{app.job?.title}</p>
                          <p className="text-xs text-slate-500">{app.job?.company?.name}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="blue">{app.currentStage?.name}</Badge>
                          <Badge variant="slate">{app.match_score}% match</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Upcoming Interviews</h2>
                  <Link to="/interviews/schedule" className="text-xs text-blue-600 hover:underline">
                    Manage
                  </Link>
                </div>
                {interviews.length === 0 ? (
                  <p className="text-sm text-slate-500">No interviews scheduled yet.</p>
                ) : (
                  <div className="space-y-3">
                    {interviews.map((iv) => (
                      <div
                        key={iv.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 dark:border-slate-800 p-3"
                      >
                        <div>
                          <p className="font-medium text-sm">{iv.title}</p>
                          <p className="text-xs text-slate-500">{formatDateTime(iv.scheduled_start)}</p>
                        </div>
                        {iv.mode === 'video' && iv.status !== 'cancelled' && iv.status !== 'completed' && (
                          <Link to={`/interviews/room/${iv.room_token}`} className="btn-primary py-1.5 px-3 text-xs">
                            <Video className="h-3.5 w-3.5" /> Join Room
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
