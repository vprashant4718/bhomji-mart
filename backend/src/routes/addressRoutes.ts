import { Router } from 'express';
import {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} from '../controllers/addressController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { addressSchema } from '../validations/addressValidation.js';

const router = Router();

router.use(requireAuth); // All address routes require login

router.get('/', getAddresses);
router.post('/', validateRequest(addressSchema), createAddress);
router.put('/:id', validateRequest(addressSchema), updateAddress);
router.delete('/:id', deleteAddress);

export default router;
