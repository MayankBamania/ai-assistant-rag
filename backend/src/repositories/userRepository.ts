import { supabaseClient } from '../db/supabase';
import { User, UserRow } from '../types';

/**
 * Find a user row (including password_hash) by email.
 * Returns null if not found.
 */
export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const { data, error } = await supabaseClient
    .from('users')
    .select('id, name, email, phone, type, password_hash, created_at')
    .eq('email', email.toLowerCase())
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // no rows found
    throw error;
  }
  return data as UserRow;
}

/**
 * Insert a new user and return the public-safe User (no hash).
 */
export async function insertUser(params: {
  name: string;
  email: string;
  phone: string | null;
  type: 'TRAINER' | 'LEARNER';
  password_hash: string;
}): Promise<User> {
  const { data, error } = await supabaseClient
    .from('users')
    .insert({
      name: params.name,
      email: params.email.toLowerCase(),
      phone: params.phone ?? null,
      type: params.type,
      password_hash: params.password_hash,
    })
    .select('id, name, email, phone, type, created_at')
    .single();

  if (error) throw error;
  return data as User;
}
