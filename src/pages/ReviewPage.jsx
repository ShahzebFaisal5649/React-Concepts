import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { questionCards, topicCards } from "../lib/cards";
import { GRADES, gapLabel, schedule } from "../lib/study";
import { saveState, useLearner } from "../store/learner";

const NEW_PER_ROUND = 10;

export default function ReviewPage() {
  const review = useLearner((s) => s.data.review);
  const learned = useLearner((s) => s.data.learned);
  const bookmarks = useLearner((s) => s.data.bookmark);
  const [scope, setScope] = useState("mine");
  const [queue, setQueue] = useState(null);
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(0);

  const { due, fresh, later, nextAt } = useMemo(() => {
    const now = Date.now();
    const deck = [...topicCards, ...questionCards].filter((c) => review[c.id] || (c.topicId && (scope === "all" || learned[c.topicId] || bookmarks[c.topicId])));
    const due = deck.filter((c) => review[c.id] && review[c.id].due <= now).sort((a, b) => review[a.id].due - review[b.id].due);
    const later = deck.filter((c) => review[c.id] && review[c.id].due > now);
    return { due, later, fresh: deck.filter((c) => !review[c.id]), nextAt: Math.min(...later.map((c) => review[c.id].due)) };
  }, [review, learned, bookmarks, scope]);

  const card = queue?.[0];
  const grade = useCallback((g) => {
    if (!card) return;
    saveState("review", card.id, schedule(review[card.id], g));
    setQueue((q) => (g === "again" ? [...q.slice(1), q[0]] : q.slice(1)));
    if (g !== "again") setDone((n) => n + 1);
    setShown(false);
  }, [card, review]);

  useEffect(() => {
    if (!card) return;
    const onKey = (e) => {
      if (e.target.closest("input, textarea, select, dialog")) return;
      if (!shown && e.key === " ") { e.preventDefault(); setShown(true); }
      else if (shown && /^[1-4]$/.test(e.key)) grade(GRADES[e.key - 1][0]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, shown, grade]);

  const start = () => { setQueue([...due, ...fresh.slice(0, NEW_PER_ROUND)]); setDone(0); setShown(false); };

  if (card) {
    return (
      <div className="page narrow">
        <div className="quiz-top"><button className="text-link" onClick={() => setQueue(null)}>Stop for now</button><span>{done} done, {queue.length} to go</span></div>
        <progress max={done + queue.length} value={done} aria-label="Cards done in this round" />
        <article className="card-face panel" key={card.id + queue.length}>
          <p className="meta">{card.label}</p>
          <h1>{card.front}</h1>
          {!shown ? (
            <button className="btn" autoFocus onClick={() => setShown(true)}>Show answer</button>
          ) : (
            <div className="card-back">
              <p className="answer">{card.back}</p>
              <p className="meta"><b>Watch out:</b> {card.mistake} {card.topicId && <Link to={`/topic/${card.topicId}`}>Read the topic</Link>}</p>
              <div className="grades" role="group" aria-label="How well did you know it?">
                {GRADES.map(([g, label], i) => (
                  <button key={g} className={`btn ghost grade-${g}`} onClick={() => grade(g)}>
                    <b>{label}</b><small>{gapLabel(schedule(review[card.id], g))}</small><kbd>{i + 1}</kbd>
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>
        <p className="hint">Space shows the answer. Keys 1 to 4 grade it.</p>
      </div>
    );
  }

  const round = due.length + Math.min(fresh.length, NEW_PER_ROUND);
  return (
    <div className="page">
      <header className="page-head">
        <h1>Review</h1>
        <p>Flash cards that come back just before you would forget them. Grade yourself honestly: cards you miss return soon, cards you know drift weeks away.</p>
      </header>
      {done > 0 && <p className="notice" role="status">Round finished. {done} {done === 1 ? "card" : "cards"} scheduled.</p>}
      <dl className="figures panel">
        <div><dt>Due now</dt><dd>{due.length}</dd></div>
        <div><dt>New cards</dt><dd>{fresh.length}</dd></div>
        <div><dt>Scheduled for later</dt><dd>{later.length}</dd></div>
      </dl>
      <div className="actions spaced">
        <button className="btn amber" disabled={!round} onClick={start}>{round ? `Review ${round} ${round === 1 ? "card" : "cards"}` : "Nothing to review"}</button>
        <label className="inline-field">Cards from
          <select value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="mine">topics I learned or bookmarked</option>
            <option value="all">every topic</option>
          </select>
        </label>
      </div>
      {!round && (
        <p className="empty-note">
          {later.length ? `You are up to date. The next card is due ${new Date(nextAt).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}.` : <>No cards yet. Mark a topic as learned, bookmark one, miss a quiz question, or choose “every topic” above. <Link to="/topic/reconciliation">Start reading</Link>.</>}
        </p>
      )}
    </div>
  );
}
