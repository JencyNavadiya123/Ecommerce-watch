import ContactMessage from '../models/ContactMessage.js';
import { asyncHandler } from '../middleware/error.js';

// POST /api/contact (public)
export const submitContactMessage = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim() : '';
  const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || name.length > 120) {
    return res.status(400).json({ message: 'Name is required and must be 120 characters or fewer' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    return res.status(400).json({ message: 'Please provide a valid email address' });
  }
  if (orderNumber.length > 100) {
    return res.status(400).json({ message: 'Order number must be 100 characters or fewer' });
  }
  if (!topic || topic.length > 80) {
    return res.status(400).json({ message: 'Please choose a topic' });
  }
  if (!message || message.length > 5000) {
    return res.status(400).json({ message: 'Message is required and must be 5000 characters or fewer' });
  }

  await ContactMessage.create({ name, email, orderNumber, topic, message });
  res.status(201).json({ message: 'Your message was sent successfully' });
});

// GET /api/admin/messages (admin)
export const listContactMessages = asyncHandler(async (_req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).lean();
  res.json(messages);
});

// PUT /api/admin/messages/:id/status { status: new|read|closed } (admin)
export const updateContactMessageStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!['new', 'read', 'closed'].includes(status)) {
    return res.status(400).json({ message: 'Status must be new, read, or closed' });
  }

  const message = await ContactMessage.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );
  if (!message) return res.status(404).json({ message: 'Contact message not found' });
  res.json(message);
});
