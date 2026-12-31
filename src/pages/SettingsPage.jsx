import { useContext, useState } from "react";
import { ThemeContext } from "../context/ThemeContext";
import RecoveryCode from "../components/RecoveryCode";
import { changePassword, deleteAccount, getLearner, renewRecoveryCode, signOut, updateName, useLearner } from "../store/learner";
import { toast } from "../store/toast";

// One form, one request: shows the server's message if it refuses.
function Section({ title, note, button, danger, onSubmit, children }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    try { await onSubmit(Object.fromEntries(new FormData(form)), form); } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return (
    <form className={`panel settings ${danger ? "danger-zone" : ""}`} onSubmit={submit}>
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      {children}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className={`btn ${danger ? "bad" : ""}`} disabled={busy}>{button}</button>
    </form>
  );
}

function exportData() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(getLearner().data, null, 2)], { type: "application/json" }));
  Object.assign(document.createElement("a"), { href: url, download: "react-concepts-data.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function SettingsPage() {
  const user = useLearner((s) => s.user);
  const recoveryCode = useLearner((s) => s.recoveryCode);
  const { theme, toggleTheme } = useContext(ThemeContext);
  if (!user) return null;

  return (
    <div className="page narrow">
      <header className="page-head"><h1>Account</h1><p>{user.email}, joined {new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}.</p></header>
      <Section title="Profile" button="Save name" onSubmit={async (f) => { await updateName(f.name); toast("Name saved.", "ok"); }}>
        <label>Name<input name="name" defaultValue={user.name} maxLength="60" /></label>
      </Section>
      <section className="panel settings">
        <h2>Appearance and data</h2>
        <div className="actions">
          <button className="btn ghost" onClick={toggleTheme}>Use the {theme === "light" ? "dark" : "light"} theme</button>
          <button className="btn ghost" onClick={exportData}>Download my data</button>
          <button className="btn ghost" onClick={signOut}>Sign out</button>
        </div>
      </section>
      <Section title="Password" note="Changing it signs you out everywhere else." button="Change password"
        onSubmit={async (f, form) => { await changePassword(f.current, f.password); form.reset(); toast("Password changed.", "ok"); }}>
        <label>Current password<input name="current" type="password" autoComplete="current-password" required /></label>
        <label>New password<input name="password" type="password" autoComplete="new-password" minLength="8" maxLength="128" required /></label>
      </Section>
      {recoveryCode ? <RecoveryCode code={recoveryCode} /> : (
        <Section title="Recovery code"
          note={user.recovery ? "A forgotten password can only be reset with your code. Making a new one cancels the old one." : "You do not have one yet. Without it a forgotten password cannot be reset."}
          button={user.recovery ? "Make a new code" : "Create a code"}
          onSubmit={async (f, form) => { await renewRecoveryCode(f.password); form.reset(); }}>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        </Section>
      )}
      <Section title="Delete account" note="Removes your account and everything saved in it. This cannot be undone." button="Delete my account" danger
        onSubmit={async (f) => { await deleteAccount(f.password); toast("Your account was deleted."); }}>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      </Section>
    </div>
  );
}
