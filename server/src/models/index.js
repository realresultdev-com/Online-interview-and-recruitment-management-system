const { Sequelize } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize =
  dbConfig.dialect === 'sqlite'
    ? new Sequelize({
        dialect: 'sqlite',
        storage: dbConfig.storage,
        logging: dbConfig.logging,
        define: dbConfig.define,
      })
    : new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, {
        host: dbConfig.host,
        port: dbConfig.port,
        dialect: dbConfig.dialect,
        logging: dbConfig.logging,
        pool: dbConfig.pool,
        define: dbConfig.define,
      });

const Role = require('./Role')(sequelize);
const User = require('./User')(sequelize);
const RefreshToken = require('./RefreshToken')(sequelize);
const Company = require('./Company')(sequelize);
const Skill = require('./Skill')(sequelize);
const CandidateProfile = require('./CandidateProfile')(sequelize);
const Education = require('./Education')(sequelize);
const Experience = require('./Experience')(sequelize);
const CandidateSkill = require('./CandidateSkill')(sequelize);
const Resume = require('./Resume')(sequelize);
const Job = require('./Job')(sequelize);
const JobSkill = require('./JobSkill')(sequelize);
const PipelineStage = require('./PipelineStage')(sequelize);
const Application = require('./Application')(sequelize);
const ApplicationStageHistory = require('./ApplicationStageHistory')(sequelize);
const InterviewerAvailability = require('./InterviewerAvailability')(sequelize);
const Interview = require('./Interview')(sequelize);
const InterviewParticipant = require('./InterviewParticipant')(sequelize);
const InterviewFeedback = require('./InterviewFeedback')(sequelize);
const Question = require('./Question')(sequelize);
const Test = require('./Test')(sequelize);
const TestQuestion = require('./TestQuestion')(sequelize);
const TestAttempt = require('./TestAttempt')(sequelize);
const Offer = require('./Offer')(sequelize);
const Notification = require('./Notification')(sequelize);
const AuditLog = require('./AuditLog')(sequelize);
const AiInterview = require('./AiInterview')(sequelize);

// Associations
Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });

User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Company, { foreignKey: 'owner_id', as: 'ownedCompanies' });
Company.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

Company.hasMany(User, { foreignKey: 'company_id', as: 'members' });
User.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

User.hasOne(CandidateProfile, { foreignKey: 'user_id', as: 'candidateProfile', onDelete: 'CASCADE' });
CandidateProfile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

CandidateProfile.hasMany(Education, {
  foreignKey: 'candidate_profile_id',
  as: 'educations',
  onDelete: 'CASCADE',
});
Education.belongsTo(CandidateProfile, {
  foreignKey: 'candidate_profile_id',
  as: 'candidateProfile',
});

CandidateProfile.hasMany(Experience, {
  foreignKey: 'candidate_profile_id',
  as: 'experiences',
  onDelete: 'CASCADE',
});
Experience.belongsTo(CandidateProfile, {
  foreignKey: 'candidate_profile_id',
  as: 'candidateProfile',
});

CandidateProfile.belongsToMany(Skill, {
  through: CandidateSkill,
  foreignKey: 'candidate_profile_id',
  otherKey: 'skill_id',
  as: 'skills',
});
Skill.belongsToMany(CandidateProfile, {
  through: CandidateSkill,
  foreignKey: 'skill_id',
  otherKey: 'candidate_profile_id',
  as: 'candidateProfiles',
});
CandidateProfile.hasMany(CandidateSkill, {
  foreignKey: 'candidate_profile_id',
  as: 'candidateSkills',
  onDelete: 'CASCADE',
});
CandidateSkill.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });
CandidateSkill.belongsTo(CandidateProfile, {
  foreignKey: 'candidate_profile_id',
  as: 'candidateProfile',
});

User.hasMany(Resume, { foreignKey: 'user_id', as: 'resumes', onDelete: 'CASCADE' });
Resume.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Company.hasMany(Job, { foreignKey: 'company_id', as: 'jobs', onDelete: 'CASCADE' });
Job.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

User.hasMany(Job, { foreignKey: 'recruiter_id', as: 'postedJobs' });
Job.belongsTo(User, { foreignKey: 'recruiter_id', as: 'recruiter' });

Job.belongsToMany(Skill, {
  through: JobSkill,
  foreignKey: 'job_id',
  otherKey: 'skill_id',
  as: 'skills',
});
Skill.belongsToMany(Job, {
  through: JobSkill,
  foreignKey: 'skill_id',
  otherKey: 'job_id',
  as: 'jobs',
});
Job.hasMany(JobSkill, { foreignKey: 'job_id', as: 'jobSkills', onDelete: 'CASCADE' });
JobSkill.belongsTo(Skill, { foreignKey: 'skill_id', as: 'skill' });

Job.hasMany(PipelineStage, { foreignKey: 'job_id', as: 'pipelineStages', onDelete: 'CASCADE' });
PipelineStage.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

Job.hasMany(Application, { foreignKey: 'job_id', as: 'applications', onDelete: 'CASCADE' });
Application.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

User.hasMany(Application, { foreignKey: 'candidate_id', as: 'applications', onDelete: 'CASCADE' });
Application.belongsTo(User, { foreignKey: 'candidate_id', as: 'candidate' });

Resume.hasMany(Application, { foreignKey: 'resume_id', as: 'applications' });
Application.belongsTo(Resume, { foreignKey: 'resume_id', as: 'resume' });

