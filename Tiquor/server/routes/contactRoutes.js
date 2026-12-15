import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { submitContactMessage } from '../controllers/contactController.js';

const router = Router();

router.post(
  '/',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many messages sent. Please try again later.' },
  }),
  submitContactMessage
);

export default router;
