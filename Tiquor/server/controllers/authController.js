import crypto from 'crypto';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/error.js';
import { sendTokenCookie, sanitizeUser } from '../utils/token.js';

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  if (!fullName || !email || !password) {
    return res.status(400).json({ message: 'Full name, email and password are required' });
  }
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return res.status(409).json({ message: 'An account with this email already exists' });

  // Public registration can NEVER create an admin — role is forced to customer.
  const user = await User.create({ fullName, email, phone, password, role: 'customer' });
  sendTokenCookie(res, user._id);
  res.status(201).json({ user: sanitizeUser(user) });
});

// POST /api/auth/login
// Accepts { email | identifier, password } — identifier may be an email OR username.
export const login = asyncHandler(async (req, res) => {
  const { email, identifier, password } = req.body;
  const handle = (identifier || email || '').trim().toLowerCase();
  if (!handle || !password) return res.status(400).json({ message: 'Email/username and password are required' });

  const user = await User.findOne({ $or: [{ email: handle }, { username: handle }] }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (user.status === 'disabled') return res.status(403).json({ message: 'Account is disabled' });

  sendTokenCookie(res, user._id);
  res.json({ user: sanitizeUser(user) });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// POST /api/auth/forgot-password
// Dev build: we return the reset token in the response (no email service wired).
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  // Always answer the same way so we don't reveal which emails exist.
  if (!user) return res.json({ message: 'If that email exists, a reset link has been sent' });

  const raw = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(raw).digest('hex');
  user.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  await user.save({ validateBeforeSave: false });

  const payload = { message: 'If that email exists, a reset link has been sent' };
  if (process.env.NODE_ENV !== 'production') payload.resetToken = raw; // dev convenience
  res.json(payload);
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) return res.status(400).json({ message: 'Token and new password are required' });

  const hashed = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) return res.status(400).json({ message: 'Invalid or expired reset token' });

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  res.json({ message: 'Password has been reset. You can now log in.' });
});
