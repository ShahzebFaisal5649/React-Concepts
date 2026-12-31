import { dismissRecoveryCode } from "../store/learner";
import { toast } from "../store/toast";

export default function RecoveryCode({ code }) {
  const copy = () => navigator.clipboard.writeText(code).then(() => toast("Copied.", "ok"), () => toast("Could not copy. Select the code and copy it.", "bad"));
  return (
    <section className="auth-card" role="status">
      <h2>Save your recovery code</h2>
      <p>It is the only way back in if you forget your password, and it is not shown again.</p>
      <p><code className="recovery-code">{code}</code></p>
      <div className="actions">
        <button type="button" className="btn ghost" onClick={copy}>Copy code</button>
        <button type="button" className="btn" onClick={dismissRecoveryCode}>I have saved it</button>
      </div>
    </section>
  );
}
