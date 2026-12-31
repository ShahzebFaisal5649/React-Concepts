import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import RecoveryCode from "../components/RecoveryCode";
import { authenticate, useLearner } from "../store/learner";

export default function AuthPage({ mode }) {
  const signup = mode === "signup";
  const reset = mode === "reset";
  const recoveryCode = useLearner((s) => s.recoveryCode);
  const user = useLearner((s) => s.user);
  const accounts = useLearner((s) => s.accounts);
  const { state } = useLocation();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  if (recoveryCode) return <div className="page narrow"><RecoveryCode code={recoveryCode} /></div>;
  if (user) return <Navigate to={state?.from || "/progress"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    if (signup && form.name.trim().length < 2) return setError("Your name needs at least 2 characters.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Enter a valid email address.");
    if (reset && !form.code.trim()) return setError("Enter your recovery code.");
    if (form.password.length < 8) return setError("Use a password with at least 8 characters.");
    setBusy(true);
    try { await authenticate(mode, form); } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <div className="page auth">
      <div className="auth-side">
        <h1>{signup ? "Keep your place." : reset ? "Get back in." : "Welcome back."}</h1>
        <p>An account keeps your progress, notes, bookmarks, quiz scores and exercise code, on any device. What you have saved here comes with you.</p>
      </div>
      {accounts ? (
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>{signup ? "Create account" : reset ? "Set a new password" : "Sign in"}</h2>
          {signup && <label>Name<input name="name" autoComplete="name" maxLength="60" /></label>}
          <label>Email<input name="email" type="email" autoComplete="email" maxLength="120" /></label>
          {reset && <label>Recovery code<input name="code" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength="40" /></label>}
          <label>{reset ? "New password" : "Password"}
            <span className="password">
              <input name="password" type={show ? "text" : "password"} autoComplete={signup || reset ? "new-password" : "current-password"} maxLength="128" />
              <button type="button" className="text-link" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
            </span>
          </label>
          {signup && <p className="meta">At least 8 characters. There is no email reset: you will get a recovery code to keep.</p>}
          {reset && <p className="meta">Your code works once. You will be given a new one, and other devices are signed out.</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy}>{busy ? "One moment" : signup ? "Create account" : reset ? "Set password" : "Sign in"}</button>
          {!signup && !reset && <p><Link to="/reset" state={state}>Forgot your password?</Link></p>}
          <p>{reset ? <Link to="/login" state={state}>Back to sign in</Link> : signup ? <>Already have one? <Link to="/login" state={state}>Sign in</Link></> : <>New here? <Link to="/signup" state={state}>Create an account</Link></>}</p>
        </form>
      ) : (
        <div className="auth-card">
          <h2>Accounts are unavailable right now</h2>
          <p>Everything else works. Your progress and notes are saved on this device.</p>
          <Link className="btn" to="/">Keep learning</Link>
        </div>
      )}
    </div>
  );
}
