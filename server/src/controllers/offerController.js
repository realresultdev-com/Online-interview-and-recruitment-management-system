const path = require('path');
const fs = require('fs');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { generateOfferPdf } = require('../utils/offerPdfGenerator');
const { sendOfferEmail } = require('../services/emailService');
const { createNotification } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');
const { transitionApplicationStage } = require('./applicationController');
const { Offer, Application, Job, Company, User, PipelineStage } = require('../models');

const listOffers = asyncHandler(async (req, res) => {
  const include = [
    {
      model: Application,
      as: 'application',
      required: true,
      where: req.user.role === 'candidate' ? { candidate_id: req.user.id } : undefined,
      include: [
        {
          model: Job,
          as: 'job',
          required: true,
          where:
            req.user.role === 'recruiter' && req.user.company_id
              ? { company_id: req.user.company_id }
              : undefined,
          include: [{ model: Company, as: 'company', attributes: ['id', 'name', 'location', 'website'] }],
        },
        { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
      ],
    },
  ];

  const offers = await Offer.findAll({
    include,
    order: [['created_at', 'DESC']],
  });

  return sendSuccess(res, { data: offers });
});

const getOfferById = asyncHandler(async (req, res) => {
  const offer = await Offer.findByPk(req.params.id, {
    include: [
      {
        model: Application,
        as: 'application',
        include: [
          { model: Job, as: 'job', include: [{ model: Company, as: 'company' }] },
          { model: User, as: 'candidate', attributes: ['id', 'first_name', 'last_name', 'email'] },
        ],
      },
      { model: User, as: 'sender', attributes: ['id', 'first_name', 'last_name', 'email'] },
    ],
  });
  if (!offer) throw new ApiError(404, 'Offer not found');

  if (req.user.role === 'candidate' && offer.application.candidate_id !== req.user.id) {
    throw new ApiError(403, 'Access denied');
  }
  if (req.user.role === 'recruiter' && offer.application.job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  return sendSuccess(res, { data: offer });
});

const createAndSendOffer = asyncHandler(async (req, res) => {
  const {
    application_id,
    role_title,
    salary_amount,
    salary_currency,
    joining_date,
    expiry_date,
    benefits,
    terms,
  } = req.body;

  const application = await Application.findByPk(application_id, {
    include: [
      {
        model: Job,
        as: 'job',
        include: [
          { model: Company, as: 'company' },
          { model: PipelineStage, as: 'pipelineStages' },
        ],
      },
      { model: User, as: 'candidate' },
    ],
  });
  if (!application) throw new ApiError(404, 'Application not found');

  if (req.user.role === 'recruiter' && application.job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  const existing = await Offer.findOne({ where: { application_id } });
  if (existing) {
    throw new ApiError(409, 'An offer already exists for this application');
  }

  const offer = await Offer.create({
    application_id,
    sent_by: req.user.id,
    role_title: role_title || application.job.title,
    salary_amount,
    salary_currency: salary_currency || application.job.salary_currency || 'USD',
    joining_date,
    expiry_date,
    benefits,
    terms,
    status: 'sent',
    sent_at: new Date(),
  });

  const pdfRelativePath = await generateOfferPdf({
    offerId: offer.id,
    companyName: application.job.company.name,
    companyLocation: application.job.company.location,
    companyWebsite: application.job.company.website,
    candidateName: `${application.candidate.first_name} ${application.candidate.last_name}`,
    candidateEmail: application.candidate.email,
    roleTitle: offer.role_title,
    salaryAmount: offer.salary_amount,
    salaryCurrency: offer.salary_currency,
    joiningDate: offer.joining_date,
    expiryDate: offer.expiry_date,
    benefits: offer.benefits,
    terms: offer.terms,
    recruiterName: `${req.user.first_name} ${req.user.last_name}`,
  });

  await offer.update({ pdf_path: pdfRelativePath });

  // Move pipeline stage to Offer if present
  const offerStage = application.job.pipelineStages?.find((s) => s.stage_type === 'offer');
  if (offerStage && application.current_stage_id !== offerStage.id) {
    await transitionApplicationStage({
      application,
      targetStageId: offerStage.id,
      changedByUserId: req.user.id,
      notes: 'Offer letter generated and sent',
    });
  }

  const pdfFullPath = path.resolve(__dirname, '../../', pdfRelativePath.replace(/^\//, ''));
  await sendOfferEmail({
    candidate: application.candidate,
    offer,
    companyName: application.job.company.name,
    pdfFullPath,
  });

  await createNotification({
    userId: application.candidate_id,
    type: 'offer_sent',
    title: `Offer Received: ${offer.role_title}`,
    message: `${application.job.company.name} sent you an official offer letter.`,
    link: `/offers/${offer.id}`,
  });

  await logAudit({
    userId: req.user.id,
    action: 'OFFER_SENT',
    entityType: 'offer',
    entityId: offer.id,
    details: { application_id, salary_amount: offer.salary_amount },
    req,
  });

  return sendSuccess(res, { statusCode: 201, data: offer, message: 'Offer letter generated and sent' });
});

const respondToOffer = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const offer = await Offer.findByPk(req.params.id, {
    include: [
      {
        model: Application,
        as: 'application',
        include: [
          {
            model: Job,
            as: 'job',
            include: [{ model: PipelineStage, as: 'pipelineStages' }],
          },
        ],
      },
    ],
  });
  if (!offer) throw new ApiError(404, 'Offer not found');

  if (offer.application.candidate_id !== req.user.id) {
    throw new ApiError(403, 'Only the offered candidate can respond to this offer');
  }
  if (offer.status !== 'sent') {
    throw new ApiError(400, `Offer has already been ${offer.status}`);
  }
  if (new Date(offer.expiry_date) < new Date(new Date().toISOString().slice(0, 10))) {
    await offer.update({ status: 'expired' });
    throw new ApiError(400, 'This offer has expired');
  }

  await offer.update({
    status,
    candidate_response_note: note || null,
    responded_at: new Date(),
  });

  const targetType = status === 'accepted' ? 'hired' : 'rejected';
  const targetStage = offer.application.job.pipelineStages?.find((s) => s.stage_type === targetType);
  if (targetStage) {
    await transitionApplicationStage({
      application: offer.application,
      targetStageId: targetStage.id,
      changedByUserId: req.user.id,
      notes: `Candidate ${status} the offer`,
    });
  }

  await createNotification({
    userId: offer.sent_by,
    type: `offer_${status}`,
    title: `Offer ${status === 'accepted' ? 'Accepted' : 'Declined'}`,
    message: `${req.user.first_name} ${req.user.last_name} ${status} the offer for ${offer.role_title}.`,
    link: `/offers/${offer.id}`,
  });

  await logAudit({
    userId: req.user.id,
    action: `OFFER_${status.toUpperCase()}`,
    entityType: 'offer',
    entityId: offer.id,
    req,
  });

  return sendSuccess(res, { data: offer, message: `Offer ${status} successfully` });
});

const downloadOfferPdf = asyncHandler(async (req, res) => {
  const offer = await Offer.findByPk(req.params.id, {
    include: [{ model: Application, as: 'application', include: [{ model: Job, as: 'job' }] }],
  });
  if (!offer || !offer.pdf_path) throw new ApiError(404, 'Offer PDF not found');

  if (req.user.role === 'candidate' && offer.application.candidate_id !== req.user.id) {
    throw new ApiError(403, 'Access denied');
  }
  if (req.user.role === 'recruiter' && offer.application.job.company_id !== req.user.company_id) {
    throw new ApiError(403, 'Access denied');
  }

  const fullPath = path.resolve(__dirname, '../../', offer.pdf_path.replace(/^\//, ''));
  if (!fs.existsSync(fullPath)) throw new ApiError(404, 'Offer PDF file missing from storage');

  return res.download(fullPath, `Offer-${offer.role_title.replace(/\s+/g, '_')}.pdf`);
});

module.exports = {
  listOffers,
  getOfferById,
  createAndSendOffer,
  respondToOffer,
  downloadOfferPdf,
};
