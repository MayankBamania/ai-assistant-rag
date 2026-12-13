import { Request, Response } from 'express';
import multer from 'multer';
import * as lectureRepository from '../repositories/lectureRepository';
import { ingestLecture, ingestMp4Lecture } from '../services/ingestionService';
import { uploadVideo } from '../services/storageService';

// ── Multer configuration ──────────────────────────────────────────────────────
// Memory storage: file bytes land in req.file.buffer — no temp files on disk.
// 50 MB limit matches Supabase Storage free-plan per-file cap.
const ALLOWED_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/mpeg',
  'video/ogg',
  'video/quicktime',
]);

export const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed: mp4, webm, mpeg, ogg, mov`));
    }
  },
});

/**
 * POST /api/courses/:courseId/lectures
 *
 * Validates title (1–100 chars) and youtubeUrl (non-empty string), creates a
 * lecture record with `ingestion_status = 'pending'`, then asynchronously kicks
 * off the ingestion pipeline. Returns the lecture record with status 201.
 *
 * Satisfies Requirements 11.7.
 */
export async function createLecture(req: Request, res: Response): Promise<void> {
  const courseId = req.params.courseId;
  const { title, youtubeUrl } = req.body as Record<string, unknown>;

  if (!title || typeof title !== 'string' || title.trim().length === 0 || title.trim().length > 100) {
    res.status(400).json({ error: 'title must be a non-empty string between 1 and 100 characters' });
    return;
  }

  if (!youtubeUrl || typeof youtubeUrl !== 'string' || youtubeUrl.trim().length === 0) {
    res.status(400).json({ error: 'youtubeUrl must be a non-empty string' });
    return;
  }

  try {
    const lecture = await lectureRepository.insertLecture({
      course_id: courseId,
      title: title.trim(),
      video_type: 'youtube',
      video_url: youtubeUrl.trim(),
    });

    // Fire-and-forget: ingestLecture manages its own status transitions,
    // setting ingestion_status to 'processing', then 'ready' or 'failed'.
    ingestLecture(courseId, lecture.id, youtubeUrl.trim()).catch((err: unknown) => {
      console.error('[lectureController] Background ingestion error:', err);
    });

    res.status(201).json(lecture);
  } catch (err: unknown) {
    console.error('[lectureController] createLecture error:', err);
    res.status(500).json({ error: 'Failed to create lecture' });
  }
}

/**
 * GET /api/courses/:courseId/lectures
 *
 * Returns all lectures for the given course as `{ lectures: Lecture[] }`.
 *
 * Satisfies Requirement 11.5.
 */
export async function listLectures(req: Request, res: Response): Promise<void> {
  const courseId = req.params.courseId;

  try {
    const lectures = await lectureRepository.getLecturesByCourse(courseId);
    res.status(200).json({ lectures });
  } catch (err: unknown) {
    console.error('[lectureController] listLectures error:', err);
    res.status(500).json({ error: 'Failed to retrieve lectures' });
  }
}

/**
 * GET /api/courses/:courseId/lectures/:lectureId/status
 *
 * Returns the current ingestion status of the lecture as
 * `{ lectureId, ingestionStatus }`.
 *
 * Satisfies Requirement 11.8.
 */
export async function getLectureStatus(req: Request, res: Response): Promise<void> {
  const lectureId = req.params.lectureId;

  try {
    const ingestionStatus = await lectureRepository.getLectureStatus(lectureId);
    res.status(200).json({ lectureId, ingestionStatus });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('not found')) {
      res.status(404).json({ error: message });
    } else {
      console.error('[lectureController] getLectureStatus error:', err);
      res.status(500).json({ error: 'Failed to retrieve lecture status' });
    }
  }
}

/**
 * POST /api/courses/:courseId/lectures/upload
 *
 * Accepts a multipart/form-data request with:
 *   - video  (file)   — the MP4/webm video file
 *   - title  (string) — lecture title (1–100 chars)
 *
 * Flow:
 *   1. Validate inputs
 *   2. Upload video buffer to Supabase Storage → get public URL
 *   3. Insert lecture record (video_type = 'upload')
 *   4. Fire-and-forget: ingestMp4Lecture handles transcription → chunking → embedding
 *   5. Return 201 with the new lecture record
 *
 * Multer errors (file too large, wrong type) are handled before this function
 * runs — see the route definition in routes/lectures.ts.
 */
export async function createMp4Lecture(req: Request, res: Response): Promise<void> {
  const courseId = req.params.courseId;
  const { title } = req.body as Record<string, unknown>;
  const file = req.file;

  if (!title || typeof title !== 'string' || title.trim().length === 0 || title.trim().length > 100) {
    res.status(400).json({ error: 'title must be a non-empty string between 1 and 100 characters' });
    return;
  }

  if (!file) {
    res.status(400).json({ error: 'video file is required' });
    return;
  }

  try {
    // Upload to Supabase Storage first to get the public URL
    const videoUrl = await uploadVideo(file.buffer, courseId, file.mimetype);

    // Insert lecture record with the storage URL
    const lecture = await lectureRepository.insertLecture({
      course_id: courseId,
      title: title.trim(),
      video_type: 'upload',
      video_url: videoUrl,
    });

    // Fire-and-forget: transcription → chunking → embedding → DB
    ingestMp4Lecture(courseId, lecture.id, videoUrl).catch((err: unknown) => {
      console.error('[lectureController] MP4 background ingestion error:', err);
    });

    res.status(201).json(lecture);
  } catch (err: unknown) {
    console.error('[lectureController] createMp4Lecture error:', err);
    res.status(500).json({ error: 'Failed to upload and create lecture' });
  }
}
