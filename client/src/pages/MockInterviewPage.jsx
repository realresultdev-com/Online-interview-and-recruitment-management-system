import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mic, Play, TrendingUp } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { aiInterviewService } from '../services/aiInterviewService';
import { useToast } from '../hooks/useToast';
import { formatDateTime } from '../utils/formatters';

const ROLE_PRESETS = [
  { role: 'Full-Stack Developer', topic: 'React, Node.js, REST API, Database' },
  { role: 'Frontend React Engineer', topic: 'React, JavaScript, Performance' },
  { role: 'Backend Node.js Engineer', topic: 'Node.js, JWT Auth, SQL Indexes, System Design' },
  { role: 'Python Software Engineer', topic: 'Python, Data Structures, Concurrency, SQL' },
  { role: 'Java Spring Boot Engineer', topic: 'Java, Spring Boot, OOP, Database' },
  { role: 'Data Structures & Algorithms', topic: 'Data Structures, Complexity, Hash Maps' },
  { role: 'HR & Behavioral Practice', topic: 'Behavioral, Teamwork, Problem Solving' },
];

export default function MockInterviewPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const [selectedPreset, setSelectedPreset] = useState(ROLE_PRESETS[0].role);
  const [customTopic, setCustomTopic] = useState(ROLE_PRESETS[0].topic);
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(5);

  useEffect(() => {
    aiInterviewService
      .getMine('mock')
      .then((data) => setHistory(data || []))
      .finally(() => setLoading(false));
  }, []);

  const handlePresetChange = (roleName) => {
    setSelectedPreset(roleName);
    const found = ROLE_PRESETS.find((r) => r.role === roleName);
    if (found) setCustomTopic(found.topic);
  };

  const handleStartMock = async (e) => {
    e.preventDefault();
    setStarting(true);
    try {
      const session = await aiInterviewService.start({
        mode: 'mock',
        role_title: selectedPreset,
        topic: customTopic,
        difficulty,
        question_count: Number(questionCount),
      });
      navigate(`/ai-interview/${session.id}`);
    } catch (err) {
      toast.error(err, 'Failed to start mock interview');
    } finally {
      setStarting(false);
    }
  };

  const completedMocks = history.filter((h) => h.status === 'completed');
  const avgScore =
    completedMocks.length > 0
      ? Math.round(
          completedMocks.reduce((sum, item) => sum + Number(item.overall_score || 0), 0) /
            completedMocks.length
        )
      : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Student AI Mock Interview Studio</h1>
            <p className="text-sm text-[#6B7280]">
              Practice unlimited technical and behavioral interviews with instant AI scoring and answer tips.
            </p>
          </div>
          {completedMocks.length > 0 && (
            <div className="card px-4 py-2.5 flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-[#0056D2]" />
              <span>
                Average Score: <strong className="text-[#0056D2]">{avgScore}/100</strong> ({completedMocks.length} completed)
              </span>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Start New Mock Interview */}
          <form onSubmit={handleStartMock} className="lg:col-span-5 card p-6 space-y-4 h-fit">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Mic className="h-4 w-4 text-[#0056D2]" /> Start a Practice Session
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Target Role</label>
              <select
                value={selectedPreset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="input-field"
              >
                {ROLE_PRESETS.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Focus Skills / Topics</label>
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="React, Node.js, MySQL"
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="input-field"
                >
                  <option value="easy">Easy (Beginner)</option>
                  <option value="medium">Medium (Standard)</option>
                  <option value="hard">Hard (Senior)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Questions</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="input-field"
                >
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={7}>7 Questions</option>
                </select>
              </div>
            </div>

            <Button type="submit" loading={starting} className="w-full">
              <Play className="h-4 w-4" /> Start AI Mock Interview
            </Button>
          </form>

          {/* Student Mock History */}
          <div className="lg:col-span-7 card overflow-hidden">
            <div className="border-b border-[#E5E7EB] px-5 py-4">
              <h2 className="font-bold text-base">Your Practice History</h2>
            </div>

            {loading ? (
              <div className="p-5">
                <LoadingSkeleton rows={3} />
              </div>
            ) : history.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#6B7280]">
                No practice sessions yet. Pick a role on the left to start your first AI mock interview!
              </div>
            ) : (
              <div className="divide-y divide-[#E5E7EB]">
                {history.map((item) => (
                  <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{item.role_title}</span>
                        <Badge variant="slate">{item.difficulty}</Badge>
                      </div>
                      <p className="text-xs text-[#6B7280]">
                        {formatDateTime(item.created_at)} • Topics: {item.topic}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {item.status === 'completed' ? (
                        <>
                          <Badge variant={Number(item.overall_score) >= 70 ? 'green' : 'amber'}>
                            Score: {item.overall_score}/100
                          </Badge>
                          <Link to={`/ai-interview/${item.id}`} className="btn-secondary py-1 px-3 text-xs">
                            View Feedback
                          </Link>
                        </>
                      ) : (
                        <Link to={`/ai-interview/${item.id}`} className="btn-primary py-1 px-3 text-xs">
                          Resume
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
