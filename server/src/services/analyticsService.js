const { Op } = require('sequelize');
const {
  User,
  Company,
  Job,
  Application,
  PipelineStage,
  Interview,
  Offer,
  JobSkill,
  Skill,
} = require('../models');

/**
 * Computes real-time platform or company-scoped recruitment analytics directly from database records.
 */
async function getRecruitmentAnalytics({ companyId = null } = {}) {
  const jobWhere = companyId ? { company_id: companyId } : {};

  const jobs = await Job.findAll({
    where: jobWhere,
    attributes: ['id', 'title', 'status', 'company_id', 'created_at'],
  });
  const jobIds = jobs.map((j) => j.id);

  const openJobsCount = jobs.filter((j) => j.status === 'open').length;

  const applications = jobIds.length
    ? await Application.findAll({
        where: { job_id: { [Op.in]: jobIds } },
        include: [{ model: PipelineStage, as: 'currentStage', attributes: ['id', 'name', 'stage_type'] }],
      })
    : [];

  const totalApplications = applications.length;

  // Applications per job
  const appCountByJobId = {};
  applications.forEach((a) => {
    appCountByJobId[a.job_id] = (appCountByJobId[a.job_id] || 0) + 1;
  });
  const applicationsPerJob = jobs.map((j) => ({
    jobId: j.id,
    title: j.title,
    status: j.status,
    count: appCountByJobId[j.id] || 0,
  }));

  // Funnel conversion by stage type
  const stageCounts = {
    applied: 0,
    screening: 0,
    technical: 0,
    hr: 0,
    offer: 0,
    hired: 0,
    rejected: 0,
  };
  applications.forEach((a) => {
    const st = a.currentStage?.stage_type;
    if (st && Object.prototype.hasOwnProperty.call(stageCounts, st)) {
      stageCounts[st] += 1;
    }
  });
  const funnelByStage = Object.entries(stageCounts).map(([stage, count]) => ({
    stage: stage.charAt(0).toUpperCase() + stage.slice(1),
    count,
  }));

  // Average time to hire (days)
  const hiredApps = applications.filter((a) => a.status === 'hired' && a.hired_at && a.applied_at);
  let avgTimeToHireDays = 0;
  if (hiredApps.length > 0) {
    const totalDays = hiredApps.reduce((sum, a) => {
      const diffMs = new Date(a.hired_at).getTime() - new Date(a.applied_at).getTime();
      return sum + Math.max(0, diffMs / (1000 * 60 * 60 * 24));
    }, 0);
    avgTimeToHireDays = Math.round((totalDays / hiredApps.length) * 10) / 10;
  }

  // Interviews per week (last 8 weeks + upcoming 2 weeks bucketed by ISO week start)
  const applicationIds = applications.map((a) => a.id);
  const interviews = applicationIds.length
    ? await Interview.findAll({
        where: {
          application_id: { [Op.in]: applicationIds },
          status: { [Op.ne]: 'cancelled' },
        },
        attributes: ['id', 'scheduled_start', 'status', 'round_type'],
      })
    : [];

  const weekMap = {};
  interviews.forEach((iv) => {
    const d = new Date(iv.scheduled_start);
    const day = d.getUTCDay();
    const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff));
    const key = monday.toISOString().slice(0, 10);
    weekMap[key] = (weekMap[key] || 0) + 1;
  });
  const interviewsPerWeek = Object.entries(weekMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, count]) => ({ week, count }));

  // Top skills in demand from job_skills
  const jobSkills = jobIds.length
    ? await JobSkill.findAll({
        where: { job_id: { [Op.in]: jobIds } },
        include: [{ model: Skill, as: 'skill', attributes: ['id', 'name', 'category'] }],
      })
    : [];

  const skillDemandMap = {};
  jobSkills.forEach((js) => {
    if (js.skill) {
      skillDemandMap[js.skill.name] = (skillDemandMap[js.skill.name] || 0) + 1;
    }
  });
  const topSkillsInDemand = Object.entries(skillDemandMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([skill, demandCount]) => ({ skill, demandCount }));

  // Offers summary
  const offers = applicationIds.length
    ? await Offer.findAll({
        where: { application_id: { [Op.in]: applicationIds } },
        attributes: ['id', 'status'],
      })
    : [];
  const acceptedOffers = offers.filter((o) => o.status === 'accepted').length;

  // Platform totals (for admin)
  const [totalUsers, totalCompanies] = companyId
    ? [null, null]
    : await Promise.all([User.count(), Company.count()]);

  return {
    summary: {
      openJobsCount,
      totalJobsCount: jobs.length,
      totalApplications,
      totalInterviews: interviews.length,
      totalOffers: offers.length,
      acceptedOffers,
      avgTimeToHireDays,
      totalUsers,
      totalCompanies,
    },
    applicationsPerJob,
    funnelByStage,
    interviewsPerWeek,
    topSkillsInDemand,
  };
}

module.exports = { getRecruitmentAnalytics };
