import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Check, Clock, Plus, Trash2, Video, X } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import Modal from '../components/common/Modal';
import { interviewService } from '../services/interviewService';
import { jobService } from '../services/jobService';
import { applicationService } from '../services/applicationService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { formatDateTime } from '../utils/formatters';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function InterviewSchedulerPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const toast = useToast();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [availabilities, setAvailabilities] = useState([]);
  const [team, setTeam] = useState([]);
  const [applications, setApplications] = useState([]);

  const [scheduleOpen, setScheduleOpen] = useState(Boolean(params.get('applicationId')));
  const [scheduleForm, setScheduleForm] = useState({
    application_id: params.get('applicationId') || '',
    interviewer_ids: [],
    round_type: 'technical',
    title: '',
    scheduled_start: '',
    duration_minutes: 60,
    mode: 'video',
    fallback_link: '',
    location_address: '',
  });

  const [rescheduleModal, setRescheduleModal] = useState(null);
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');

  const [availForm, setAvailForm] = useState({
    day_of_week: 1,
    start_time: '09:00',
    end_time: '17:00',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ivRes, availRes] = await Promise.all([
        interviewService.list({ limit: 50 }),
        user.role === 'interviewer' || user.role === 'recruiter'
          ? interviewService.getAvailability()
          : Promise.resolve([]),
      ]);
      setInterviews(ivRes.items || []);
      setAvailabilities(availRes || []);

      if (user.role === 'recruiter' || user.role === 'admin') {
        const [teamUsers, jobsRes] = await Promise.all([
          jobService.getCompanyTeam(),
          jobService.list({ mine: 'true', limit: 20 }),
        ]);
        setTeam(teamUsers.filter((u) => u.role?.name === 'interviewer' || u.role?.name === 'recruiter'));

        const appLists = await Promise.all(
          (jobsRes.items || []).map((j) => applicationService.getByJob(j.id, { limit: 50 }))
        );
        const allApps = appLists.flatMap((a) =>
          (a.items || []).map((item) => ({
            ...item,
            jobTitle: jobsRes.items.find((j) => j.id === item.job_id)?.title || '',
          }))
        );
        setApplications(allApps);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user.role]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (scheduleForm.interviewer_ids.length === 0) {
      toast.error('Select at least one interviewer');
      return;
    }
    try {
      await interviewService.schedule({
        ...scheduleForm,
        application_id: Number(scheduleForm.application_id),
        interviewer_ids: scheduleForm.interviewer_ids.map(Number),
        duration_minutes: Number(scheduleForm.duration_minutes),
      });
      toast.success('Interview scheduled and calendar invites sent!');
      setScheduleOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err, 'Failed to schedule interview');
    }
  };

  const handleCandidateRespond = async (id, action) => {
    try {
      await interviewService.respond(id, {
        action,
        reschedule_reason: action === 'request_reschedule' ? rescheduleReason : undefined,
        reschedule_preferred_time: action === 'request_reschedule' && rescheduleTime ? rescheduleTime : undefined,
      });
      toast.success(action === 'confirm' ? 'Interview confirmed!' : 'Reschedule request sent');
      setRescheduleModal(null);
      await loadData();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleCancelInterview = async (id) => {
    try {
      await interviewService.update(id, { status: 'cancelled' });
      toast.success('Interview cancelled');
      await loadData();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    try {
      await interviewService.saveAvailability({
        day_of_week: Number(availForm.day_of_week),
        start_time: availForm.start_time,
        end_time: availForm.end_time,
        is_recurring: true,
      });
      toast.success('Availability slot saved');
      await loadData();
    } catch (err) {
      toast.error(err);
    }
  };

  // Group interviews by calendar date
  const groupedByDate = interviews.reduce((acc, iv) => {
    const dayKey = new Date(iv.scheduled_start).toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    if (!acc[dayKey]) acc[dayKey] = [];
    acc[dayKey].push(iv);
    return acc;
  }, {});

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Interview Scheduler & Calendar</h1>
            <p className="text-sm text-slate-500">
              Automatic double-booking detection, .ics invites, and live video room links.
            </p>
          </div>
          {(user.role === 'recruiter' || user.role === 'admin') && (
            <Button onClick={() => setScheduleOpen(true)}>
              <Plus className="h-4 w-4" /> Schedule Interview
            </Button>
          )}
        </div>

        {(user.role === 'interviewer' || user.role === 'recruiter') && (
          <div className="card p-5 space-y-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" /> My Weekly Availability Slots
            </h2>
            <div className="flex flex-wrap gap-2">
              {availabilities.map((slot) => (
                <div
                  key={slot.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs"
                >
                  <span>
                    {DAYS[slot.day_of_week ?? 1]} {slot.start_time} - {slot.end_time}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await interviewService.deleteAvailability(slot.id);
                      loadData();
                    }}
                    className="text-slate-400 hover:text-red-600"
                    aria-label="Delete slot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddAvailability} className="flex flex-wrap items-end gap-2">
              <select
                value={availForm.day_of_week}
                onChange={(e) => setAvailForm({ ...availForm, day_of_week: e.target.value })}
                className="input-field w-36"
              >
                {DAYS.map((d, idx) => (
                  <option key={d} value={idx}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={availForm.start_time}
                onChange={(e) => setAvailForm({ ...availForm, start_time: e.target.value })}
                className="input-field w-32"
              />
              <input
                type="time"
                value={availForm.end_time}
                onChange={(e) => setAvailForm({ ...availForm, end_time: e.target.value })}
                className="input-field w-32"
              />
              <Button type="submit" variant="secondary">
                Add Slot
              </Button>
            </form>
          </div>
        )}

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : Object.keys(groupedByDate).length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">No interviews scheduled.</div>
        ) : (
          <div className="space-y-5">
            {Object.entries(groupedByDate).map(([dateLabel, dayInterviews]) => (
              <div key={dateLabel} className="space-y-2">
                <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-blue-600" /> {dateLabel}
                </h2>
                <div className="space-y-3">
                  {dayInterviews.map((iv) => (
                    <div key={iv.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{iv.title}</span>
                          <Badge variant="blue">{iv.round_type}</Badge>
                          <Badge
                            variant={
                              iv.status === 'confirmed' || iv.status === 'completed'
                                ? 'green'
                                : iv.status === 'cancelled'
                                ? 'red'
                                : 'amber'
                            }
                          >
                            {iv.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          {formatDateTime(iv.scheduled_start)} ({iv.duration_minutes} mins) • Mode: {iv.mode} •
                          Candidate: {iv.application?.candidate?.first_name} {iv.application?.candidate?.last_name}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {iv.mode === 'video' && iv.status !== 'cancelled' && iv.status !== 'completed' && (
                          <Link to={`/interviews/room/${iv.room_token}`} className="btn-primary py-1.5 px-3 text-xs">
                            <Video className="h-3.5 w-3.5" /> Join Room
                          </Link>
                        )}
                        {user.role === 'candidate' && iv.status === 'scheduled' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCandidateRespond(iv.id, 'confirm')}
                              className="btn-secondary py-1.5 px-3 text-xs text-emerald-600"
                            >
                              <Check className="h-3.5 w-3.5" /> Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setRescheduleModal(iv)}
                              className="btn-secondary py-1.5 px-3 text-xs"
                            >
                              Request Reschedule
                            </button>
                          </>
                        )}
                        {(user.role === 'recruiter' || user.role === 'admin') &&
                          iv.status !== 'cancelled' &&
                          iv.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => handleCancelInterview(iv.id)}
                              className="btn-secondary py-1.5 px-3 text-xs text-red-600"
                            >
                              <X className="h-3.5 w-3.5" /> Cancel
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      <Modal open={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Schedule Interview" maxWidth="max-w-xl">
        <form onSubmit={handleSchedule} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Candidate Application</label>
            <select
              required
              value={scheduleForm.application_id}
              onChange={(e) => setScheduleForm({ ...scheduleForm, application_id: e.target.value })}
              className="input-field"
            >
              <option value="">Select applicant...</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.candidate?.first_name} {a.candidate?.last_name} — {a.jobTitle} ({a.match_score}%)
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Interview Title"
            value={scheduleForm.title}
            onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
            placeholder="e.g. Technical Coding Round 1"
          />

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1">Round Type</label>
              <select
                value={scheduleForm.round_type}
                onChange={(e) => setScheduleForm({ ...scheduleForm, round_type: e.target.value })}
                className="input-field"
              >
                <option value="screening">Screening</option>
                <option value="technical">Technical</option>
                <option value="hr">HR</option>
                <option value="managerial">Managerial</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Mode</label>
              <select
                value={scheduleForm.mode}
                onChange={(e) => setScheduleForm({ ...scheduleForm, mode: e.target.value })}
                className="input-field"
              >
                <option value="video">Video</option>
                <option value="phone">Phone</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
            <Input
              label="Duration (min)"
              type="number"
              min="15"
              max="180"
              value={scheduleForm.duration_minutes}
              onChange={(e) => setScheduleForm({ ...scheduleForm, duration_minutes: e.target.value })}
            />
          </div>

          <Input
            label="Date & Time"
            type="datetime-local"
            required
            value={scheduleForm.scheduled_start}
            onChange={(e) => setScheduleForm({ ...scheduleForm, scheduled_start: e.target.value })}
          />

          <div>
            <label className="block text-xs font-medium mb-1">Assign Interviewer(s)</label>
            <div className="max-h-32 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg p-2 space-y-1">
              {team.map((member) => (
                <label key={member.id} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scheduleForm.interviewer_ids.includes(member.id)}
                    onChange={(e) =>
                      setScheduleForm((f) => ({
                        ...f,
                        interviewer_ids: e.target.checked
                          ? [...f.interviewer_ids, member.id]
                          : f.interviewer_ids.filter((id) => id !== member.id),
                      }))
                    }
                  />
                  <span>
                    {member.first_name} {member.last_name} ({member.role?.name})
                  </span>
                </label>
              ))}
            </div>
          </div>

          <Input
            label="Fallback Meeting URL (optional)"
            value={scheduleForm.fallback_link}
            onChange={(e) => setScheduleForm({ ...scheduleForm, fallback_link: e.target.value })}
            placeholder="https://meet.example.com/backup"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setScheduleOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Send Invites</Button>
          </div>
        </form>
      </Modal>

      {/* Candidate Reschedule Request Modal */}
      <Modal
        open={Boolean(rescheduleModal)}
        onClose={() => setRescheduleModal(null)}
        title="Request Interview Reschedule"
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Reason</label>
            <textarea
              rows={3}
              required
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
              className="input-field"
              placeholder="Explain your scheduling conflict..."
            />
          </div>
          <Input
            label="Preferred Alternative Date & Time"
            type="datetime-local"
            value={rescheduleTime}
            onChange={(e) => setRescheduleTime(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRescheduleModal(null)}>
              Cancel
            </Button>
            <Button onClick={() => handleCandidateRespond(rescheduleModal.id, 'request_reschedule')}>
              Send Request
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
