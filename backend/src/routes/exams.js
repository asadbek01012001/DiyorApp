import { Router } from "express";
import { pool, query } from "../db.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(authRequired);

// Helper: ensure the exam belongs to the requesting teacher (admin bypasses)
async function loadOwnedExam(req, res, next) {
  const result = await query("SELECT * FROM exams WHERE id = $1", [req.params.id]);
  const exam = result.rows[0];
  if (!exam) return res.status(404).json({ error: "Imtihon topilmadi" });
  if (req.user.role !== "admin" && exam.teacher_id !== req.user.id) {
    return res.status(403).json({ error: "Ruxsat yo'q" });
  }
  req.exam = exam;
  next();
}

// LIST exams — role-aware
router.get("/", async (req, res) => {
  let result;
  if (req.user.role === "admin") {
    result = await query(
      `SELECT e.*, u.full_name AS teacher_name,
              (SELECT COUNT(*)::int FROM questions q WHERE q.exam_id = e.id) AS question_count
       FROM exams e JOIN users u ON u.id = e.teacher_id
       ORDER BY e.created_at DESC`
    );
  } else if (req.user.role === "teacher") {
    result = await query(
      `SELECT e.*, u.full_name AS teacher_name,
              (SELECT COUNT(*)::int FROM questions q WHERE q.exam_id = e.id) AS question_count
       FROM exams e JOIN users u ON u.id = e.teacher_id
       WHERE e.teacher_id = $1
       ORDER BY e.created_at DESC`,
      [req.user.id]
    );
  } else {
    // student: only published exams + whether they already attempted
    result = await query(
      `SELECT e.id, e.title, e.description, e.duration_minutes, e.created_at,
              u.full_name AS teacher_name,
              (SELECT COUNT(*)::int FROM questions q WHERE q.exam_id = e.id) AS question_count,
              (SELECT a.id FROM attempts a
                 WHERE a.exam_id = e.id AND a.student_id = $1 AND a.submitted_at IS NOT NULL
                 LIMIT 1) AS attempt_id
       FROM exams e JOIN users u ON u.id = e.teacher_id
       WHERE e.is_published = true
       ORDER BY e.created_at DESC`,
      [req.user.id]
    );
  }
  res.json(result.rows);
});

// CREATE exam (teacher/admin)
router.post("/", requireRole("teacher", "admin"), async (req, res) => {
  const { title, description, duration_minutes } = req.body;
  if (!title) return res.status(400).json({ error: "Sarlavha talab qilinadi" });
  const result = await query(
    `INSERT INTO exams (title, description, teacher_id, duration_minutes)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [title, description || "", req.user.id, duration_minutes || 30]
  );
  res.status(201).json(result.rows[0]);
});

// GET single exam with questions & options (owner/admin — includes correct flags)
router.get("/:id", requireRole("teacher", "admin"), loadOwnedExam, async (req, res) => {
  const questions = await query(
    "SELECT * FROM questions WHERE exam_id = $1 ORDER BY position, id",
    [req.exam.id]
  );
  const options = await query(
    `SELECT o.* FROM options o
     JOIN questions q ON q.id = o.question_id
     WHERE q.exam_id = $1 ORDER BY o.id`,
    [req.exam.id]
  );
  const withOptions = questions.rows.map((q) => ({
    ...q,
    options: options.rows.filter((o) => o.question_id === q.id),
  }));
  res.json({ ...req.exam, questions: withOptions });
});

router.patch("/:id", requireRole("teacher", "admin"), loadOwnedExam, async (req, res) => {
  const { title, description, duration_minutes, is_published } = req.body;
  const result = await query(
    `UPDATE exams SET
       title = COALESCE($1, title),
       description = COALESCE($2, description),
       duration_minutes = COALESCE($3, duration_minutes),
       is_published = COALESCE($4, is_published)
     WHERE id = $5 RETURNING *`,
    [title ?? null, description ?? null, duration_minutes ?? null, is_published ?? null, req.exam.id]
  );
  res.json(result.rows[0]);
});

router.delete("/:id", requireRole("teacher", "admin"), loadOwnedExam, async (req, res) => {
  await query("DELETE FROM exams WHERE id = $1", [req.exam.id]);
  res.json({ ok: true });
});

// ADD question with options
router.post("/:id/questions", requireRole("teacher", "admin"), loadOwnedExam, async (req, res) => {
  const { text, points, options } = req.body;
  if (!text || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: "Savol matni va kamida 2 ta variant kerak" });
  }
  if (!options.some((o) => o.is_correct)) {
    return res.status(400).json({ error: "Kamida bitta to'g'ri variant belgilanishi kerak" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const posRow = await client.query(
      "SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM questions WHERE exam_id = $1",
      [req.exam.id]
    );
    const q = await client.query(
      "INSERT INTO questions (exam_id, text, points, position) VALUES ($1,$2,$3,$4) RETURNING *",
      [req.exam.id, text, points || 1, posRow.rows[0].pos]
    );
    for (const opt of options) {
      await client.query(
        "INSERT INTO options (question_id, text, is_correct) VALUES ($1,$2,$3)",
        [q.rows[0].id, opt.text, !!opt.is_correct]
      );
    }
    await client.query("COMMIT");
    res.status(201).json(q.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Server xatosi" });
  } finally {
    client.release();
  }
});

router.delete("/:id/questions/:qid", requireRole("teacher", "admin"), loadOwnedExam, async (req, res) => {
  await query("DELETE FROM questions WHERE id = $1 AND exam_id = $2", [
    req.params.qid,
    req.exam.id,
  ]);
  res.json({ ok: true });
});

// RESULTS for an exam (teacher/admin)
router.get("/:id/results", requireRole("teacher", "admin"), loadOwnedExam, async (req, res) => {
  const result = await query(
    `SELECT a.id, a.score, a.max_score, a.submitted_at,
            u.full_name AS student_name, u.email AS student_email
     FROM attempts a JOIN users u ON u.id = a.student_id
     WHERE a.exam_id = $1 AND a.submitted_at IS NOT NULL
     ORDER BY a.submitted_at DESC`,
    [req.exam.id]
  );
  res.json(result.rows);
});

export default router;
