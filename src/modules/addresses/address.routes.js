import { Router } from 'express';
import * as addressController from './address.controller.js';
import { addressValidators, updateAddressValidators } from './address.validators.js';
import validate from '../../middleware/validate.middleware.js';
import authenticate from '../../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/', addressController.getAddresses);
router.post('/', addressValidators, validate, addressController.createAddress);
router.patch('/:addressId', updateAddressValidators, validate, addressController.updateAddress);
router.delete('/:addressId', addressController.deleteAddress);
router.patch('/:addressId/default', addressController.setDefaultAddress);

export default router;
