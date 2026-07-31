import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AppLayout from "./components/AppLayout";
import Home from "./pages/Home";
import MyTasks from "./pages/MyTasks";
import Inbox from "./pages/Inbox";
import ProjectView from "./pages/ProjectView";
import TeamsPage from "./pages/TeamsPage";

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen flex items-center justify-center text-gray-400">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Home />} />
        <Route path="my-tasks" element={<MyTasks />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="teams" element={<TeamsPage />} />
        <Route path="projects/:projectId" element={<ProjectView />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
