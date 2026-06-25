import bcrypt from "bcryptjs";
import { pool, query } from "./db.js";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  full_name     VARCHAR(150) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'student'
                CHECK (role IN ('admin', 'teacher', 'student')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS exams (
  id               SERIAL PRIMARY KEY,
  title            VARCHAR(200) NOT NULL,
  description      TEXT,
  teacher_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  is_published     BOOLEAN NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS questions (
  id        SERIAL PRIMARY KEY,
  exam_id   INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  text      TEXT NOT NULL,
  points    INTEGER NOT NULL DEFAULT 1,
  position  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS options (
  id          SERIAL PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  is_correct  BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS attempts (
  id           SERIAL PRIMARY KEY,
  exam_id      INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  score        INTEGER,
  max_score    INTEGER
);

CREATE TABLE IF NOT EXISTS answers (
  id                 SERIAL PRIMARY KEY,
  attempt_id         INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id        INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option_id INTEGER REFERENCES options(id) ON DELETE SET NULL
);
`;

async function waitForDb(retries = 20) {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (err) {
      console.log(`DB not ready yet (${i + 1}/${retries})... ${err.code || err.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error("Database connection failed after retries");
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || "admin@exam.uz";
  const password = process.env.ADMIN_PASSWORD || "admin123";

  const existing = await query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rows.length === 0) {
    const hash = await bcrypt.hash(password, 10);
    await query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')",
      ["Administrator", email, hash]
    );
    console.log(`Seeded admin account: ${email} / ${password}`);
  }
}

async function seedDemoData() {
  const teacherEmail = "teacher@exam.uz";
  const studentEmail = "student@exam.uz";
  const demoPass = await bcrypt.hash("demo123", 10);

  let teacher = await query("SELECT id FROM users WHERE email = $1", [teacherEmail]);
  if (teacher.rows.length === 0) {
    teacher = await query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES ($1,$2,$3,'teacher') RETURNING id",
      ["Demo O'qituvchi", teacherEmail, demoPass]
    );
  }
  const teacherId = teacher.rows[0].id;

  const student = await query("SELECT id FROM users WHERE email = $1", [studentEmail]);
  if (student.rows.length === 0) {
    await query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES ($1,$2,$3,'student')",
      ["Demo Talaba", studentEmail, demoPass]
    );
  }

  const examCount = await query("SELECT COUNT(*)::int AS c FROM exams");
  if (examCount.rows[0].c > 0) return;

  const exam = await query(
    `INSERT INTO exams (title, description, teacher_id, duration_minutes, is_published)
     VALUES ($1,$2,$3,$4,true) RETURNING id`,
    [
      "Umumiy bilim sinovi",
      "Boshlang'ich daraja uchun namunaviy test.",
      teacherId,
      20,
    ]
  );
  const examId = exam.rows[0].id;

  const questions = [
    {
      text: "O'zbekiston poytaxti qaysi shahar?",
      options: [
        ["Toshkent", true],
        ["Samarqand", false],
        ["Buxoro", false],
        ["Andijon", false],
      ],
    },
    {
      text: "2 + 2 * 2 nechaga teng?",
      options: [
        ["8", false],
        ["6", true],
        ["4", false],
        ["10", false],
      ],
    },
    {
      text: "HTTP qisqartmasi nimani anglatadi?",
      options: [
        ["HyperText Transfer Protocol", true],
        ["High Transfer Text Protocol", false],
        ["Hyperlink Text Transmission Path", false],
        ["Home Tool Transfer Protocol", false],
      ],
    },
  ];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const qRow = await query(
      "INSERT INTO questions (exam_id, text, points, position) VALUES ($1,$2,1,$3) RETURNING id",
      [examId, q.text, i]
    );
    for (const [text, correct] of q.options) {
      await query(
        "INSERT INTO options (question_id, text, is_correct) VALUES ($1,$2,$3)",
        [qRow.rows[0].id, text, correct]
      );
    }
  }
  console.log("Seeded demo teacher, student and a sample exam.");
}

export async function initDb() {
  await waitForDb();
  await query(SCHEMA);
  await seedAdmin();
  await seedDemoData();
  console.log("Database initialized.");
}
