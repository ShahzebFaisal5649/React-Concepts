import { useState } from "react";

export default function CodeBlock({ code }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(code).then(() => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  });
  return (
    <div className="code-wrap">
      <button className="copy-btn" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      <pre className="code-block"><code>{code}</code></pre>
    </div>
  );
}
