import { useEffect, useState } from 'react';
import { Clock, Download, FileText, HelpCircle, Save } from 'lucide-react';
import { interviewService } from '../../services/interviewService';
import { testService } from '../../services/testService';
import { candidateService } from '../../services/candidateService';
import { useToast } from '../../hooks/useToast';
import Badge from '../common/Badge';

export default function InterviewerSidebar({
  interview,
  onInsertQuestionCode,
  onSendQuestionToChat,
}) {
  const toast = useToast();
  const [tab, setTab] = useState('resume');
  const [notes, setNotes] = useState(interview?.private_notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    testService
      .listQuestions({ limit: 50 })
      .then((res) => setQuestions(res.items || []))
      .catch(() => {});
  }, []);

  const formatTimer = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await interviewService.savePrivateNotes(interview.id, notes);
      toast.success('Private notes saved');
    } catch (err) {
      toast.error(err, 'Failed to save notes');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDownloadResume = async () => {
    const resume = interview?.application?.resume;
    if (!resume) return;
    try {
      const response = await candidateService.downloadResume(resume.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', resume.file_name || 'resume.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toast.error(err, 'Unable to download resume');
    }
  };

  const candidate = interview?.application?.candidate;
  const resume = interview?.application?.resume;

  return (
    <div className="card flex flex-col overflow-hidden h-full">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <span className="text-sm font-semibold">Interviewer Workspace</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-mono">
          <Clock className="h-3.5 w-3.5 text-blue-600" />
          {formatTimer(elapsedSeconds)}
        </span>
      </div>

      <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
        {[
          { id: 'resume', label: 'Candidate', icon: FileText },
          { id: 'notes', label: 'Private Notes', icon: Save },
          { id: 'questions', label: 'Questions', icon: HelpCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
                tab === t.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-3 text-sm">
        {tab === 'resume' && (
          <div className="space-y-3">
            <div>
              <h4 className="font-semibold">
                {candidate?.first_name} {candidate?.last_name}
              </h4>
              <p className="text-xs text-slate-500">{candidate?.email}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {candidate?.candidateProfile?.headline || 'Candidate profile'}
              </p>
            </div>

            {resume ? (
              <div className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium truncate">{resume.file_name}</span>
                  <button
                    type="button"
                    onClick={handleDownloadResume}
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                </div>
                {resume.parsed_skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {resume.parsed_skills.map((s) => (
                      <Badge key={s} variant="blue">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
                {resume.extracted_text && (
                  <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2 rounded">
                    {resume.extracted_text.slice(0, 2000)}
                  </pre>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No resume attached to this application.</p>
            )}
          </div>
        )}

        {tab === 'notes' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Private notes are visible only to interviewers and recruiters, never to the candidate.
            </p>
            <textarea
              rows={10}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write your real-time observations, strengths, and follow-up questions..."
              className="input-field"
            />
            <button
              type="button"
              onClick={handleSaveNotes}
              disabled={savingNotes}
              className="btn-primary w-full"
            >
              <Save className="h-4 w-4" />
              {savingNotes ? 'Saving...' : 'Save Private Notes'}
            </button>
          </div>
        )}

        {tab === 'questions' && (
          <div className="space-y-2.5">
            {questions.map((q) => (
              <div
                key={q.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-xs">{q.title}</span>
                  <Badge variant={q.difficulty === 'hard' ? 'red' : q.difficulty === 'medium' ? 'amber' : 'green'}>
                    {q.difficulty}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 line-clamp-3">{q.description}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {q.starter_code && (
                    <button
                      type="button"
                      onClick={() => onInsertQuestionCode(q.starter_code, q.language || 'javascript')}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Load into Editor
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSendQuestionToChat(`Question: ${q.title}\n${q.description}`)}
                    className="text-xs font-medium text-emerald-600 hover:underline"
                  >
                    Send to Chat
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
