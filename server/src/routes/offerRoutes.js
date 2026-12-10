const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const offerController = require('../controllers/offerController');

const router = express.Router();

const createOfferSchema = z.object({
  application_id: z.coerce.number().int().positive(),
  role_title: z.string().min(2).max(180).optional(),
  salary_amount: z.coerce.number().positive(),
  salary_currency: z.string().max(10).default('USD'),
  joining_date: z.string().min(8),
  expiry_date: z.string().min(8),
  benefits: z.string().optional().nullable(),
  terms: z.string().optional().nullable(),
});

const respondOfferSchema = z.object({
  status: z.enum(['accepted', 'declined']),
  note: z.string().max(1000).optional().nullable(),
});

router.use(authenticate);
router.get('/', offerController.listOffers);
router.get('/:id', offerController.getOfferById);
router.post('/', authorize('recruiter', 'admin'), validate(createOfferSchema), offerController.createAndSendOffer);
router.patch('/:id/respond', authorize('candidate'), validate(respondOfferSchema), offerController.respondToOffer);
router.get('/:id/pdf', offerController.downloadOfferPdf);

module.exports = router;
