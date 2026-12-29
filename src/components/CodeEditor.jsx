// A small code editor: line numbers, two-space indent, and Ctrl+Enter to run.
export default function CodeEditor({ code, onChange, onRun }) {
  const lines = code.split("\n").length;
  const onKey = (e) => {
    const area = e.target;
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun(); return; }
    if (e.key === "Escape") { area.blur(); return; }
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      area.setRangeText("  ", area.selectionStart, area.selectionEnd, "end");
      onChange(area.value);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const before = area.value.slice(0, area.selectionStart);
      const line = before.slice(before.lastIndexOf("\n") + 1);
      const indent = line.match(/^\s*/)[0] + (/[{([>]\s*$/.test(line) && !/\/>\s*$|<\/\w+>\s*$/.test(line) ? "  " : "");
      area.setRangeText(`\n${indent}`, area.selectionStart, area.selectionEnd, "end");
      onChange(area.value);
    }
  };
  return (
    <div className="code-area">
      <pre className="gutter" aria-hidden="true">{Array.from({ length: lines }, (_, i) => i + 1).join("\n")}</pre>
      <textarea
        value={code} rows={Math.max(lines, 14)} spellCheck="false" autoCapitalize="off" autoCorrect="off" wrap="off"
        aria-label="Your component code. Press Control and Enter to run. Press Escape to leave the editor."
        onChange={(e) => onChange(e.target.value)} onKeyDown={onKey}
      />
    </div>
  );
}
