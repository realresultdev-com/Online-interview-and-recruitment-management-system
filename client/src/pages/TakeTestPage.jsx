import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Clock } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { testService } from '../services/testService';
import { useToast } from '../hooks/useToast';

export default function TakeTestPage() {
  const { testId, applicationId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(null);
  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    testService
      .startTest(testId, Number(applicationId))
      .then((res) => {
        setAttempt(res.attempt);
        setTest(res.test);
        const started = new Date(res.attempt.started_at).getTime();
        const ends = started + res.test.duration_minutes * 60 * 1000;
        setSecondsLeft(Math.max(0, Math.floor((ends - Date.now()) / 1000)));
        setTabSwitches(res.attempt.tab_switch_count || 0);
      })
      .catch((err) => {
        toast.error(err, 'Unable to start assessment');
        navigate('/candidate/applications');
      })
      .finally(() => setLoading(false));
  }, [testId, applicationId]);

  useEffect(() => {
    if (!attempt || loading) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!submittedRef.current) handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [attempt, loading]);

  // Anti-cheat tab-switch detection
  useEffect(() => {
    if (!attempt) return;
    const onVisibility = () => {
      if (document.hidden && !submittedRef.current) {
        setTabSwitches((c) => c + 1);
        testService.recordTabSwitch(attempt.id).catch(() => {});
        toast.info('Tab switch recorded');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [attempt]);

  const handleSubmit = async () => {
    if (!attempt || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const res = await testService.submitTest(attempt.id, {
        answers,
        tab_switch_count: tabSwitches,
      });
      toast.success(
        `Submitted! Score: ${res.data.percentage}% (${res.data.passed ? 'Passed' : 'Did not pass'})`
      );
      navigate('/candidate/applications');
    } catch (err) {
      submittedRef.current = false;
      toast.error(err, 'Failed to submit test');
    } finally {
      setSubmitting(false);
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <DashboardLayout>
      {loading || !test ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="card p-5 flex flex-wrap items-center justify-between gap-3 sticky top-20 z-20">
            <div>
              <h1 className="text-xl font-bold">{test.title}</h1>
              <p className="text-xs text-slate-500">Passing score: {test.passing_score}% • Single attempt only</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" /> Tab Switches: {tabSwitches}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-sm font-mono font-bold text-blue-700 dark:text-blue-300">
                <Clock className="h-4 w-4" /> {mins}:{secs}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {test.questions.map((q, idx) => (
              <div key={q.id} className="card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">
                    {idx + 1}. {q.title}
                  </h2>
                  <span className="text-xs text-slate-500">{q.points} pts</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{q.description}</p>
                <div className="space-y-2 pt-1">
                  {(q.options || []).map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer text-sm transition ${
                        answers[String(q.id)] === opt.id
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt.id}
                        checked={answers[String(q.id)] === opt.id}
                        onChange={() => setAnswers({ ...answers, [String(q.id)]: opt.id })}
                      />
                      <span>
                        <strong>{opt.id}.</strong> {opt.text}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSubmit} loading={submitting}>
              Submit Assessment
            </Button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
