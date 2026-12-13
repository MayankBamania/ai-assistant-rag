import { TranscriptSegment } from '../types';

/**
 * Shape of a segment returned by Groq Whisper's verbose_json response.
 */
interface GroqSegment {
  id: number;
  seek: number;
  start: number;   // seconds (float)
  end: number;     // seconds (float)
  text: string;
  temperature: number;
  avg_logprob: number;
  compression_ratio: number;
  no_speech_prob: number;
}

interface GroqTranscriptionResponse {
  task: string;
  language: string;
  duration: number;
  text: string;
  segments: GroqSegment[];
}

/**
 * Error thrown when the Groq Whisper API call fails.
 */
export class TranscriptionError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'TranscriptionError';
    this.statusCode = statusCode;
  }
}

/**
 * Error thrown when Groq returns an empty transcript (no speech detected).
 */
export class NoSpeechError extends Error {
  readonly statusCode = 422;
  constructor(videoUrl: string) {
    super(`No speech detected in video: "${videoUrl}"`);
    this.name = 'NoSpeechError';
  }
}

/**
 * Transcribes a video via Groq Whisper using the `url` parameter — Groq
 * fetches the file directly from the given URL, so no download to the backend
 * is required. Returns normalized TranscriptSegment[] (seconds, trimmed text).
 *
 * Uses whisper-large-v3-turbo: fastest multilingual Whisper model on Groq.
 * verbose_json + segment granularity gives per-segment start/end timestamps.
 *
 * Throws:
 *   TranscriptionError — if the API call fails (non-2xx status)
 *   NoSpeechError      — if Groq returns zero usable segments
 */
export async function transcribeFromUrl(videoUrl: string): Promise<TranscriptSegment[]> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new TranscriptionError('GROQ_API_KEY environment variable is not set', 500);
  }

  const formData = new FormData();
  formData.append('url', videoUrl);
  formData.append('model', 'whisper-large-v3-turbo');
  formData.append('response_format', 'verbose_json');
  formData.append('timestamp_granularities[]', 'segment');
  formData.append('language', 'en');
  formData.append('temperature', '0');

  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new TranscriptionError(
      `Groq Whisper API returned ${response.status}: ${errorBody}`,
      response.status >= 400 && response.status < 500 ? 422 : 500
    );
  }

  const result = (await response.json()) as GroqTranscriptionResponse;

  // Filter out empty/noise segments, then normalize to TranscriptSegment
  const segments: TranscriptSegment[] = (result.segments ?? [])
    .filter((seg) => seg.text.trim().length > 0 && seg.no_speech_prob < 0.8)
    .map((seg) => ({
      text: seg.text.trim(),
      start: Math.floor(seg.start), // seconds already — just ensure whole number
    }));

  if (segments.length === 0) {
    throw new NoSpeechError(videoUrl);
  }

  return segments;
}
