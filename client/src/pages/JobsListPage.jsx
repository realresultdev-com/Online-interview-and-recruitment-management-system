import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, Building2, MapPin, Search } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import Pagination from '../components/common/Pagination';
import { jobService } from '../services/jobService';
import { useDebounce } from '../hooks/useDebounce';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function JobsListPage() {
  const [urlParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(() => urlParams.get('search') || '');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [skill, setSkill] = useState('');
  const [experience, setExperience] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const q = urlParams.get('search') || '';
    if (q !== search) {
      setSearch(q);
      setPage(1);
    }
  }, [urlParams]);

  const debouncedSearch = useDebounce(search, 350);
  const debouncedLocation = useDebounce(location, 350);
  const debouncedSkill = useDebounce(skill, 350);

  useEffect(() => {
    setLoading(true);
    jobService
      .list({
        page,
        limit: 9,
        search: debouncedSearch || undefined,
        location: debouncedLocation || undefined,
        job_type: jobType || undefined,
        skill: debouncedSkill || undefined,
        experience: experience !== '' ? experience : undefined,
      })
      .then((res) => {
        setJobs(res.items || []);
        setPagination(res.pagination || null);
      })
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, debouncedLocation, jobType, debouncedSkill, experience]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Open Positions</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search verified openings and apply directly with automated resume matching.
          </p>
        </div>

        <div className="card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Keyword or role..."
              className="input-field pl-9"
            />
          </div>
          <input
            type="text"
            value={skill}
            onChange={(e) => {
              setSkill(e.target.value);
              setPage(1);
            }}
            placeholder="Skill (e.g. React, Python)"
            className="input-field"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            placeholder="Location (e.g. Remote)"
            className="input-field"
          />
          <select
            value={jobType}
            onChange={(e) => {
              setJobType(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by job type"
            className="input-field"
          >
            <option value="">All Job Types</option>
            <option value="full-time">Full-time</option>
            <option value="intern">Internship</option>
            <option value="contract">Contract</option>
            <option value="part-time">Part-time</option>
          </select>
          <input
            type="number"
            min="0"
            max="30"
            step="0.5"
            value={experience}
            onChange={(e) => {
              setExperience(e.target.value);
              setPage(1);
            }}
            placeholder="Your experience (yrs)"
            className="input-field"
          />
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : jobs.length === 0 ? (
          <EmptyState
            title="No matching jobs found"
            description="Try adjusting your keyword, skill, or location filters."
          />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className="card p-5 flex flex-col justify-between hover:border-blue-500 transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-semibold text-lg text-slate-900 dark:text-white line-clamp-1">
                          {job.title}
                        </h2>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500">
                          <Building2 className="h-3.5 w-3.5" />
                          {job.company?.name}
                        </p>
                      </div>
                      <Badge variant="blue">{job.job_type}</Badge>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {job.location} ({job.work_mode})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5" /> {job.experience_min}-{job.experience_max} yrs
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{job.description}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {(job.skills || []).slice(0, 4).map((s) => (
                        <Badge key={s.id} variant="slate">
                          {s.name}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {job.salary_min ? `${formatCurrency(job.salary_min, job.salary_currency)} - ${formatCurrency(job.salary_max, job.salary_currency)}` : 'Competitive'}
                    </span>
                    <span>Deadline: {formatDate(job.deadline)}</span>
                  </div>
                </Link>
              ))}
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </main>
    </div>
  );
}
