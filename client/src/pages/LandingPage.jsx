import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, Code2, MapPin, ShieldCheck, Video } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { useAuth } from '../hooks/useAuth';
import { jobService } from '../services/jobService';
import { formatCurrency } from '../utils/formatters';

const TECH_ECOSYSTEM = [
  'React 18',
  'Node.js',
  'Python',
  'Java',
  'TypeScript',
  'MySQL 8',
  'Docker',
  'WebRTC',
  'System Design',
];

export default function LandingPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    jobService
      .list({ limit: 9 })
      .then((res) => setJobs(res.items || []))
      .catch(() => {});
  }, []);

  const filteredJobs =
    activeTab === 'remote'
      ? jobs.filter((j) => j.work_mode === 'remote' || j.location.toLowerCase().includes('remote'))
      : jobs;

  const col1 = filteredJobs.slice(0, 2);
  const col2 = filteredJobs.slice(2, 4);
  const col3 = filteredJobs.slice(4, 6);

  const dashboardPath = user
    ? {
        admin: '/admin/dashboard',
        recruiter: '/recruiter/dashboard',
        interviewer: '/interviewer/dashboard',
        candidate: '/candidate/dashboard',
      }[user.role] || '/jobs'
    : '/register';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1F1F1F]">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 py-7 space-y-10">
        {/* Two-card Coursera-style Hero Banner */}
        <section className="grid gap-5 lg:grid-cols-12">
          {/* Primary Blue Career Card */}
          <div className="lg:col-span-7 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0056D2] via-[#1B6FE5] to-[#4A90F2] p-8 sm:p-10 text-white flex flex-col justify-between min-h-[260px]">
            {/* Decorative geometric curve accent */}
            <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#F3B4E8]/35 blur-sm" />
            <div className="pointer-events-none absolute right-8 bottom-0 h-40 w-40 rounded-tl-full bg-white/15" />

            <div className="relative z-10 max-w-md space-y-3">
              <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight">
                Start, switch, or advance your career
              </h1>
              <p className="text-sm sm:text-base text-blue-50">
                Apply to top companies, showcase your code in live WebRTC interviews, and track every hiring stage.
              </p>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={user ? dashboardPath : '/register'}
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0056D2] hover:bg-blue-50 transition shadow-sm"
              >
                {user ? 'Go to Dashboard' : 'Join for Free'} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-md border border-white/50 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                Explore Jobs
              </Link>
            </div>
          </div>

          {/* Secondary Soft Ice-White Hiring Teams Card */}
          <div className="lg:col-span-5 rounded-2xl bg-[#F2F6FC] border border-[#E5E7EB] p-7 sm:p-8 flex flex-col justify-between min-h-[260px]">
            <div className="grid sm:grid-cols-12 gap-4 items-center h-full">
              <div className="sm:col-span-7 space-y-3">
                <h2 className="text-2xl font-bold leading-snug text-[#1F1F1F]">
                  Drive your hiring forward and evaluate talent
                </h2>
                <p className="text-sm text-[#4B5563]">
                  Screen resumes automatically, run Kanban pipelines, and send PDF offers.
                </p>
                <div className="pt-2">
                  <Link to="/register" className="btn-primary">
                    Hire with OIRMS <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="sm:col-span-5 grid grid-cols-2 gap-2">
                {TECH_ECOSYSTEM.slice(0, 6).map((tech) => (
                  <div
                    key={tech}
                    className="rounded-lg bg-white border border-[#E5E7EB] px-2.5 py-2 text-center text-xs font-semibold text-[#1F1F1F] shadow-2xs"
                  >
                    {tech}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pill Filter Bar + Featured Opportunities */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-[#1F1F1F]">Resume your career exploration</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    activeTab === 'all'
                      ? 'bg-[#1F2937] text-white'
                      : 'border border-[#D1D5DB] bg-white text-[#1F1F1F] hover:bg-[#F5F7FA]'
                  }`}
                >
                  Recently posted
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('remote')}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    activeTab === 'remote'
                      ? 'bg-[#1F2937] text-white'
                      : 'border border-[#D1D5DB] bg-white text-[#1F1F1F] hover:bg-[#F5F7FA]'
                  }`}
                >
                  Remote friendly
                </button>
              </div>
            </div>

            <Link to="/jobs" className="text-sm font-semibold text-[#0056D2] hover:underline inline-flex items-center gap-1">
              View all open roles <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Highlighted Job Card Strip */}
          {filteredJobs.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredJobs.slice(0, 2).map((job) => (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className="card p-4 flex items-center gap-4 hover:border-[#0056D2] transition"
                >
                  <div className="flex h-20 w-24 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#0056D2] to-[#3B82F6] text-white p-2 text-center">
                    <Briefcase className="h-6 w-6 mb-1" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">{job.job_type}</span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-semibold text-[#0056D2] flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" /> {job.company?.name}
                    </p>
                    <h3 className="font-bold text-base text-[#1F1F1F] truncate">{job.title}</h3>
                    <p className="text-xs text-[#6B7280] flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {job.location}
                      </span>
                      <span>
                        {job.salary_min
                          ? `${formatCurrency(job.salary_min, job.salary_currency)} - ${formatCurrency(
                              job.salary_max,
                              job.salary_currency
                            )}`
                          : 'Competitive Salary'}
                      </span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Three-column Coursera "New and popular" style section */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#1F1F1F]">New and popular opportunities</h2>
          <div className="grid gap-5 lg:grid-cols-3">
            {[
              { title: 'Most popular', items: col1 },
              { title: 'New openings', items: col2 },
              { title: 'Trending tech roles', items: col3 },
            ].map((group) => (
              <div key={group.title} className="rounded-2xl bg-[#F5F7FA] p-5 space-y-3 border border-[#E5E7EB]">
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-1.5 text-base font-bold text-[#1F1F1F] hover:text-[#0056D2]"
                >
                  {group.title} <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="space-y-2.5">
                  {group.items.length === 0 ? (
                    <div className="rounded-xl bg-white border border-[#E5E7EB] p-4 text-xs text-[#6B7280]">
                      Explore all live roles on the Jobs board.
                    </div>
                  ) : (
                    group.items.map((job) => (
                      <Link
                        key={job.id}
                        to={`/jobs/${job.id}`}
                        className="flex items-center gap-3 rounded-xl bg-white border border-[#E5E7EB] p-3 hover:border-[#0056D2] transition"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F0F6FF] text-[#0056D2] font-bold text-sm">
                          {job.company?.name?.slice(0, 2).toUpperCase() || 'JB'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-[#6B7280] truncate">
                            {job.company?.name}
                          </p>
                          <p className="text-sm font-bold text-[#1F1F1F] truncate">{job.title}</p>
                          <p className="text-[11px] text-[#6B7280]">
                            {job.work_mode} • {job.experience_min}-{job.experience_max} yrs
                          </p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Core Platform Capabilities */}
        <section className="grid gap-5 sm:grid-cols-3 pt-2 pb-6">
          {[
            {
              icon: Video,
              title: 'Live WebRTC Video Interviews',
              desc: 'HD video, screen sharing, real-time chat, and time-windowed room links.',
            },
            {
              icon: Code2,
              title: 'Shared Monaco Code Editor',
              desc: 'Live synchronized coding across JS, Python, Java & C++ with sandbox output.',
            },
            {
              icon: ShieldCheck,
              title: 'Automated Scoring & PDF Offers',
              desc: 'Skill match engine, drag-and-drop Kanban, structured scorecards & PDFKit offers.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="card p-5 space-y-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0F6FF] text-[#0056D2]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-[#1F1F1F]">{feat.title}</h3>
                <p className="text-sm text-[#4B5563]">{feat.desc}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white py-6 text-center text-xs text-[#6B7280]">
        Online Interview and Recruitment Management System (OIRMS) • Full-Stack Recruitment Platform
      </footer>
    </div>
  );
}
