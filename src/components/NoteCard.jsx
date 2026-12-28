import { useState } from "react";
import { Link } from "react-router-dom";

export default function NoteCard({ note, title, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [text, setText] = useState(note.body);

  return (
    <li className="note-card">
      <header>
        <Link to={`/topic/${note.topicId}`}>{title}</Link>
        <time dateTime={note.updatedAt}>{new Date(note.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</time>
      </header>
      {editing
        ? <textarea rows="4" maxLength="4000" autoFocus aria-label="Edit note" value={text} onChange={(e) => setText(e.target.value)} />
        : <p>{note.body}</p>}
      <footer>
        {editing ? (
          <>
            <button className="text-link" disabled={!text.trim()} onClick={() => { onSave({ ...note, body: text }); setEditing(false); }}>Save</button>
            <button className="text-link" onClick={() => setEditing(false)}>Cancel</button>
          </>
        ) : confirming ? (
          <>
            <span>Delete this note?</span>
            <button className="text-link danger" onClick={() => onDelete(note.id)}>Delete</button>
            <button className="text-link" onClick={() => setConfirming(false)}>Keep</button>
          </>
        ) : (
          <>
            <button className="text-link" onClick={() => { setText(note.body); setEditing(true); }}>Edit</button>
            <button className="text-link danger" onClick={() => setConfirming(true)}>Delete</button>
          </>
        )}
      </footer>
    </li>
  );
}
