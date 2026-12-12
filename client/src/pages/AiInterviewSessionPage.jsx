import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  Send,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { aiInterviewService } from '../services/aiInterviewService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export default function AiInterviewSessionPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Voice dictation & optional self-camera preview
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const loadSession = async () => {
    setLoading(true);
    try {
      const data = await aiInterviewService.getById(id);
      setSession(data);
    } catch (err) {
      toast.error(err, 'Unable to load AI interview session');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
    return () => {
      recognitionRef.current?.stop?.();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [id]);

  useEffect(() => {
    if (!session || session.status === 'completed') return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [session?.status]);

  const toggleCamera = async () => {
    if (cameraOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCameraOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch {
      toast.error('Camera permission denied or unavailable');
    }
  };

  const toggleDictation = (questionId) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.info('Voice dictation is supported in Chrome/Edge. You can type your answer directly.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      setAnswers((prev) => ({
        ...prev,
        [questionId]: `${prev[questionId] || ''} ${transcript}`.trim(),
      }));
    };

    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const speakQuestion = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utter);
  };

  const handleSubmit = async () => {
    recognitionRef.current?.stop?.();
    setListening(false);
    setSubmitting(true);
    try {
      const res = await aiInterviewService.submit(session.id, answers);
      setSession(res.data);
      toast.success(res.message || 'AI evaluation complete!');
    } catch (err) {
      toast.error(err, 'Failed to submit interview');
    } finally {
      setSubmitting(false);
    }
  };

  const questions = session?.questions || [];
  const currentQ = questions[currentIdx];
  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  const returnPath =
    user?.role === 'recruiter' || user?.role === 'admin'
      ? `/recruiter/jobs/${session?.job_id || ''}/kanban`
      : session?.mode === 'screening'
      ? '/candidate/applications'
      : '/candidate/mock-interview';

  return (
    <DashboardLayout>
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : !session ? (
        <div className="card p-8 text-center text-sm text-[#6B7280]">Interview session not found.</div>
      ) : session.status === 'completed' ? (
        /* Completed AI Scorecard View */
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link to={returnPath} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] hover:underline mb-1">
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </Link>
              <h1 className="text-2xl font-bold text-[#1F1F1F]">
                AI Interview Evaluation Report
              </h1>
              <p className="text-sm text-[#6B7280]">
                {session.role_title} • {session.mode === 'screening' ? 'First-Round Job Screening' : 'Student Practice Mock'}
              </p>
            </div>
            {session.mode === 'screening' && user?.role === 'candidate' && (
              <Badge variant="green">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Sent to HR for Review
              </Badge>
            )}
          </div>

          {session.mode === 'screening' && (user?.role === 'recruiter' || user?.role === 'admin') && session.application_id && (
            <div className="card p-4 bg-[#F8FAFF] border-[#BFDBFE] flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm">
                <p className="font-semibold text-[#1F1F1F]">
                  Candidate: {session.candidate?.first_name} {session.candidate?.last_name}
                </p>
                <p className="text-xs text-[#4B5563]">
                  Ready for next round? Schedule a live HR or Technical interview now.
                </p>
              </div>
              <Link
                to={`/interviews/schedule?applicationId=${session.application_id}`}
                className="btn-primary text-xs"
              >
                Schedule Interview
              </Link>
            </div>
          )}

          {/* Overall + Breakdown Metrics */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="card p-5">
              <p className="text-xs font-medium text-[#6B7280]">Overall AI Score</p>
              <p className="mt-1 text-3xl font-bold text-[#0056D2]">{session.overall_score} / 100</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-[#6B7280]">Technical Accuracy</p>
              <p className="mt-1 text-2xl font-bold text-[#1F1F1F]">{session.technical_score}%</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-[#6B7280]">Communication</p>
              <p className="mt-1 text-2xl font-bold text-[#1F1F1F]">{session.communication_score}%</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-[#6B7280]">Problem Depth</p>
              <p className="mt-1 text-2xl font-bold text-[#1F1F1F]">{session.confidence_score}%</p>
            </div>
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="font-bold text-base">Executive Summary</h2>
            <p className="text-sm text-[#374151]">{session.summary}</p>
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-lg border border-[#E5E7EB] p-3.5">
                <h3 className="text-xs font-bold uppercase text-[#15803D] mb-2">Strengths</h3>
                <ul className="list-disc pl-4 space-y-1 text-xs text-[#374151]">
                  {(session.strengths || []).map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] p-3.5">
                <h3 className="text-xs font-bold uppercase text-[#B45309] mb-2">Areas to Improve</h3>
                <ul className="list-disc pl-4 space-y-1 text-xs text-[#374151]">
                  {(session.improvements || []).map((imp, idx) => (
                    <li key={idx}>{imp}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Per-question review */}
          <div className="space-y-4">
            <h2 className="font-bold text-lg">Question-by-Question AI Feedback</h2>
            {(session.answers || []).map((item, idx) => (
              <div key={item.questionId || idx} className="card p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-sm">
                    Q{idx + 1}. {item.question}
                  </h3>
                  <Badge variant={item.perQuestionScore >= 70 ? 'green' : item.perQuestionScore >= 45 ? 'amber' : 'red'}>
                    {item.perQuestionScore} / 100
                  </Badge>
                </div>
                <div className="rounded-md bg-[#F9FAFB] border border-[#E5E7EB] p-3 text-xs text-[#374151]">
                  <strong>Answer:</strong> {item.answerText || '(No answer submitted)'}
                </div>
                <p className="text-xs text-[#0056D2]">
                  <strong>AI Feedback:</strong> {item.feedback}
                </p>
                {item.sampleAnswer && (
                  <p className="text-xs text-[#4B5563]">
                    <strong>Ideal Answer Guide:</strong> {item.sampleAnswer}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Active AI Interview Runner */
        <div className="mx-auto max-w-4xl space-y-5">
          <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold">{session.role_title}</h1>
                <Badge variant="blue">
                  {session.mode === 'screening' ? 'First-Round AI Screening' : 'Student Mock Interview'}
                </Badge>
              </div>
              <p className="text-xs text-[#6B7280]">
                Question {currentIdx + 1} of {questions.length} • Speak using your mic or type your answer
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={toggleCamera} className="btn-secondary py-1.5 px-3 text-xs">
                {cameraOn ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                {cameraOn ? 'Hide Cam' : 'Preview Cam'}
              </button>
              <span className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2.5 py-1 text-xs font-mono">
                <Clock className="h-3.5 w-3.5 text-[#0056D2]" /> {mins}:{secs}
              </span>
            </div>
          </div>

          <div className={`grid gap-5 ${cameraOn ? 'lg:grid-cols-12' : ''}`}>
            <div className={`${cameraOn ? 'lg:col-span-8' : ''} card p-6 space-y-4`}>
              {currentQ && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#0056D2]">
                      {currentQ.topic} • {currentQ.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakQuestion(currentQ.question)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#0056D2]"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Read Aloud
                    </button>
                  </div>

                  <h2 className="text-lg font-bold text-[#1F1F1F]">{currentQ.question}</h2>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-[#4B5563]">Your Answer</label>
                      <button
                        type="button"
                        onClick={() => toggleDictation(currentQ.id)}
                        className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold transition ${
                          listening
                            ? 'border-red-500 bg-red-50 text-red-700'
                            : 'border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {listening ? 'Stop Mic' : 'Answer by Voice'}
                      </button>
                    </div>
                    <textarea
                      rows={7}
                      value={answers[currentQ.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [currentQ.id]: e.target.value })}
                      placeholder="Explain your approach clearly with reasoning, trade-offs, or an example..."
                      className="input-field"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <Button
                      variant="secondary"
                      disabled={currentIdx === 0}
                      onClick={() => {
                        recognitionRef.current?.stop?.();
                        setListening(false);
                        setCurrentIdx((i) => Math.max(0, i - 1));
                      }}
                    >
                      <ArrowLeft className="h-4 w-4" /> Previous
                    </Button>

                    {currentIdx < questions.length - 1 ? (
                      <Button
                        onClick={() => {
                          recognitionRef.current?.stop?.();
                          setListening(false);
                          setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                        }}
                      >
                        Next Question <ArrowRight className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button onClick={handleSubmit} loading={submitting}>
                        <Send className="h-4 w-4" /> Submit & Analyze
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>

            {cameraOn && (
              <div className="lg:col-span-4 card p-4 space-y-2 h-fit">
                <p className="text-xs font-semibold text-[#4B5563]">Self-View Practice Camera</p>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full aspect-video rounded-lg bg-slate-900 object-cover"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
