import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { findUserByEmail, insertUser } from '../repositories/userRepository';
import { User } from '../types';

const BCRYPT_ROUNDS = 10;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET environment variable is not set');
  return secret;
}

export interface AuthResult {
  token: string;
  user: User;
}

/**
 * Register a new user.
 * Throws if the email is already taken.
 */
export async function signUp(params: {
  name: string;
  email: string;
  phone: string | null;
  type: 'TRAINER' | 'LEARNER';
  password: string;
}): Promise<AuthResult> {
  // 1. Reject duplicate email
  const existing = await findUserByEmail(params.email);
  if (existing) {
    const err = new Error('Email is already registered') as Error & { statusCode: number };
    err.statusCode = 409;
    throw err;
  }

  // 2. Hash password
  const password_hash = await bcrypt.hash(params.password, BCRYPT_ROUNDS);

  // 3. Persist user
  const user = await insertUser({
    name: params.name,
    email: params.email,
    phone: params.phone,
    type: params.type,
    password_hash,
  });

  // 4. Issue JWT
  const token = jwt.sign(
    { sub: user.id, email: user.email, type: user.type },
    getJwtSecret(),
    { expiresIn: '7d' }
  );

  return { token, user };
}

/**
 * Authenticate an existing user.
 * Throws with statusCode 401 on bad credentials.
 */
export async function signIn(params: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  // Use a generic message to avoid leaking which field is wrong
  const invalid = new Error('Invalid email or password') as Error & { statusCode: number };
  invalid.statusCode = 401;

  const userRow = await findUserByEmail(params.email);
  if (!userRow) throw invalid;

  const passwordMatch = await bcrypt.compare(params.password, userRow.password_hash);
  if (!passwordMatch) throw invalid;

  // Strip the hash before returning
  const { password_hash: _, ...user } = userRow;

  const token = jwt.sign(
    { sub: user.id, email: user.email, type: user.type },
    getJwtSecret(),
    { expiresIn: '7d' }
  );

  return { token, user };
}
