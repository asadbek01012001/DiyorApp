import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Layout from "./components/Layout.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import TeacherDashboard from "./pages/TeacherDashboard.jsx";
import ExamEditor from "./pages/ExamEditor.jsx";
import ExamResults from "./pages/ExamResults.jsx";
import StudentDashboard from "./pages/StudentDashboard.jsx";
import TakeExam from "./pages/TakeExam.jsx";

function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-screen">Yuklanmoqda…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-screen">Yuklanmoqda…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  if (user.role === "teacher") return <Navigate to="/teacher" replace />;
  return <Navigate to="/student" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />

        <Route
          path="/admin"
          element={
            <Protected roles={["admin"]}>
              <AdminDashboard />
            </Protected>
          }
        />

        <Route
          path="/teacher"
          element={
            <Protected roles={["teacher", "admin"]}>
              <TeacherDashboard />
            </Protected>
          }
        />
        <Route
          path="/teacher/exam/:id"
          element={
            <Protected roles={["teacher", "admin"]}>
              <ExamEditor />
            </Protected>
          }
        />
        <Route
          path="/teacher/exam/:id/results"
          element={
            <Protected roles={["teacher", "admin"]}>
              <ExamResults />
            </Protected>
          }
        />

        <Route
          path="/student"
          element={
            <Protected roles={["student"]}>
              <StudentDashboard />
            </Protected>
          }
        />
        <Route
          path="/student/exam/:id"
          element={
            <Protected roles={["student"]}>
              <TakeExam />
            </Protected>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
