import { useState } from "react";
import { topics } from "../data/topics";
import { insights } from "../data/insights";
import { download } from "../lib/study";
import { useLearner } from "../store/learner";

const groups = [...new Set(topics.map((t) => t.group))];
const groupName = (g) => g.split("— ")[1] || g;
const PARTS = [["mistake", "Common mistakes"], ["interview", "Interview answers"], ["code", "Code"], ["notes", "My notes"]];

export default function SheetPage() {
  const data = useLearner((s) => s.data);
  const [pick, setPick] = useState("1");
  const [show, setShow] = useState({ mistake: true, interview: true, code: false, notes: true });
  const chosen = topics.filter((t) => (pick === "learned" ? data.learned[t.id] : pick === "bookmark" ? data.bookmark[t.id] : pick === "all" || groups.indexOf(t.group) + 1 === Number(pick)));
  const heading = pick === "learned" ? "Topics I have learned" : pick === "bookmark" ? "My bookmarks" : pick === "all" ? "The whole course" : groupName(groups[pick - 1]);
  const notesFor = (id) => Object.values(data.notes).filter((n) => n.topicId === id);

  const markdown = () => [`# React revision: ${heading}`, ...chosen.map((t) => {
    const [mistake, q, a] = insights[t.id];
    return [`## ${t.title}`, t.summary,
      show.mistake && `**Common mistake:** ${mistake}`,
      show.interview && `**${q}**\n\n${a}`,
      show.code && `\`\`\`jsx\n${t.codeExample}\n\`\`\``,
      show.notes && notesFor(t.id).map((n) => `> ${n.body.replace(/\n/g, "\n> ")}`).join("\n\n")].filter(Boolean).join("\n\n");
  })].join("\n\n");

  return (
    <div className="page sheet-page">
      <header className="page-head no-print">
        <h1>Revision sheet</h1>
        <p>Gather what you want to revise on one page, then print it, save it as a PDF from the print window, or take it as Markdown.</p>
      </header>
      <div className="panel sheet-controls no-print">
        <label className="inline-field">Cover
          <select value={pick} onChange={(e) => setPick(e.target.value)}>
            {groups.map((g, i) => <option key={g} value={i + 1}>Part {i + 1}: {groupName(g)}</option>)}
            <option value="learned">Topics I have learned</option>
            <option value="bookmark">My bookmarks</option>
            <option value="all">The whole course</option>
          </select>
        </label>
        <div className="chips">
          {PARTS.map(([key, label]) => <label key={key} className="chip"><input type="checkbox" checked={show[key]} onChange={() => setShow({ ...show, [key]: !show[key] })} /> {label}</label>)}
        </div>
        <div className="actions">
          <button className="btn" disabled={!chosen.length} onClick={() => window.print()}>Print or save as PDF</button>
          <button className="btn ghost" disabled={!chosen.length} onClick={() => download("react-revision.md", markdown(), "text/markdown")}>Download Markdown</button>
        </div>
      </div>
      <article className="sheet">
        <h2>{heading}</h2>
        {!chosen.length && <p>Nothing here yet. {pick === "learned" ? "Mark topics as learned and they appear." : "Bookmark topics and they appear."}</p>}
        {chosen.map((t) => {
          const [mistake, q, a] = insights[t.id];
          return (
            <section key={t.id}>
              <h3>{t.title}</h3>
              <p>{t.summary.replace(/`/g, "")}</p>
              {show.mistake && <p><b>Common mistake:</b> {mistake}</p>}
              {show.interview && <p><b>{q}</b> {a}</p>}
              {show.code && <pre>{t.codeExample}</pre>}
              {show.notes && notesFor(t.id).map((n) => <blockquote key={n.id}>{n.body}</blockquote>)}
            </section>
          );
        })}
      </article>
    </div>
  );
}
