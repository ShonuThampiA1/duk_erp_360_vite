import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "../shared/api";

export default function Login() {
  const [email, setEmail] = useState("admin@erp.local");
  const [password, setPassword] = useState("Admin@123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const r = await API.post("/api/auth/login", { email, password });
      localStorage.setItem("token", r.data.token);
      localStorage.setItem("user", JSON.stringify(r.data.user));
      nav("/dashboard");
    } catch {
      setError("Invalid login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login">
      <section className="login-shell">
        <div className="login-panel">
          <div className="login-brand">
            <div className="brand-mark">D360</div>
            <div>
              <h1>Digital University Kerala</h1>
              <span>Duk360 Campus ERP</span>
            </div>
          </div>

          <div className="login-copy">
            <p className="eyebrow">Unified university operations</p>
            <h2>Academic administration for a digital-first university.</h2>
            <p>
              Access role-based dashboards for academic setup, programme structures, course offerings,
              timetables, students, IAM, attendance, and finance workflows.
            </p>
          </div>

          <div className="login-insights">
            <div>
              <strong>Academic</strong>
              <span>Programmes, curriculum, courses</span>
            </div>
            <div>
              <strong>Campus</strong>
              <span>Departments, batches, offerings</span>
            </div>
            <div>
              <strong>Secure</strong>
              <span>IAM and role-based access</span>
            </div>
          </div>
        </div>

        <form className="login-card" onSubmit={submit}>
          <div className="login-card-head">
            <span className="login-lock">IN</span>
            <div>
              <h2>Welcome Back</h2>
              <p>Sign in with your university account.</p>
            </div>
          </div>

          <label>Email</label>
          <div className="login-field">
            <span>EM</span>
            <input value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
          </div>

          <label>Password</label>
          <div className="login-field">
            <span>PW</span>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <button type="button" className="field-action" onClick={() => setShowPassword(value => !value)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <div className="login-context">
            <span>Role-aware access</span>
            <p>Your permissions decide which dashboards, academic records, and administrative tools are available after login.</p>
          </div>

          {error && <p className="error login-error">{error}</p>}
          <button className="login-submit" disabled={loading}>{loading ? "Signing in..." : "Login"}</button>
        </form>
      </section>
    </div>
  );
}
