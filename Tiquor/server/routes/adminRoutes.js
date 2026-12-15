import { Router } from 'express';
import {
  dashboard,
  listCustomers,
  getCustomer,
  setCustomerStatus,
  adminListProducts,
  adminListOrders,
  adminUpdateOrder,
} from '../controllers/dashboardController.js';
import { listContactMessages, updateContactMessageStatus } from '../controllers/contactController.js';
import { protect } from '../middleware/auth.js';
import { adminOnly } from '../middleware/adminOnly.js';
import { upload } from '../middleware/upload.js';

const router = Router();
router.use(protect, adminOnly); // everything here is admin-only

router.get('/dashboard', dashboard);

router.get('/customers', listCustomers);
router.get('/customers/:id', getCustomer);
router.put('/customers/:id/status', setCustomerStatus);

router.get('/products', adminListProducts);
router.get('/orders', adminListOrders);
router.put('/orders/:id', adminUpdateOrder);
router.get('/messages', listContactMessages);
router.put('/messages/:id/status', updateContactMessageStatus);

// Image upload: returns the public URL(s) for the saved file(s).
router.post('/upload', upload.array('images', 6), (req, res) => {
  const files = (req.files || []).map((f) => ({
    filename: f.filename,
    url: `/uploads/${f.filename}`,
  }));
  res.status(201).json({ files });
});

export default router;
