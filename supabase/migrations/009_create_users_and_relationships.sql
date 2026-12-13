-- Migration 009: Create users table with trainer/learner relationships

-- ── 1. Enum type ──────────────────────────────────────────────────────────
CREATE TYPE user_type AS ENUM ('TRAINER', 'LEARNER');

-- ── 2. Users table ────────────────────────────────────────────────────────
CREATE TABLE users (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  name       text NOT NULL,
  email      text NOT NULL,
  phone      text,
  type       user_type NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT users_email_unique UNIQUE (email),
  CONSTRAINT users_phone_unique UNIQUE (phone)
);

-- ── 3. Trainer → Courses (one-to-many) ───────────────────────────────────
-- A trainer (user of type TRAINER) owns many courses.
-- trainer_id is nullable so existing courses are not broken.
ALTER TABLE courses
  ADD COLUMN trainer_id uuid REFERENCES users(id) ON DELETE SET NULL;

-- Ensure only TRAINER-type users can be referenced as a trainer on a course.
-- This is enforced via a check function so we don't need a trigger.
CREATE OR REPLACE FUNCTION check_trainer_type()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.trainer_id IS NOT NULL THEN
    IF (SELECT type FROM users WHERE id = NEW.trainer_id) <> 'TRAINER' THEN
      RAISE EXCEPTION 'trainer_id must reference a user with type TRAINER';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER courses_trainer_type_check
  BEFORE INSERT OR UPDATE OF trainer_id ON courses
  FOR EACH ROW EXECUTE FUNCTION check_trainer_type();

-- ── 4. Learner ↔ Courses (many-to-many) ──────────────────────────────────
-- A learner can enrol in many courses; a course can have many learners.
CREATE TABLE learner_enrollments (
  learner_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id   uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),

  PRIMARY KEY (learner_id, course_id)
);

-- Ensure only LEARNER-type users can appear in learner_enrollments.
CREATE OR REPLACE FUNCTION check_learner_type()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT type FROM users WHERE id = NEW.learner_id) <> 'LEARNER' THEN
    RAISE EXCEPTION 'learner_id must reference a user with type LEARNER';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enrollments_learner_type_check
  BEFORE INSERT OR UPDATE OF learner_id ON learner_enrollments
  FOR EACH ROW EXECUTE FUNCTION check_learner_type();

-- ── 5. Indexes ────────────────────────────────────────────────────────────
CREATE INDEX idx_courses_trainer_id        ON courses (trainer_id);
CREATE INDEX idx_enrollments_learner_id    ON learner_enrollments (learner_id);
CREATE INDEX idx_enrollments_course_id     ON learner_enrollments (course_id);
