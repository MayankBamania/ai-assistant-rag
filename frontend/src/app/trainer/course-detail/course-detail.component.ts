import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { ApiService, Lecture } from '../api.service';
import { LectureRowComponent } from '../lecture-row/lecture-row.component';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LectureRowComponent],
  template: `
    <div class="course-detail">
      <a [routerLink]="['/trainer']" class="back-link">← Back to Courses</a>

      <div class="page-header">
        <h1>Lectures</h1>
      </div>

      <!-- Lecture list -->
      <p class="section-label">Lectures</p>
      @if (lectures.length > 0) {
        <div class="lecture-list">
          @for (lecture of lectures; track lecture.id) {
            <app-lecture-row
              [lecture]="lecture"
              [courseId]="courseId"
              (retry)="onRetry($event)"
            ></app-lecture-row>
          }
        </div>
      } @else {
        <div class="empty-state">No lectures yet. Add one below.</div>
      }

      <!-- Add Lecture form -->
      <div class="add-lecture">
        <h2>Add Lecture</h2>

        <!-- Source type toggle -->
        <div class="source-toggle" role="group" aria-label="Lecture source">
          <button
            type="button"
            class="toggle-btn"
            [class.active]="sourceType === 'youtube'"
            (click)="setSourceType('youtube')"
          >
            YouTube URL
          </button>
          <button
            type="button"
            class="toggle-btn"
            [class.active]="sourceType === 'upload'"
            (click)="setSourceType('upload')"
          >
            Upload MP4
          </button>
        </div>

        <!-- Title field (shared) -->
        <div class="form-group">
          <label for="lectureTitle">Lecture title</label>
          <input
            id="lectureTitle"
            type="text"
            [formControl]="titleControl"
            placeholder="e.g. Variables and Data Types"
            aria-describedby="titleError"
          />
          @if (titleControl.invalid && titleControl.dirty) {
            <span id="titleError" class="error-message" role="alert">
              Title must be between 1 and 100 characters.
            </span>
          }
        </div>

        <!-- YouTube URL field -->
        @if (sourceType === 'youtube') {
          <div class="form-group">
            <label for="lectureUrl">YouTube URL</label>
            <input
              id="lectureUrl"
              type="url"
              [formControl]="urlControl"
              placeholder="https://www.youtube.com/watch?v=..."
              aria-describedby="urlError"
            />
            @if (urlControl.invalid && urlControl.dirty) {
              <span id="urlError" class="error-message" role="alert">
                A valid YouTube URL is required.
              </span>
            }
          </div>
        }

        <!-- MP4 file upload field -->
        @if (sourceType === 'upload') {
          <div class="form-group">
            <label for="videoFile">Video file</label>
            <div
              class="file-drop-area"
              [class.has-file]="selectedFile"
              [class.drag-over]="isDragOver"
              (click)="fileInput.click()"
              (keydown.enter)="fileInput.click()"
              (keydown.space)="fileInput.click()"
              (dragover)="onDragOver($event)"
              (dragleave)="onDragLeave($event)"
              (drop)="onDrop($event)"
              role="button"
              tabindex="0"
              [attr.aria-label]="selectedFile ? selectedFile.name : 'Click or drag to upload video'"
            >
              @if (selectedFile) {
                <span class="file-name">📹 {{ selectedFile.name }}</span>
                <span class="file-size">{{ formatFileSize(selectedFile.size) }}</span>
              } @else {
                <span class="drop-hint">Click to browse or drag &amp; drop</span>
                <span class="file-hint">MP4, WebM, MOV — max 50 MB</span>
              }
            </div>
            <input
              #fileInput
              id="videoFile"
              type="file"
              accept="video/mp4,video/webm,video/mpeg,video/ogg,video/quicktime"
              class="visually-hidden"
              (change)="onFileSelected($event)"
              aria-label="Select video file"
            />
            @if (fileError) {
              <span class="error-message" role="alert">{{ fileError }}</span>
            }
          </div>

          <!-- Upload progress bar -->
          @if (uploadProgress > 0 && uploadProgress < 100) {
            <div
              class="progress-bar-wrap"
              role="progressbar"
              [attr.aria-valuenow]="uploadProgress"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div class="progress-bar" [style.width.%]="uploadProgress"></div>
              <span class="progress-label">Uploading… {{ uploadProgress }}%</span>
            </div>
          }
        }

        <button
          class="btn-primary"
          type="button"
          (click)="onSubmit()"
          [disabled]="isSubmitDisabled()"
        >
          {{ submitting ? (sourceType === 'upload' ? 'Uploading…' : 'Adding…') : 'Add Lecture' }}
        </button>

        @if (errorMessage) {
          <p class="error-banner" role="alert">{{ errorMessage }}</p>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; background: var(--color-bg); }

    .course-detail {
      max-width: 720px;
      margin: 0 auto;
      padding: 3rem 1.5rem;
    }

    /* ── Back link ── */
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      font-size: 0.825rem;
      color: var(--color-text-muted);
      margin-bottom: 2rem;
      transition: color var(--transition);
      text-decoration: none;
    }
    .back-link:hover { color: var(--color-text); }

    /* ── Page header ── */
    .page-header { margin-bottom: 2.5rem; }
    .page-header h1 {
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--color-text);
      letter-spacing: -0.02em;
    }

    /* ── Lecture list ── */
    .section-label {
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--color-text-faint);
      margin-bottom: 0.75rem;
    }

    .lecture-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 3rem;
    }

    .empty-state {
      padding: 1.5rem 1rem;
      background: var(--color-surface);
      border: 1px dashed var(--color-border);
      border-radius: var(--radius-md);
      text-align: center;
      color: var(--color-text-faint);
      font-size: 0.875rem;
      margin-bottom: 3rem;
    }

    /* ── Add lecture card ── */
    .add-lecture {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: 1.5rem;
    }

    .add-lecture h2 {
      font-size: 1rem;
      font-weight: 600;
      color: var(--color-text);
      margin-bottom: 1.25rem;
    }

    /* ── Source toggle ── */
    .source-toggle {
      display: inline-flex;
      background: var(--color-surface-2);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      padding: 0.2rem;
      margin-bottom: 1.25rem;
      gap: 0.2rem;
    }

    .toggle-btn {
      padding: 0.4rem 1rem;
      border: none;
      border-radius: calc(var(--radius-sm) - 2px);
      background: transparent;
      color: var(--color-text-muted);
      font-size: 0.825rem;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background var(--transition), color var(--transition);
    }

    .toggle-btn.active {
      background: var(--color-accent);
      color: #fff;
    }

    .toggle-btn:not(.active):hover { color: var(--color-text); }

    /* ── Form fields ── */
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
      margin-bottom: 1rem;
    }

    label {
      font-size: 0.8rem;
      font-weight: 500;
      color: var(--color-text-muted);
    }

    input[type="text"],
    input[type="url"] {
      padding: 0.625rem 0.875rem;
      background: var(--color-surface-2);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      color: var(--color-text);
      font-size: 0.9rem;
      font-family: inherit;
      outline: none;
      transition: border-color var(--transition), box-shadow var(--transition);
    }

    input[type="text"]::placeholder,
    input[type="url"]::placeholder { color: var(--color-text-faint); }

    input[type="text"]:focus,
    input[type="url"]:focus {
      border-color: var(--color-accent);
      box-shadow: 0 0 0 3px var(--color-accent-dim);
    }

    /* ── File drop area ── */
    .file-drop-area {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.25rem;
      padding: 1.5rem 1rem;
      background: var(--color-surface-2);
      border: 1.5px dashed var(--color-border);
      border-radius: var(--radius-sm);
      cursor: pointer;
      transition: border-color var(--transition), background var(--transition);
      text-align: center;
      min-height: 90px;
    }

    .file-drop-area:hover,
    .file-drop-area:focus {
      border-color: var(--color-accent);
      outline: none;
    }

    .file-drop-area.drag-over {
      border-color: var(--color-accent);
      background: var(--color-accent-dim);
    }

    .file-drop-area.has-file {
      border-style: solid;
      border-color: var(--color-accent);
    }

    .drop-hint {
      font-size: 0.875rem;
      color: var(--color-text-muted);
    }

    .file-hint {
      font-size: 0.75rem;
      color: var(--color-text-faint);
    }

    .file-name {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-text);
      word-break: break-all;
    }

    .file-size {
      font-size: 0.75rem;
      color: var(--color-text-faint);
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    /* ── Progress bar ── */
    .progress-bar-wrap {
      position: relative;
      height: 6px;
      background: var(--color-surface-2);
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 0.75rem;
    }

    .progress-bar {
      height: 100%;
      background: var(--color-accent);
      border-radius: 3px;
      transition: width 0.2s ease;
    }

    .progress-label {
      display: block;
      font-size: 0.75rem;
      color: var(--color-text-faint);
      margin-top: 0.25rem;
    }

    /* ── Shared ── */
    .error-message { font-size: 0.78rem; color: var(--color-error); }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      padding: 0.625rem 1.25rem;
      background: var(--color-accent);
      color: #fff;
      border: none;
      border-radius: var(--radius-sm);
      font-size: 0.875rem;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      transition: background var(--transition), opacity var(--transition);
    }

    .btn-primary:hover:not(:disabled) { background: var(--color-accent-hover); }
    .btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }

    .error-banner {
      margin-top: 0.75rem;
      font-size: 0.85rem;
      color: var(--color-error);
    }
  `],
})
export class CourseDetailComponent implements OnInit, OnDestroy {
  courseId = '';
  lectures: Lecture[] = [];

