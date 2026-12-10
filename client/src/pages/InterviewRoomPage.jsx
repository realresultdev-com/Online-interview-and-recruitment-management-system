import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { CheckCircle2, ClipboardCheck, Users } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Badge from '../components/common/Badge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import VideoCallPanel from '../components/interview/VideoCallPanel';
import ChatPanel from '../components/interview/ChatPanel';
import CodeEditorPanel from '../components/interview/CodeEditorPanel';
import InterviewerSidebar from '../components/interview/InterviewerSidebar';
import { interviewService } from '../services/interviewService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const SOCKET_BASE = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export default function InterviewRoomPage() {
  const { token } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [socket, setSocket] = useState(null);
  const [peers, setPeers] = useState([]);
  const [roomParticipants, setRoomParticipants] = useState([]);
  const [code, setCode] = useState('// Loading shared code...');
  const [language, setLanguage] = useState('javascript');

  useEffect(() => {
    let activeSocket = null;

    interviewService
      .getRoom(token)
      .then((data) => {
        setInterview(data);
        setCode(data.shared_code || '// Welcome to the live coding workspace\n');
        setLanguage(data.code_language || 'javascript');

        const authToken = localStorage.getItem('oirms_access_token');
        activeSocket = io(`${SOCKET_BASE}/interview`, {
          auth: { token: authToken },
          transports: ['websocket', 'polling'],
        });

        activeSocket.on('connect', () => {
          activeSocket.emit('room:join', { roomToken: token }, (ack) => {
            if (!ack?.ok) {
              toast.error(ack?.error || 'Could not join interview socket room');
              return;
            }
            setPeers(ack.peers || []);
            if (ack.sharedCode !== undefined) setCode(ack.sharedCode);
            if (ack.codeLanguage) setLanguage(ack.codeLanguage);
          });
        });

        activeSocket.on('room:participants', (list) => {
          setRoomParticipants(list || []);
        });

        setSocket(activeSocket);
      })
      .catch((err) => {
        setErrorMsg(err?.response?.data?.message || 'Unable to enter interview room');
      })
      .finally(() => setLoading(false));

    return () => {
      if (activeSocket) {
        activeSocket.emit('room:leave');
        activeSocket.disconnect();
      }
    };
  }, [token]);

  const handleLeave = () => {
    navigate(user.role === 'candidate' ? '/candidate/dashboard' : '/interviewer/dashboard');
  };

  const handleEndSession = async () => {
    try {
      await interviewService.completeSession(interview.id);
      toast.success('Interview marked completed');
      navigate(`/interviews/${interview.id}/feedback`);
    } catch (err) {
      toast.error(err);
    }
  };

  const handleInsertQuestionCode = (starterCode, qLang) => {
    setCode(starterCode);
    setLanguage(qLang);
    socket?.emit('code:change', { roomToken: token, code: starterCode });
    socket?.emit('code:language', { roomToken: token, language: qLang });
  };

  const handleSendQuestionToChat = (text) => {
    socket?.emit('chat:message', { roomToken: token, text });
  };

  const isStaff = user.role !== 'candidate';

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 space-y-4">
        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : errorMsg ? (
          <div className="card mx-auto max-w-lg p-8 text-center space-y-4">
            <h1 className="text-xl font-bold text-red-600">Room Access Restricted</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{errorMsg}</p>
            <Link to="/interviews/schedule" className="btn-primary inline-flex">
              Return to Schedule
            </Link>
          </div>
        ) : (
          <>
            <div className="card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold">{interview.title}</h1>
                  <Badge variant="blue">{interview.round_type}</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {interview.application?.job?.company?.name} • {interview.application?.job?.title}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <Users className="h-4 w-4 text-blue-600" />
                  {roomParticipants.length} active in room
                </span>
                {isStaff && (
                  <>
                    <Link
                      to={`/interviews/${interview.id}/feedback`}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <ClipboardCheck className="h-4 w-4" /> Feedback Form
                    </Link>
                    <button
                      type="button"
                      onClick={handleEndSession}
                      className="btn-primary bg-emerald-600 hover:bg-emerald-700 py-1.5 px-3 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Complete & Evaluate
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className={`grid gap-4 ${isStaff ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>
              {/* Left: Video + Chat */}
              <div className={`${isStaff ? 'lg:col-span-4' : 'lg:col-span-5'} space-y-4`}>
                {socket && (
                  <VideoCallPanel
                    socket={socket}
                    peers={peers}
                    fallbackLink={interview.fallback_link}
                    onLeave={handleLeave}
                  />
                )}
                <ChatPanel socket={socket} roomToken={token} currentUserId={user.id} />
              </div>

              {/* Center: Shared Monaco Code Editor */}
              <div className={`${isStaff ? 'lg:col-span-5' : 'lg:col-span-7'}`}>
                <CodeEditorPanel
                  socket={socket}
                  roomToken={token}
                  code={code}
                  setCode={setCode}
                  language={language}
                  setLanguage={setLanguage}
                />
              </div>

              {/* Right: Interviewer Sidebar (Resume, Private Notes, Question Bank, Timer) */}
              {isStaff && (
                <div className="lg:col-span-3">
                  <InterviewerSidebar
                    interview={interview}
                    onInsertQuestionCode={handleInsertQuestionCode}
                    onSendQuestionToChat={handleSendQuestionToChat}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
