const express = require('express');
const authRoutes = require('./authRoutes');
const profileRoutes = require('./profileRoutes');
const companyRoutes = require('./companyRoutes');
const jobRoutes = require('./jobRoutes');
const candidateRoutes = require('./candidateRoutes');
const applicationRoutes = require('./applicationRoutes');
const interviewRoutes = require('./interviewRoutes');
const questionRoutes = require('./questionRoutes');
const testRoutes = require('./testRoutes');
const feedbackRoutes = require('./feedbackRoutes');
const offerRoutes = require('./offerRoutes');
const notificationRoutes = require('./notificationRoutes');
const adminRoutes = require('./adminRoutes');
const codeRoutes = require('./codeRoutes');
const aiInterviewRoutes = require('./aiInterviewRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() }, message: 'Healthy', errors: null });
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/companies', companyRoutes);
router.use('/jobs', jobRoutes);
router.use('/candidates', candidateRoutes);
router.use('/applications', applicationRoutes);
router.use('/interviews', interviewRoutes);
router.use('/questions', questionRoutes);
router.use('/tests', testRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/offers', offerRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);
router.use('/code', codeRoutes);
router.use('/ai-interviews', aiInterviewRoutes);

module.exports = router;
