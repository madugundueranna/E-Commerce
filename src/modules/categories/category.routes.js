import { Router } from 'express';
import * as categoryController from './category.controller.js';

const router = Router();

router.get('/', categoryController.getCategoryTree);
router.get('/tree', categoryController.getCategoryTree);
router.get('/:slug', categoryController.getCategoryBySlug);

export default router;
