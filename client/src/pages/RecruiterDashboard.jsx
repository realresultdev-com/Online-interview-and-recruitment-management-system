import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Calendar, Kanban, Plus, Users } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Badge from '../components/common/Badge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { jobService } from '../services/jobService';
import { adminService } from '../services/adminService';
import { formatDate } from '../utils/formatters';

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([jobService.list({ mine: 'true', limit: 20 }), adminService.getAnalytics()])
      .then(([jobsRes, analyticsRes]) => {
        setJobs(jobsRes.items || []);
        setAnalytics(analyticsRes);
      })
      .finally(() => setLoading(false));
  }, []);

  const summary = analytics?.summary || {};

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Recruiter Dashboard</h1>
            <p className="text-sm text-slate-500">Manage open positions, pipelines, and hiring velocity.</p>
          </div>
          <Link to="/recruiter/jobs/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Post New Job
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="card p-5">
                <p className="text-xs text-slate-500">Open Jobs</p>
                <p className="mt-1 text-2xl font-bold">{summary.openJobsCount ?? 0}</p>
              </div>
              <div className="card p-5">
                <p className="text-xs text-slate-500">Total Applications</p>
                <p className="mt-1 text-2xl font-bold">{summary.totalApplications ?? 0}</p>
              </div>
              <div className="card p-5">
                <p className="text-xs text-slate-500">Scheduled Interviews</p>
                <p className="mt-1 text-2xl font-bold">{summary.totalInterviews ?? 0}</p>
              </div>
              <div className="card p-5">
                <p className="text-xs text-slate-500">Avg Time-to-Hire</p>
                <p className="mt-1 text-2xl font-bold">{summary.avgTimeToHireDays ?? 0}d</p>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                <h2 className="font-semibold flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-blue-600" /> Company Job Postings
                </h2>
                <Link to="/reports" className="text-xs text-blue-600 hover:underline">
                  View Detailed Analytics
                </Link>
              </div>

              {jobs.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No jobs posted yet. Click &quot;Post New Job&quot; to get started.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3">Location</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Applicants</th>
                        <th className="px-5 py-3">Deadline</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {jobs.map((job) => (
                        <tr key={job.id}>
                          <td className="px-5 py-3.5 font-medium">
                            <Link to={`/recruiter/jobs/${job.id}/kanban`} className="hover:text-blue-600">
                              {job.title}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 text-slate-500">{job.location}</td>
                          <td className="px-5 py-3.5">
                            <Badge variant={job.status === 'open' ? 'green' : job.status === 'draft' ? 'amber' : 'slate'}>
                              {job.status}
                            </Badge>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                              <Users className="h-3.5 w-3.5" /> {job.applicationsCount ?? 0}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-500">{formatDate(job.deadline)}</td>
                          <td className="px-5 py-3.5 text-right space-x-2">
                            <Link to={`/recruiter/jobs/${job.id}/kanban`} className="btn-primary py-1 px-2.5 text-xs">
                              <Kanban className="h-3.5 w-3.5" /> Pipeline
                            </Link>
                            <Link to={`/recruiter/jobs/${job.id}/edit`} className="btn-secondary py-1 px-2.5 text-xs">
                              Edit
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/interviews/schedule" className="btn-secondary">
                <Calendar className="h-4 w-4" /> Open Interview Scheduler
              </Link>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
