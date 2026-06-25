import { Router } from "express";
import bcrypt from "bcryptjs";
import { query } from "../db.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(authRequired, requireRole("admin"));

// List all users
router.get("/", async (req, res) => {
  const result = await query(
    "SELECT id, full_name, email, role, created_at FROM users ORDER BY created_at DESC"
  );
  res.json(result.rows);
});

// Create a user with any role (admin only)
router.post("/", async (req, res) => {
  const { full_name, email, password, role } = req.body;
  if (!full_name || !email || !password || !role) {
    return res.status(400).json({ error: "Barcha maydonlar to'ldirilishi shart" });
  }
  if (!["admin", "teacher", "student"].includes(role)) {
    return res.status(400).json({ error: "Noto'g'ri rol" });
  }
  try {
    const exists = await query("SELECT id FROM users WHERE email = $1", [email]);
    if (exists.rows.length) {
      return res.status(409).json({ error: "Bu email band" });
    }
    const hash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1,$2,$3,$4)
       RETURNING id, full_name, email, role, created_at`,
      [full_name, email, hash, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server xatosi" });
  }
});

// Update role
router.patch("/:id", async (req, res) => {
  const { role } = req.body;
  if (!["admin", "teacher", "student"].includes(role)) {
    return res.status(400).json({ error: "Noto'g'ri rol" });
  }
  const result = await query(
    "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, full_name, email, role",
    [role, req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Topilmadi" });
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: "O'zingizni o'chira olmaysiz" });
  }
  await query("DELETE FROM users WHERE id = $1", [req.params.id]);
  res.json({ ok: true });
});

// Simple platform stats for admin dashboard
router.get("/stats/overview", async (req, res) => {
  const [users, exams, attempts] = await Promise.all([
    query("SELECT role, COUNT(*)::int AS c FROM users GROUP BY role"),
    query("SELECT COUNT(*)::int AS c FROM exams"),
    query("SELECT COUNT(*)::int AS c FROM attempts WHERE submitted_at IS NOT NULL"),
  ]);
  const byRole = { admin: 0, teacher: 0, student: 0 };
  users.rows.forEach((r) => (byRole[r.role] = r.c));
  res.json({
    users: byRole,
    totalUsers: byRole.admin + byRole.teacher + byRole.student,
    exams: exams.rows[0].c,
    completedAttempts: attempts.rows[0].c,
  });
});

export default router;
