import { FormEvent, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register, user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(name, email, password, workspaceName || undefined);
    } catch (err: any) {
      setError(err?.response?.data?.error || "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-purple/10 to-brand-blue/10">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-lg p-8">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-brand-purple flex items-center justify-center text-white font-bold">A</div>
          <span className="text-xl font-semibold">AsanaPro</span>
        </div>
        <h1 className="text-lg font-semibold mb-1">Create your workspace</h1>
        <p className="text-sm text-gray-500 mb-6">Get your team organized in minutes.</p>
        {error && <div className="mb-4 text-sm text-red-600 bg-red-50 rounded p-2">{error}</div>}
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Full name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Workspace name (optional)</label>
            <input value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} placeholder="My Company" className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple" />
          </div>
          <button disabled={busy} className="w-full bg-brand-purple text-white rounded-md py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="text-sm text-gray-600 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-brand-purple font-medium">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
