import { NavLink } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  ClipboardCheck,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Mic,
  Settings,
  Shield,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const NAV_BY_ROLE = {
  candidate: [
    { to: '/candidate/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/jobs', label: 'Find Jobs', icon: Briefcase },
    { to: '/candidate/applications', label: 'My Applications', icon: FileText },
    { to: '/candidate/mock-interview', label: 'AI Mock Interview', icon: Mic },
    { to: '/interviews/schedule', label: 'My Interviews', icon: Calendar },
    { to: '/offers', label: 'My Offers', icon: Award },
    { to: '/candidate/profile', label: 'Resume & Profile', icon: UserCheck },
    { to: '/settings/profile', label: 'Account Settings', icon: Settings },
  ],
  recruiter: [
    { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/recruiter/jobs/new', label: 'Post a Job', icon: Briefcase },
    { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
    { to: '/interviews/schedule', label: 'Interview Scheduler', icon: Calendar },
    { to: '/recruiter/questions', label: 'Question Bank', icon: HelpCircle },
    { to: '/recruiter/tests', label: 'Pre-Screen Tests', icon: ClipboardCheck },
    { to: '/offers', label: 'Offers', icon: Award },
    { to: '/reports', label: 'Hiring Analytics', icon: BarChart3 },
    { to: '/settings/profile', label: 'Account Settings', icon: Settings },
  ],
  interviewer: [
    { to: '/interviewer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/interviews/schedule', label: 'Interviews & Slots', icon: Calendar },
    { to: '/recruiter/questions', label: 'Question Bank', icon: HelpCircle },
    { to: '/settings/profile', label: 'Account Settings', icon: Settings },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Admin Console', icon: Shield },
    { to: '/reports', label: 'Platform Reports', icon: BarChart3 },
    { to: '/jobs', label: 'All Jobs', icon: Briefcase },
    { to: '/interviews/schedule', label: 'All Interviews', icon: Calendar },
    { to: '/offers', label: 'Offers', icon: Award },
    { to: '/settings/profile', label: 'Account Settings', icon: Settings },
  ],
};

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const items = NAV_BY_ROLE[user?.role] || [];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-[#E5E7EB] bg-white pt-20 lg:pt-6 lg:static lg:translate-x-0 transition-transform ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="space-y-1 px-3" aria-label="Sidebar navigation">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#F0F6FF] text-[#0056D2]'
                      : 'text-[#374151] hover:bg-[#F5F7FA] hover:text-[#0056D2]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
