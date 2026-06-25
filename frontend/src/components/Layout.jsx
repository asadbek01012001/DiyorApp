import { Outlet, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

const roleLabels = {
  admin: "Administrator",
  teacher: "O'qituvchi",
  student: "Talaba",
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">✦</span> ExamPro
        </Link>
        {user && (
          <div className="topbar-user">
            <div className="user-meta">
              <span className="user-name">{user.full_name}</span>
              <span className={`role-badge role-${user.role}`}>
                {roleLabels[user.role]}
              </span>
            </div>
            <button className="btn btn-ghost" onClick={handleLogout}>
              Chiqish
            </button>
          </div>
        )}
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
