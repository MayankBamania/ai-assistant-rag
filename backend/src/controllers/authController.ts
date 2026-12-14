import { Request, Response } from 'express';
import { signUp, signIn } from '../services/authService';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*()\-_=+\[\]{};:'",.<>/?\\|`~]).{8,}$/;
const PHONE_REGEX   = /^\+?[0-9]{7,15}$/;

/**
 * POST /api/auth/signup
 *
 * Body: { name, email, phone?, password, type }
 */
export async function signup(req: Request, res: Response): Promise<void> {
  const { name, email, phone, password, type } = req.body as Record<string, unknown>;

  // ── Validation ───────────────────────────────────────────────────────────
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'A valid email is required' });
    return;
  }
  if (phone !== undefined && phone !== null && phone !== '') {
    if (typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim())) {
      res.status(400).json({ error: 'Phone must be 7–15 digits with an optional leading +' });
      return;
    }
  }
  if (!password || typeof password !== 'string' || !PASSWORD_REGEX.test(password)) {
    res.status(400).json({
      error:
        'Password must be at least 8 characters and include an uppercase letter, lowercase letter, number, and special character',
    });
    return;
  }
  if (type !== 'TRAINER' && type !== 'LEARNER') {
    res.status(400).json({ error: 'type must be TRAINER or LEARNER' });
    return;
  }

  // ── Business logic ────────────────────────────────────────────────────────
  try {
    const result = await signUp({
      name: (name as string).trim(),
      email: (email as string).trim(),
      phone: phone ? (phone as string).trim() : null,
      type: type as 'TRAINER' | 'LEARNER',
      password: password as string,
    });
    res.status(201).json(result);
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    console.error('[authController] signup error:', e.message);
    res.status(e.statusCode ?? 500).json({ error: e.message ?? 'Failed to sign up' });
  }
}

/**
 * POST /api/auth/signin
 *
 * Body: { email, password }
 */
export async function signin(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as Record<string, unknown>;

  if (!email || typeof email !== 'string') {
    res.status(400).json({ error: 'email is required' });
    return;
  }
  if (!password || typeof password !== 'string') {
    res.status(400).json({ error: 'password is required' });
    return;
  }

  try {
    const result = await signIn({ email: email.trim(), password });
    res.status(200).json(result);
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    console.error('[authController] signin error:', e.message);
    res.status(e.statusCode ?? 500).json({ error: e.message ?? 'Failed to sign in' });
  }
}
