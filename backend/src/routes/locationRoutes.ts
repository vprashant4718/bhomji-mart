import { Router } from 'express';
import {
  reverseGeocode,
  searchLocation,
  checkServiceability,
} from '../controllers/locationController.js';
import { validateRequest } from '../middleware/validate.js';
import {
  reverseGeocodeSchema,
  searchLocationSchema,
  checkServiceabilitySchema,
} from '../validations/locationValidation.js';

const router = Router();

// POST /api/location/reverse-geocode - Resolves GPS coordinates into address & validates serviceability
router.post('/reverse-geocode', validateRequest(reverseGeocodeSchema), reverseGeocode);

// POST /api/location/search - Search locality, area, street, or pincode suggestions
router.post('/search', validateRequest(searchLocationSchema), searchLocation);

// POST /api/location/check-serviceability - Check if a pincode is in store coverage
router.post('/check-serviceability', validateRequest(checkServiceabilitySchema), checkServiceability);

export default router;

