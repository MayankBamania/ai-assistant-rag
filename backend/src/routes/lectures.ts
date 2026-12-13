import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import {
  createLecture,
  listLectures,
  getLectureStatus,
  createMp4Lecture,
  videoUpload,
} from '../controllers/lectureController';

// mergeParams: true is required so that :courseId from the parent router
// (courses.ts or app.ts) is available in req.params inside the controllers.
const router = Router({ mergeParams: true });

// Mounted at /api/courses/:courseId/lectures in app.ts

// YouTube lecture (JSON body)
router.post('/', createLecture);

// MP4 upload lecture (multipart/form-data)
// The inline middleware catches multer-specific errors before they bubble up
// to Express's default error handler, returning clean JSON 400/413 responses.
router.post(
  '/upload',
  (req: Request, res: Response, next: NextFunction) => {
    videoUpload.single('video')(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({ error: 'Video file too large. Maximum allowed size is 50 MB.' });
          return;
        }
        res.status(400).json({ error: `Upload error: ${err.message}` });
        return;
      }
      if (err instanceof Error) {
        res.status(400).json({ error: err.message });
        return;
      }
      next();
    });
  },
  createMp4Lecture
);

router.get('/', listLectures);
router.get('/:lectureId/status', getLectureStatus);

export default router;
