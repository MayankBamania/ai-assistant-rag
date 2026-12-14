export interface Course {
  id: string;
  title: string;
  created_at?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  type: 'TRAINER' | 'LEARNER';
  created_at?: string;
}

/** User row as stored in DB — includes the hash; never send this to clients. */
export interface UserRow extends User {
  password_hash: string;
}

export interface Lecture {
  id: string;
  course_id: string;
  title: string;
  video_type: 'youtube' | 'upload';
  video_url: string;
  ingestion_status: 'pending' | 'processing' | 'ready' | 'failed';
  created_at?: string; // ISO 8601 — set by DB DEFAULT now(), optional on insert
}

export interface Chunk {
  id: string;
  lecture_id: string;
  course_id: string;
  text: string;
  embedding: number[];       // 768-dim
  timestamp_start: number;   // seconds
  timestamp_end: number;     // seconds
  created_at?: string;       // ISO 8601 — set by DB DEFAULT now(), optional on insert
}

export interface SemanticCacheEntry {
  id: string;
  lecture_id: string;
  course_id: string;
  question_text: string;
  question_embedding: number[];  // 768-dim
  answer_text: string;
  created_at: string;            // ISO 8601
}

export interface Citation {
  timestamp: number;  // seconds
  url: string;        // deeplink: {video_url}&t={timestamp}s
}

export interface QuerySSEPayload {
  type: 'token' | 'citations' | 'done' | 'error';
  content?: string;           // type === 'token'
  items?: Citation[];         // type === 'citations'
  status?: number;            // type === 'error'
  message?: string;           // type === 'error'
}

export interface TranscriptSegment {
  text: string;
  start: number; // seconds (normalized)
}
