import { useState } from "react";
import { Link } from "react-router-dom";
import { topics } from "../data/topics";
import { deleteNote, saveNote, setMark, useLearner } from "../store/learner";
import NoteCard from "../components/NoteCard";

const titleOf = (id) => topics.find((t) => t.id === id)?.title || "General";

function exportNotes(notes) {
  const text = notes.map((n) => `## ${titleOf(n.topicId)}\n\n${n.body}\n\n_${new Date(n.updatedAt).toLocaleString()}_\n`).join("\n");
  const url = URL.createObjectURL(new Blob([`# My React notes\n\n${text}`], { type: "text/markdown" }));
  Object.assign(document.createElement("a"), { href: url, download: "react-notes.md" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function LibraryPage() {
  const notesMap = useLearner((s) => s.data.notes);
  const bookmarks = useLearner((s) => s.data.bookmark);
  const user = useLearner((s) => s.user);
  const [tab, setTab] = useState("notes");
  const [query, setQuery] = useState("");
  const [topicId, setTopicId] = useState(topics[0].id);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const q = query.trim().toLowerCase();
  const notes = Object.values(notesMap).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const shown = notes.filter((n) => !q || `${n.body} ${titleOf(n.topicId)}`.toLowerCase().includes(q));
  const marked = topics.filter((t) => bookmarks[t.id] && (!q || t.title.toLowerCase().includes(q)));

  const add = (e) => {
    e.preventDefault();
    if (!body.trim()) { setError("Write something before saving."); return; }
    saveNote({ topicId, body });
    setBody("");
    setError("");
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Notes and bookmarks</h1>
        <p>{user ? "Saved in your account." : <>Saved on this device. <Link to="/signup">Create an account</Link> to read them anywhere.</>}</p>
      </header>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "notes"} onClick={() => setTab("notes")}>Notes ({notes.length})</button>
        <button role="tab" aria-selected={tab === "bookmarks"} onClick={() => setTab("bookmarks")}>Bookmarks ({Object.keys(bookmarks).length})</button>
        <input type="search" placeholder="Search" aria-label={`Search ${tab}`} value={query} onChange={(e) => setQuery(e.target.value)} />
        <Link className="btn small ghost" to="/sheet">Make a revision sheet</Link>
        {tab === "notes" && <button className="btn small ghost" disabled={!notes.length} onClick={() => exportNotes(notes)}>Export as Markdown</button>}
      </div>

      {tab === "notes" ? (
        <>
          <form className="note-form" onSubmit={add} noValidate>
            <label>Topic
              <select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                {topics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </label>
            <label>Note
              <textarea rows="3" maxLength="4000" value={body} placeholder="What do you want to remember?" onChange={(e) => setBody(e.target.value)} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn" type="submit">Save note</button>
          </form>
          {!shown.length && <p className="empty-note">{notes.length ? `No note matches “${query}”.` : "No notes yet. Write one above, or from any topic page."}</p>}
          <ul className="note-grid">
            {shown.map((n) => <NoteCard key={n.id} note={n} title={titleOf(n.topicId)} onSave={saveNote} onDelete={deleteNote} />)}
          </ul>
        </>
      ) : (
        <>
          {!marked.length && <p className="empty-note">{Object.keys(bookmarks).length ? `No bookmark matches “${query}”.` : "No bookmarks yet. Use Bookmark on any topic to keep it here."}</p>}
          <ul className="row-list boxed">
            {marked.map((t) => (
              <li key={t.id}>
                <Link to={`/topic/${t.id}`}><b>{t.title}</b><span>{t.group.split("— ")[1]}</span></Link>
                <button className="text-link danger" onClick={() => setMark("bookmark", t.id, false)}>Remove</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