  /** Which source type is selected in the toggle */
  sourceType: 'youtube' | 'upload' = 'youtube';

  titleControl = new FormControl('', [
    Validators.required,
    Validators.minLength(1),
    Validators.maxLength(100),
  ]);
  urlControl = new FormControl('', [Validators.required, Validators.minLength(1)]);

  /** Selected video file (upload mode) */
  selectedFile: File | null = null;
  fileError = '';
  isDragOver = false;

  submitting = false;
  uploadProgress = 0;
  errorMessage = '';

  private readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

  private pollingIntervals = new Map<string, ReturnType<typeof setInterval>>();

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.courseId = this.route.snapshot.paramMap.get('courseId') ?? '';
    this.api.getLectures(this.courseId).subscribe({
      next: (res) => {
        this.lectures = res.lectures;
        this.lectures
          .filter((l) => l.ingestion_status === 'processing')
          .forEach((l) => this.startPolling(l));
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Failed to load lectures.';
        this.cdr.detectChanges();
      },
    });
  }

  ngOnDestroy(): void {
    this.pollingIntervals.forEach((handle) => clearInterval(handle));
    this.pollingIntervals.clear();
  }

  setSourceType(type: 'youtube' | 'upload'): void {
    this.sourceType = type;
    this.errorMessage = '';
    this.fileError = '';
    this.selectedFile = null;
    this.uploadProgress = 0;
    this.urlControl.reset();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.applyFile(input.files?.[0] ?? null);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    this.applyFile(event.dataTransfer?.files?.[0] ?? null);
  }

  private applyFile(file: File | null): void {
    this.fileError = '';
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      this.fileError = 'Only video files are supported (MP4, WebM, MOV).';
      this.selectedFile = null;
      return;
    }
    if (file.size > this.MAX_FILE_SIZE) {
      this.fileError = `File is too large (${this.formatFileSize(file.size)}). Maximum is 50 MB.`;
      this.selectedFile = null;
      return;
    }

    this.selectedFile = file;
    this.cdr.detectChanges();
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  isSubmitDisabled(): boolean {
    if (this.submitting) return true;
    if (this.titleControl.invalid) return true;
    if (this.sourceType === 'youtube') return this.urlControl.invalid ?? false;
    return !this.selectedFile;
  }

  onSubmit(): void {
    if (this.isSubmitDisabled()) return;

    const title = this.titleControl.value!.trim();
    this.submitting = true;
    this.errorMessage = '';

    if (this.sourceType === 'youtube') {
      this.submitYoutube(title);
    } else {
      this.submitMp4(title);
    }
  }

  private submitYoutube(title: string): void {
    const url = this.urlControl.value!.trim();
    this.api.createLecture(this.courseId, title, url).subscribe({
      next: (lecture) => {
        const newLecture: Lecture = { ...lecture, ingestion_status: 'processing' };
        this.lectures = [...this.lectures, newLecture];
        this.titleControl.reset();
        this.urlControl.reset();
        this.submitting = false;
        this.startPolling(newLecture);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.submitting = false;
        this.errorMessage = err?.error?.error ?? err?.message ?? 'Failed to add lecture.';
        this.cdr.detectChanges();
      },
    });
  }

  private submitMp4(title: string): void {
    if (!this.selectedFile) return;

    this.uploadProgress = 10;
    const progressInterval = setInterval(() => {
      if (this.uploadProgress < 85) {
        this.uploadProgress += 5;
        this.cdr.detectChanges();
      }
    }, 400);

    this.api.uploadMp4Lecture(this.courseId, title, this.selectedFile).subscribe({
      next: (lecture) => {
        clearInterval(progressInterval);
        this.uploadProgress = 100;
        const newLecture: Lecture = { ...lecture, ingestion_status: 'processing' };
        this.lectures = [...this.lectures, newLecture];
        this.titleControl.reset();
        this.selectedFile = null;
        this.uploadProgress = 0;
        this.submitting = false;
        this.startPolling(newLecture);
        this.cdr.detectChanges();
      },
      error: (err) => {
        clearInterval(progressInterval);
        this.uploadProgress = 0;
        this.submitting = false;
        this.errorMessage = err?.error?.error ?? err?.message ?? 'Failed to upload video.';
        this.cdr.detectChanges();
      },
    });
  }

  onRetry(lecture: Lecture): void {
    this.errorMessage = '';
    this.api.triggerIngest(this.courseId, lecture.id, lecture.video_url).subscribe({
      next: () => {
        this.updateLectureStatus(lecture.id, 'processing');
        const updated = this.lectures.find((l) => l.id === lecture.id);
        if (updated) {
          this.stopPolling(lecture.id);
          this.startPolling(updated);
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message ?? err?.message ?? 'Failed to retry ingestion.';
        this.cdr.detectChanges();
      },
    });
  }

  // ── Polling helpers ──────────────────────────────────────────────────────

  private startPolling(lecture: Lecture): void {
    if (this.pollingIntervals.has(lecture.id)) return;

    const handle = setInterval(() => {
      this.api.getLectureStatus(this.courseId, lecture.id).subscribe({
        next: (res) => {
          const status = res.ingestionStatus as Lecture['ingestion_status'];
          this.updateLectureStatus(lecture.id, status);
          if (status === 'ready' || status === 'failed') {
            this.stopPolling(lecture.id);
          }
        },
      });
    }, 5000);

    this.pollingIntervals.set(lecture.id, handle);
  }

  private stopPolling(lectureId: string): void {
    const handle = this.pollingIntervals.get(lectureId);
    if (handle !== undefined) {
      clearInterval(handle);
      this.pollingIntervals.delete(lectureId);
    }
  }

  private updateLectureStatus(
    lectureId: string,
    status: Lecture['ingestion_status'],
  ): void {
    this.lectures = this.lectures.map((l) =>
      l.id === lectureId ? { ...l, ingestion_status: status } : l,
    );
    this.cdr.detectChanges();
  }
}
