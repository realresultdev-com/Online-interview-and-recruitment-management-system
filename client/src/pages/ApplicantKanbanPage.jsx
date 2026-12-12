import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Calendar, ClipboardList, Download, Kanban, List, MessageSquarePlus } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import Modal from '../components/common/Modal';
import { jobService } from '../services/jobService';
import { applicationService } from '../services/applicationService';
import { offerService } from '../services/offerService';
import { useToast } from '../hooks/useToast';

export default function ApplicantKanbanPage() {
  const { jobId } = useParams();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban');
  const [search, setSearch] = useState('');
  const [minScore, setMinScore] = useState('');
  const [minAiScore, setMinAiScore] = useState('');
  const [sortBy, setSortBy] = useState('match_score');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStageId, setBulkStageId] = useState('');

  const [detailApp, setDetailApp] = useState(null);
  const [notesInput, setNotesInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  const [offerModalApp, setOfferModalApp] = useState(null);
  const [offerForm, setOfferForm] = useState({
    role_title: '',
    salary_amount: '',
    salary_currency: 'USD',
    joining_date: '',
    expiry_date: '',
    benefits: 'Health insurance, flexible PTO, annual learning budget',
    terms: 'Standard full-time employment agreement.',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobData, appsData] = await Promise.all([
        jobService.getById(jobId),
        applicationService.getByJob(jobId, {
          limit: 100,
          search: search || undefined,
          min_score: minScore || undefined,
          min_ai_score: minAiScore || undefined,
          sortBy,
          sortOrder: 'DESC',
        }),
      ]);
      setJob(jobData);
      setApplications(appsData.items || []);
    } catch (err) {
      toast.error(err, 'Failed to load pipeline');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [jobId, search, minScore, minAiScore, sortBy]);

  const handleStageMove = async (applicationId, stageId) => {
    try {
      await applicationService.moveStage(applicationId, { stage_id: Number(stageId) });
      toast.success('Candidate stage updated');
      await loadData();
    } catch (err) {
      toast.error(err, 'Failed to move candidate');
    }
  };

  const handleBulkMove = async () => {
    if (!bulkStageId || selectedIds.length === 0) return;
    try {
      await applicationService.bulkMoveStage({
        application_ids: selectedIds,
        stage_id: Number(bulkStageId),
      });
      toast.success(`Moved ${selectedIds.length} candidates`);
      setSelectedIds([]);
      await loadData();
    } catch (err) {
      toast.error(err, 'Bulk action failed');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await applicationService.exportCsv(jobId);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `applicants-job-${jobId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toast.error(err, 'CSV export failed');
    }
  };

  const openDetailModal = async (appId) => {
    try {
      const full = await applicationService.getById(appId);
      setDetailApp(full);
      setNotesInput(full.internal_notes || '');
      setTagsInput((full.tags || []).join(', '));
    } catch (err) {
      toast.error(err);
    }
  };

  const handleSaveNotes = async () => {
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await applicationService.updateNotes(detailApp.id, { internal_notes: notesInput, tags });
      toast.success('Internal notes & tags saved');
      setDetailApp(null);
      await loadData();
    } catch (err) {
      toast.error(err);
    }
  };

  const handleSendOffer = async (e) => {
    e.preventDefault();
    try {
      await offerService.create({
        application_id: offerModalApp.id,
        ...offerForm,
        salary_amount: Number(offerForm.salary_amount),
      });
      toast.success('Offer letter PDF generated and emailed to candidate!');
      setOfferModalApp(null);
      await loadData();
    } catch (err) {
      toast.error(err, 'Failed to send offer');
    }
  };

  const stages = job?.pipelineStages || [];

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{job?.title || 'Applicant Pipeline'}</h1>
            <p className="text-xs text-slate-500">
              Drag candidates across stages, inspect resume match scores, schedule interviews, or export CSV.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'kanban' ? 'list' : 'kanban')}
              className="btn-secondary text-xs"
            >
              {viewMode === 'kanban' ? <List className="h-4 w-4" /> : <Kanban className="h-4 w-4" />}
              {viewMode === 'kanban' ? 'List View' : 'Kanban View'}
            </button>
            <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </div>

        {/* Filters & Bulk Actions */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate name or email..."
              className="input-field w-56"
            />
            <input
              type="number"
              min="0"
              max="100"
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
              placeholder="Min match %"
              className="input-field w-32"
            />
            <input
              type="number"
              min="0"
              max="100"
              value={minAiScore}
              onChange={(e) => setMinAiScore(e.target.value)}
              placeholder="Min AI score"
              className="input-field w-32"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort applicants"
              className="input-field w-44"
            >
              <option value="match_score">Sort: Resume Match</option>
              <option value="ai_interview_score">Sort: AI Interview Score</option>
              <option value="applied_at">Sort: Applied Date</option>
            </select>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">{selectedIds.length} selected</span>
              <select
                value={bulkStageId}
                onChange={(e) => setBulkStageId(e.target.value)}
                className="input-field w-40 py-1.5 text-xs"
              >
                <option value="">Move to stage...</option>
                {stages.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
              <Button onClick={handleBulkMove} className="py-1.5 px-3 text-xs">
                Apply Bulk Move
              </Button>
            </div>
          )}
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : viewMode === 'kanban' ? (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {stages.map((stage) => {
              const stageApps = applications.filter((a) => a.current_stage_id === stage.id);
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const appId = e.dataTransfer.getData('text/plain');
                    if (appId) handleStageMove(appId, stage.id);
                  }}
                  className="min-w-[280px] w-72 shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-3"
                >
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-semibold">{stage.name}</h2>
                    <Badge variant="slate">{stageApps.length}</Badge>
                  </div>

                  <div className="space-y-2.5 min-h-[140px]">
                    {stageApps.map((app) => (
                      <div
                        key={app.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', String(app.id))}
                        className="card p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing hover:border-blue-400"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm">
                              {app.candidate?.first_name} {app.candidate?.last_name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{app.candidate?.email}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <Badge
                              variant={
                                Number(app.match_score) >= 80
                                  ? 'green'
                                  : Number(app.match_score) >= 60
                                  ? 'blue'
                                  : 'amber'
                              }
                            >
                              Match {app.match_score}%
                            </Badge>
                            {app.ai_interview_score !== null && app.ai_interview_score !== undefined && (
                              <Badge variant={Number(app.ai_interview_score) >= 70 ? 'green' : 'blue'}>
                                AI {app.ai_interview_score}/100
                              </Badge>
                            )}
                          </div>
                        </div>

                        {app.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {app.tags.map((t) => (
                              <Badge key={t} variant="purple">
                                #{t}
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <button
                            type="button"
                            onClick={() => openDetailModal(app.id)}
                            className="text-blue-600 hover:underline inline-flex items-center gap-1"
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5" /> Details
                          </button>
                          <Link
                            to={`/interviews/schedule?applicationId=${app.id}`}
                            className="text-purple-600 hover:underline inline-flex items-center gap-1 ml-2"
                          >
                            <Calendar className="h-3.5 w-3.5" /> Schedule
                          </Link>
                          {!app.offer && (
                            <button
                              type="button"
                              onClick={() => {
                                setOfferModalApp(app);
                                setOfferForm((f) => ({ ...f, role_title: job?.title || '' }));
                              }}
                              className="text-emerald-600 hover:underline inline-flex items-center gap-1 ml-2"
                            >
                              <Award className="h-3.5 w-3.5" /> Offer
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">
                    <input
                      type="checkbox"
                      aria-label="Select all applicants"
                      checked={selectedIds.length > 0 && selectedIds.length === applications.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? applications.map((a) => a.id) : [])
                      }
                    />
                  </th>
                  <th className="p-3">Candidate</th>
                  <th className="p-3">Match</th>
                  <th className="p-3">AI Score</th>
                  <th className="p-3">Stage</th>
                  <th className="p-3">Quiz</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(app.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, app.id] : prev.filter((id) => id !== app.id)
                          )
                        }
                      />
                    </td>
                    <td className="p-3">
                      <p className="font-medium">
                        {app.candidate?.first_name} {app.candidate?.last_name}
                      </p>
                      <p className="text-xs text-slate-500">{app.candidate?.email}</p>
                    </td>
                    <td className="p-3">
                      <Badge variant="blue">{app.match_score}%</Badge>
                    </td>
                    <td className="p-3">
                      {app.ai_interview_score !== null && app.ai_interview_score !== undefined ? (
                        <Badge variant={Number(app.ai_interview_score) >= 70 ? 'green' : 'amber'}>
                          {app.ai_interview_score}/100
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="p-3">
                      <select
                        value={app.current_stage_id}
                        onChange={(e) => handleStageMove(app.id, e.target.value)}
                        className="input-field w-36 py-1 text-xs"
                      >
                        {stages.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 text-xs">
                      {app.testAttempts?.[0]
                        ? `${app.testAttempts[0].percentage}% (${app.testAttempts[0].tab_switch_count} tab switches)`
                        : '—'}
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openDetailModal(app.id)}
                        className="btn-secondary py-1 px-2 text-xs"
                      >
                        Notes & Scorecard
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Candidate Detail & Notes Modal */}
      <Modal
        open={Boolean(detailApp)}
        onClose={() => setDetailApp(null)}
        title={`Applicant: ${detailApp?.candidate?.first_name} ${detailApp?.candidate?.last_name}`}
        maxWidth="max-w-2xl"
      >
        {detailApp && (
          <div className="space-y-4 text-sm">
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 space-y-1">
              <p>
                <strong>Match Score:</strong> {detailApp.match_score}% (Skills:{' '}
                {detailApp.match_breakdown?.skillScore ?? '—'}%, Experience:{' '}
                {detailApp.match_breakdown?.experienceScore ?? '—'}%)
              </p>
              {detailApp.match_breakdown?.matchedSkills?.length > 0 && (
                <p className="text-xs text-emerald-600">
                  Matched Skills: {detailApp.match_breakdown.matchedSkills.join(', ')}
                </p>
              )}
              {detailApp.match_breakdown?.missingSkills?.length > 0 && (
                <p className="text-xs text-amber-600">
                  Missing Skills: {detailApp.match_breakdown.missingSkills.join(', ')}
                </p>
              )}
              {detailApp.cover_note && (
                <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                  <strong>Cover Note:</strong> {detailApp.cover_note}
                </p>
              )}
            </div>

            {detailApp.aiInterview && detailApp.aiInterview.status === 'completed' && (
              <div className="rounded-lg border border-[#BFDBFE] bg-[#F8FAFF] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#0056D2]">
                    AI Screening Score: {detailApp.aiInterview.overall_score} / 100
                  </h3>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/ai-interview/${detailApp.aiInterview.id}`}
                      className="text-xs font-semibold text-[#0056D2] hover:underline"
                    >
                      View Full Transcript
                    </Link>
                    <Link
                      to={`/interviews/schedule?applicationId=${detailApp.id}`}
                      className="btn-primary py-1 px-3 text-xs"
                    >
                      <Calendar className="h-3.5 w-3.5" /> Schedule Interview
                    </Link>
                  </div>
                </div>
                <p className="text-xs text-[#374151]">{detailApp.aiInterview.summary}</p>
                <div className="flex flex-wrap gap-4 text-xs text-[#4B5563]">
                  <span>Technical: {detailApp.aiInterview.technical_score}%</span>
                  <span>Communication: {detailApp.aiInterview.communication_score}%</span>
                  <span>Depth: {detailApp.aiInterview.confidence_score}%</span>
                </div>
              </div>
            )}

            {detailApp.interviews?.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-1.5">
                  <ClipboardList className="h-4 w-4" /> Interview Evaluations
                </h3>
                {detailApp.interviews.map((iv) => (
                  <div key={iv.id} className="rounded border border-slate-200 dark:border-slate-700 p-2.5 text-xs">
                    <p className="font-medium">{iv.title} ({iv.status})</p>
                    {iv.feedbacks?.map((f) => (
                      <p key={f.id} className="mt-1 text-slate-600 dark:text-slate-300">
                        Rating: {f.overall_rating}/5 • Recommendation: <strong>{f.recommendation}</strong> — {f.strengths}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1">Tags (comma-separated)</label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="strong-react, immediate-joiner"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Internal Recruiter Notes</label>
              <textarea
                rows={3}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDetailApp(null)}>
                Close
              </Button>
              <Button onClick={handleSaveNotes}>Save Notes</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Generate Offer Modal */}
      <Modal
        open={Boolean(offerModalApp)}
        onClose={() => setOfferModalApp(null)}
        title={`Send Offer to ${offerModalApp?.candidate?.first_name} ${offerModalApp?.candidate?.last_name}`}
      >
        <form onSubmit={handleSendOffer} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Role Title</label>
            <input
              required
              value={offerForm.role_title}
              onChange={(e) => setOfferForm({ ...offerForm, role_title: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Annual Salary</label>
              <input
                type="number"
                required
                value={offerForm.salary_amount}
                onChange={(e) => setOfferForm({ ...offerForm, salary_amount: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Currency</label>
              <input
                required
                value={offerForm.salary_currency}
                onChange={(e) => setOfferForm({ ...offerForm, salary_currency: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Joining Date</label>
              <input
                type="date"
                required
                value={offerForm.joining_date}
                onChange={(e) => setOfferForm({ ...offerForm, joining_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Offer Expiry Date</label>
              <input
                type="date"
                required
                value={offerForm.expiry_date}
                onChange={(e) => setOfferForm({ ...offerForm, expiry_date: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Benefits</label>
            <textarea
              rows={2}
              value={offerForm.benefits}
              onChange={(e) => setOfferForm({ ...offerForm, benefits: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Terms</label>
            <textarea
              rows={2}
              value={offerForm.terms}
              onChange={(e) => setOfferForm({ ...offerForm, terms: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOfferModalApp(null)}>
              Cancel
            </Button>
            <Button type="submit">Generate PDF & Send Offer</Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
