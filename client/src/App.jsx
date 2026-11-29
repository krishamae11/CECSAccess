import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import Dashboard from "./pages/student/Dashboard.jsx";
import Equipment from "./pages/student/Equipment.jsx";
import Requests from "./pages/student/Requests.jsx";
import RequestDetail from "./pages/student/RequestDetail.jsx";
import RequestForm from "./pages/student/RequestForm.jsx";
import Usage from "./pages/student/Usage.jsx";
import ReportIncident from "./pages/student/ReportIncident.jsx";
import StaffDashboard from "./pages/staff/Dashboard.jsx";
import StaffRequests from "./pages/staff/Requests.jsx";
import Assignments from "./pages/staff/Assignments.jsx";
import Units from "./pages/staff/Units.jsx";
import Incidents from "./pages/staff/Incidents.jsx";
import Reports from "./pages/staff/Reports.jsx";

const NAV = {
  student: [["/", "Dashboard"], ["/equipment", "Equipment"], ["/requests/new", "Request Equipment"], ["/requests", "My Request"], ["/usage", "My Usage"], ["/incidents/new", "Report Incident"]],
  staff: [["/", "Dashboard"], ["/requests", "Requests"], ["/assignments", "Assignments"], ["/units", "Equipment"], ["/incidents", "Incidents"], ["/reports", "Reports"]],
};

function isActive(role, to, path) {
  if (to === "/") return path === "/";
  if (role === "student" && to === "/requests") return /^\/requests(\/\d+(\/edit)?)?$/.test(path); // list, view, edit
  return path === to || path.startsWith(to + "/");
}

function Layout() {
  const { user, logout } = useAuth(), { pathname } = useLocation();
  const student = user.role === "student";
  return (
    <div id="app">
      <aside>
        <div className="brand"><div className="logo">CA</div><div><b>CECSAccess</b><small>College Equipment Access and Service Management System</small></div></div>
        <small className="ws">{student ? "Student Workspace" : "Staff Workspace"}</small>
        <nav>{NAV[user.role].map(([to, label]) => <Link key={to} to={to} className={"navbtn" + (isActive(user.role, to, pathname) ? " on" : "")}>{label}</Link>)}</nav>
        <div className="cec"><div className="logo gold">CEC</div><div><b>CEC</b><small>College of Engineering and Computational Sciences</small></div></div>
      </aside>
      <main>
        <header><div className="who"><div className="avatar" /><div><b>{user.name}</b><small>{student ? "Student" : "Staff"}</small></div></div><button className="link" onClick={logout}>Log out</button></header>
        {student ? (
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/equipment" element={<Equipment />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/requests/new" element={<RequestForm />} />
            <Route path="/requests/:id" element={<RequestDetail />} />
            <Route path="/requests/:id/edit" element={<RequestForm />} />
            <Route path="/usage" element={<Usage />} />
            <Route path="/incidents/new" element={<ReportIncident />} />
            <Route path="*" element={<p className="empty">Page not found. <Link to="/">Go to the dashboard</Link></p>} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/" element={<StaffDashboard />} />
            <Route path="/requests" element={<StaffRequests />} />
            <Route path="/assignments" element={<Assignments />} />
            <Route path="/units" element={<Units />} />
            <Route path="/incidents" element={<Incidents />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="*" element={<p className="empty">Page not found. <Link to="/">Go to the dashboard</Link></p>} />
          </Routes>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/*" element={user ? <Layout /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}
