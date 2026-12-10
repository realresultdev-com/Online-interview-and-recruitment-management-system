import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../components/layout/DashboardLayout';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { adminService } from '../services/adminService';

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getAnalytics()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const summary = data?.summary || {};

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Recruitment Analytics & Reports</h1>
          <p className="text-sm text-slate-500">Live metrics computed directly from platform database records.</p>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="card p-5">
                <p className="text-xs text-slate-500">Open Jobs</p>
                <p className="mt-1 text-2xl font-bold">{summary.openJobsCount}</p>
              </div>
              <div className="card p-5">
                <p className="text-xs text-slate-500">Total Applications</p>
                <p className="mt-1 text-2xl font-bold">{summary.totalApplications}</p>
              </div>
              <div className="card p-5">
                <p className="text-xs text-slate-500">Accepted Offers</p>
                <p className="mt-1 text-2xl font-bold">
                  {summary.acceptedOffers} / {summary.totalOffers}
                </p>
              </div>
              <div className="card p-5">
                <p className="text-xs text-slate-500">Avg Time-to-Hire</p>
                <p className="mt-1 text-2xl font-bold">{summary.avgTimeToHireDays} days</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card p-5 space-y-3">
                <h2 className="font-semibold text-sm">Hiring Funnel Conversion by Stage</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.funnelByStage || []}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-5 space-y-3">
                <h2 className="font-semibold text-sm">Applications per Job</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.applicationsPerJob || []}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-5 space-y-3">
                <h2 className="font-semibold text-sm">Interviews Scheduled per Week</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data?.interviewsPerWeek || []}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-5 space-y-3">
                <h2 className="font-semibold text-sm">Top Skills in Demand</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.topSkillsInDemand || []} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="skill" width={100} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="demandCount" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
