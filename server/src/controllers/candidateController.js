const path = require('path');
const fs = require('fs');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { verifyResumeMagicBytes } = require('../middleware/uploadMiddleware');
const { extractResumeText, extractSkillsFromText } = require('../utils/resumeParser');
const {
  CandidateProfile,
  Education,
  Experience,
  CandidateSkill,
  Skill,
  Resume,
  User,
} = require('../models');

async function getOrCreateProfile(userId) {
  let profile = await CandidateProfile.findOne({ where: { user_id: userId } });
  if (!profile) {
    profile = await CandidateProfile.create({ user_id: userId });
  }
  return profile;
}

const getCandidateProfile = asyncHandler(async (req, res) => {
  const targetUserId = req.params.userId ? Number(req.params.userId) : req.user.id;
  if (req.user.role === 'candidate' && targetUserId !== req.user.id) {
    throw new ApiError(403, 'You can only view your own candidate profile');
  }

  await getOrCreateProfile(targetUserId);

  const profile = await CandidateProfile.findOne({
    where: { user_id: targetUserId },
    include: [
      { model: User, as: 'user', attributes: ['id', 'first_name', 'last_name', 'email', 'phone'] },
      { model: Education, as: 'educations' },
      { model: Experience, as: 'experiences' },
      {
        model: CandidateSkill,
        as: 'candidateSkills',
        include: [{ model: Skill, as: 'skill' }],
      },
    ],
  });

  const resumes = await Resume.findAll({
    where: { user_id: targetUserId },
    order: [['created_at', 'DESC']],
  });

  return sendSuccess(res, { data: { profile, resumes } });
});

const updateCandidateProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user.id);
  const {
    headline,
    summary,
    location,
    linkedin_url,
    github_url,
    portfolio_url,
    total_experience_years,
    expected_salary,
    notice_period_days,
    skills,
  } = req.body;

  await profile.update({
    headline,
    summary,
    location,
    linkedin_url,
    github_url,
    portfolio_url,
    total_experience_years: total_experience_years ?? profile.total_experience_years,
    expected_salary: expected_salary ?? profile.expected_salary,
    notice_period_days: notice_period_days ?? profile.notice_period_days,
  });

  if (Array.isArray(skills)) {
    await CandidateSkill.destroy({ where: { candidate_profile_id: profile.id } });
    for (const s of skills) {
      const name = typeof s === 'string' ? s.trim() : s.name?.trim();
      if (!name) continue;
      const [skill] = await Skill.findOrCreate({
        where: { name },
        defaults: { name, category: 'General' },
      });
      await CandidateSkill.create({
        candidate_profile_id: profile.id,
        skill_id: skill.id,
        proficiency: s.proficiency || 'intermediate',
        years_of_experience: s.years_of_experience ?? 1,
      });
    }
  }

  const updated = await CandidateProfile.findByPk(profile.id, {
    include: [
      { model: Education, as: 'educations' },
      { model: Experience, as: 'experiences' },
      { model: CandidateSkill, as: 'candidateSkills', include: [{ model: Skill, as: 'skill' }] },
    ],
  });

  return sendSuccess(res, { data: updated, message: 'Candidate profile updated' });
});

const addEducation = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user.id);
  const edu = await Education.create({ ...req.body, candidate_profile_id: profile.id });
  return sendSuccess(res, { statusCode: 201, data: edu, message: 'Education added' });
});

const deleteEducation = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user.id);
  const edu = await Education.findOne({ where: { id: req.params.id, candidate_profile_id: profile.id } });
  if (!edu) throw new ApiError(404, 'Education record not found');
  await edu.destroy();
  return sendSuccess(res, { message: 'Education removed' });
});

const addExperience = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user.id);
  const exp = await Experience.create({ ...req.body, candidate_profile_id: profile.id });
  return sendSuccess(res, { statusCode: 201, data: exp, message: 'Experience added' });
});

const deleteExperience = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user.id);
  const exp = await Experience.findOne({ where: { id: req.params.id, candidate_profile_id: profile.id } });
  if (!exp) throw new ApiError(404, 'Experience record not found');
  await exp.destroy();
  return sendSuccess(res, { message: 'Experience removed' });
});

const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Resume file (PDF or DOCX) is required');

  verifyResumeMagicBytes(req.file.path, req.file.mimetype);

  let extractedText = '';
  try {
    extractedText = await extractResumeText(req.file.path, req.file.mimetype);
  } catch (err) {
    extractedText = '';
  }

  const dbSkills = await Skill.findAll({ attributes: ['name'] });
  const parsedSkills = extractSkillsFromText(
    extractedText,
    dbSkills.map((s) => s.name)
  );

  // Mark previous resumes as non-primary
  await Resume.update({ is_primary: false }, { where: { user_id: req.user.id } });

  const resume = await Resume.create({
    user_id: req.user.id,
    file_name: req.file.originalname,
    file_path: `/uploads/resumes/${req.file.filename}`,
    mime_type: req.file.mimetype,
    file_size: req.file.size,
    extracted_text: extractedText,
    parsed_skills: parsedSkills,
    is_primary: true,
  });

  // Sync newly discovered skills into candidate profile if not present
  if (parsedSkills.length > 0) {
    const profile = await getOrCreateProfile(req.user.id);
    for (const skillName of parsedSkills) {
      const [skill] = await Skill.findOrCreate({
        where: { name: skillName },
        defaults: { name: skillName, category: 'Extracted' },
      });
      await CandidateSkill.findOrCreate({
        where: { candidate_profile_id: profile.id, skill_id: skill.id },
        defaults: { proficiency: 'intermediate', years_of_experience: 1 },
      });
    }
  }

  return sendSuccess(res, {
    statusCode: 201,
    data: resume,
    message: `Resume uploaded and parsed (${parsedSkills.length} skills detected)`,
  });
});

const downloadResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findByPk(req.params.id);
  if (!resume) throw new ApiError(404, 'Resume not found');

  if (req.user.role === 'candidate' && resume.user_id !== req.user.id) {
    throw new ApiError(403, 'Access denied');
  }

  const absolutePath = path.resolve(__dirname, '../../', resume.file_path.replace(/^\//, ''));
  if (!fs.existsSync(absolutePath)) {
    throw new ApiError(404, 'Resume file not found on disk');
  }

  return res.download(absolutePath, resume.file_name);
});

module.exports = {
  getCandidateProfile,
  updateCandidateProfile,
  addEducation,
  deleteEducation,
  addExperience,
  deleteExperience,
  uploadResume,
  downloadResume,
};
