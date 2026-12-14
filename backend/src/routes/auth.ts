import { Router } from 'express';
import { signup, signin } from '../controllers/authController';

const router = Router();

// Mounted at /api/auth in app.ts
router.post('/signup', signup);
router.post('/signin', signin);

export default router;
