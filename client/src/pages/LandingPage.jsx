import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Briefcase, CheckCircle2, Code2, ShieldCheck, Video } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { useAuth } from '../hooks/useAuth';

const FEATURES = [
  {
    icon: Briefcase,
    title: 'Smart Job Pipelines',
    desc: 'Customizable hiring stages, automated resume parsing, and skill-overlap match scoring.',
  },
  {
    icon: Video,
    title: 'Live WebRTC Video Rooms',
    desc: 'Peer-to-peer HD video, screen sharing, real-time chat, and time-windowed room links.',
  },
  {
    icon: Code2,
    title: 'Collaborative Monaco Editor',
    desc: 'Real-time synchronized coding rounds across JavaScript, Python, Java, and C++ with sandbox execution.',
  },
  {
    icon: CheckCircle2,
    title: 'Pre-Screen Assessments',
    desc: 'Timed MCQ quizzes with automatic grading, single-attempt enforcement, and tab-switch tracking.',
  },
  {
    icon: ShieldCheck,
    title: 'Structured Evaluations & Offers',
    desc: 'Multi-round scorecards, PDF offer letter generation via PDFKit, and online offer acceptance.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    desc: 'Track funnel conversion, time-to-hire, weekly interviews, and top in-demand skills.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24 text-center">
          <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-950/60 px-3.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            End-to-End Recruitment & Technical Interview Platform
          </span>
          <h1 className="mt-6 text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Hire Top Talent in One Unified Workspace
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-300">
            From job posting and resume screening to live WebRTC video interviews, collaborative coding rounds, and PDF offer letters — every hiring stage tracked seamlessly.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link to="/jobs" className="btn-primary px-6 py-3 text-base">
              Explore Open Roles <ArrowRight className="h-4 w-4" />
            </Link>
            {!user && (
              <Link to="/register" className="btn-secondary px-6 py-3 text-base">
                Create Account
              </Link>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-semibold">{f.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500">
        Online Interview and Recruitment Management System (OIRMS) • Built with React, Node.js, MySQL 8 & WebRTC
      </footer>
    </div>
  );
}
