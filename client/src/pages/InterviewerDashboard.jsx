import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ClipboardCheck, Video } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { interviewService } from '../services/interviewService';
import { formatDateTime } from '../utils/formatters';

export default function InterviewerDashboard() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    interviewService
      .list({ limit: 20 })
      .then((res) => setInterviews(res.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Interviewer Dashboard</h1>
            <p className="text-sm text-slate-500">Conduct assigned video & coding rounds and submit structured scorecards.</p>
          </div>
          <Link to="/interviews/schedule" className="btn-secondary">
            <Calendar className="h-4 w-4" /> Manage Availability Slots
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <div className="space-y-4">
            {interviews.length === 0 ? (
              <div className="card p-8 text-center text-sm text-slate-500">
                No interviews assigned to you yet.
              </div>
            ) : (
              interviews.map((iv) => (
                <div key={iv.id} className="card p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold">{iv.title}</h2>
                      <Badge variant="blue">{iv.round_type}</Badge>
                      <Badge variant={iv.status === 'completed' ? 'green' : 'amber'}>{iv.status}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      Candidate: {iv.application?.candidate?.first_name} {iv.application?.candidate?.last_name} •{' '}
                      {formatDateTime(iv.scheduled_start)} ({iv.duration_minutes} mins)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {iv.mode === 'video' && iv.status !== 'cancelled' && iv.status !== 'completed' && (
                      <Link to={`/interviews/room/${iv.room_token}`} className="btn-primary py-1.5 px-3 text-xs">
                        <Video className="h-4 w-4" /> Enter Interview Room
                      </Link>
                    )}
                    <Link to={`/interviews/${iv.id}/feedback`} className="btn-secondary py-1.5 px-3 text-xs">
                      <ClipboardCheck className="h-4 w-4" /> Submit Feedback
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
