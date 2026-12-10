import User from '../models/User.js';
import { asyncHandler } from '../middleware/error.js';
import { sanitizeUser } from '../utils/token.js';

// GET /api/users/profile
export const getProfile = asyncHandler(async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// PUT /api/users/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, phone, address, profileImage } = req.body;
  const user = req.user;
  if (fullName !== undefined) user.fullName = fullName;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  if (profileImage !== undefined) user.profileImage = profileImage;
  await user.save();
  res.json({ user: sanitizeUser(user) });
});

// PUT /api/users/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new password are required' });
  }
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    return res.status(401).json({ message: 'Current password is incorrect' });
  }
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password changed' });
});
