import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Search, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import NotificationBell from './NotificationBell';

const TOP_AUDIENCE_LINKS = [
  { label: 'For Candidates', to: '/jobs' },
  { label: 'For Recruiters', to: '/register' },
  { label: 'For Interviewers', to: '/login' },
  { label: 'For Enterprises', to: '/reports' },
];

export default function Navbar({ onMenuToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/jobs?search=${encodeURIComponent(q)}` : '/jobs');
  };

  const dashboardPath = user
    ? {
        admin: '/admin/dashboard',
        recruiter: '/recruiter/dashboard',
        interviewer: '/interviewer/dashboard',
        candidate: '/candidate/dashboard',
      }[user.role] || '/jobs'
    : '/';

  return (
    <header className="sticky top-0 z-30 bg-white">
      {/* Top thin black audience bar matching reference UI */}
      <div className="bg-[#0F172A] text-white text-xs">
        <div className="mx-auto flex h-9 max-w-[1280px] items-center gap-6 px-4 sm:px-6 overflow-x-auto">
          {TOP_AUDIENCE_LINKS.map((item, idx) => {
            const active =
              (idx === 0 && (location.pathname === '/' || location.pathname.startsWith('/jobs'))) ||
              location.pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`whitespace-nowrap py-2 transition ${
                  active
                    ? 'font-semibold text-white border-b-2 border-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main pure white navigation bar */}
      <div className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-5">
            {onMenuToggle && (
              <button
                type="button"
                onClick={onMenuToggle}
                aria-label="Toggle navigation menu"
                className="rounded-md p-2 text-[#1F1F1F] hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            <Link
              to="/"
              className="text-2xl font-extrabold tracking-tight text-[#0056D2] lowercase select-none"
            >
              oirms
            </Link>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#1F1F1F]">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-1 hover:text-[#0056D2] transition"
              >
                Explore Jobs <ChevronDown className="h-3.5 w-3.5" />
              </Link>
              {user && (
                <Link to={dashboardPath} className="hover:text-[#0056D2] transition">
                  Dashboard
                </Link>
              )}
            </nav>
          </div>

          {/* Centered pill search bar */}
          <form
            onSubmit={handleSearch}
            className="hidden sm:flex flex-1 max-w-md items-center rounded-full border border-[#D1D5DB] bg-white pl-4 pr-1 py-1 focus-within:border-[#0056D2] focus-within:ring-2 focus-within:ring-[#0056D2]/15"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="What role or skill are you looking for?"
              aria-label="Search jobs or skills"
              className="w-full bg-transparent text-sm text-[#1F1F1F] placeholder-[#6B7280] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0056D2] text-white hover:bg-[#00419E] transition"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <NotificationBell />
                <Link
                  to="/settings/profile"
                  className="hidden sm:flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-semibold text-[#1F1F1F] hover:bg-[#F5F7FA]"
                >
                  <User className="h-4 w-4 text-[#0056D2]" />
                  <span>{user.first_name}</span>
                  <span className="rounded border border-[#E5E7EB] bg-[#F9FAFB] px-1.5 py-0.5 text-[11px] font-medium uppercase text-[#4B5563]">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="rounded-md p-2 text-slate-600 hover:bg-red-50 hover:text-red-600 transition"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-[#0056D2] hover:underline px-2 py-1.5"
                >
                  Log In
                </Link>
                <Link to="/register" className="btn-secondary">
                  Join for Free
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