PipelineStage.hasMany(Application, { foreignKey: 'current_stage_id', as: 'applications' });
Application.belongsTo(PipelineStage, { foreignKey: 'current_stage_id', as: 'currentStage' });

Application.hasMany(ApplicationStageHistory, {
  foreignKey: 'application_id',
  as: 'stageHistory',
  onDelete: 'CASCADE',
});
ApplicationStageHistory.belongsTo(Application, {
  foreignKey: 'application_id',
  as: 'application',
});
ApplicationStageHistory.belongsTo(PipelineStage, {
  foreignKey: 'from_stage_id',
  as: 'fromStage',
});
ApplicationStageHistory.belongsTo(PipelineStage, {
  foreignKey: 'to_stage_id',
  as: 'toStage',
});
ApplicationStageHistory.belongsTo(User, {
  foreignKey: 'changed_by',
  as: 'changer',
});

User.hasMany(InterviewerAvailability, {
  foreignKey: 'interviewer_id',
  as: 'availabilities',
  onDelete: 'CASCADE',
});
InterviewerAvailability.belongsTo(User, { foreignKey: 'interviewer_id', as: 'interviewer' });

Application.hasMany(Interview, {
  foreignKey: 'application_id',
  as: 'interviews',
  onDelete: 'CASCADE',
});
Interview.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });

User.hasMany(Interview, { foreignKey: 'scheduled_by', as: 'scheduledInterviews' });
Interview.belongsTo(User, { foreignKey: 'scheduled_by', as: 'scheduler' });

Interview.hasMany(InterviewParticipant, {
  foreignKey: 'interview_id',
  as: 'participants',
  onDelete: 'CASCADE',
});
InterviewParticipant.belongsTo(Interview, { foreignKey: 'interview_id', as: 'interview' });
InterviewParticipant.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(InterviewParticipant, {
  foreignKey: 'user_id',
  as: 'interviewParticipations',
  onDelete: 'CASCADE',
});

Interview.hasMany(InterviewFeedback, {
  foreignKey: 'interview_id',
  as: 'feedbacks',
  onDelete: 'CASCADE',
});
InterviewFeedback.belongsTo(Interview, { foreignKey: 'interview_id', as: 'interview' });
InterviewFeedback.belongsTo(User, { foreignKey: 'interviewer_id', as: 'interviewer' });

User.hasMany(Question, { foreignKey: 'created_by', as: 'createdQuestions' });
Question.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
Company.hasMany(Question, { foreignKey: 'company_id', as: 'questions' });
Question.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

Job.hasMany(Test, { foreignKey: 'job_id', as: 'tests', onDelete: 'CASCADE' });
Test.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });
User.hasMany(Test, { foreignKey: 'created_by', as: 'createdTests' });
Test.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

Test.belongsToMany(Question, {
  through: TestQuestion,
  foreignKey: 'test_id',
  otherKey: 'question_id',
  as: 'questions',
});
Question.belongsToMany(Test, {
  through: TestQuestion,
  foreignKey: 'question_id',
  otherKey: 'test_id',
  as: 'tests',
});
Test.hasMany(TestQuestion, { foreignKey: 'test_id', as: 'testQuestions', onDelete: 'CASCADE' });
TestQuestion.belongsTo(Question, { foreignKey: 'question_id', as: 'question' });

Test.hasMany(TestAttempt, { foreignKey: 'test_id', as: 'attempts', onDelete: 'CASCADE' });
TestAttempt.belongsTo(Test, { foreignKey: 'test_id', as: 'test' });
Application.hasMany(TestAttempt, {
  foreignKey: 'application_id',
  as: 'testAttempts',
  onDelete: 'CASCADE',
});
TestAttempt.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });
User.hasMany(TestAttempt, { foreignKey: 'candidate_id', as: 'testAttempts' });
TestAttempt.belongsTo(User, { foreignKey: 'candidate_id', as: 'candidate' });

Application.hasOne(Offer, { foreignKey: 'application_id', as: 'offer', onDelete: 'CASCADE' });
Offer.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });
Offer.belongsTo(User, { foreignKey: 'sent_by', as: 'sender' });

User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications', onDelete: 'CASCADE' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(AiInterview, { foreignKey: 'user_id', as: 'aiInterviews', onDelete: 'CASCADE' });
AiInterview.belongsTo(User, { foreignKey: 'user_id', as: 'candidate' });
Application.hasOne(AiInterview, { foreignKey: 'application_id', as: 'aiInterview', onDelete: 'CASCADE' });
AiInterview.belongsTo(Application, { foreignKey: 'application_id', as: 'application' });
Job.hasMany(AiInterview, { foreignKey: 'job_id', as: 'aiInterviews', onDelete: 'SET NULL' });
AiInterview.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });

module.exports = {
  sequelize,
  Sequelize,
  Role,
  User,
  RefreshToken,
  Company,
  Skill,
  CandidateProfile,
  Education,
  Experience,
  CandidateSkill,
  Resume,
  Job,
  JobSkill,
  PipelineStage,
  Application,
  ApplicationStageHistory,
  InterviewerAvailability,
  Interview,
  InterviewParticipant,
  InterviewFeedback,
  Question,
  Test,
  TestQuestion,
  TestAttempt,
  Offer,
  Notification,
  AuditLog,
  AiInterview,
};
