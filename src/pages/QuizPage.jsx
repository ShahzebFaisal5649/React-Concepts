import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { topics } from "../data/topics";
import { questions } from "../data/questions";
import { addAttempt, saveState, useLearner } from "../store/learner";
import { questionCardId } from "../lib/cards";
import { CountUp } from "../components/Reveal";

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const groups = [...new Set(topics.map((t) => t.group))];
const groupName = (g) => g.split("— ")[1] || g;

function conceptRound(group) {
  const pool = group ? questions.filter((x) => x.group === group) : questions;
  return shuffle(pool).slice(0, 10).map((x) => ({
    prompt: x.q, correct: x.answer, options: shuffle([x.answer, ...x.wrong]), why: x.why,
    topic: topics.find((t) => t.group === groups[x.group - 1]),
  }));
}
// "Name the topic" questions are built from the summaries, with the title's words blanked out.
function topicRound() {
  return shuffle(topics).slice(0, 8).map((t) => {
    const words = t.title.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !/^(what|with|react|when|does|this|that|from)$/i.test(w));
    return {
      prompt: words.reduce((s, w) => s.replace(new RegExp(w, "gi"), "____"), t.summary),
      correct: t.title, options: shuffle([t, ...shuffle(topics.filter((x) => x.id !== t.id)).slice(0, 3)]).map((o) => o.title), topic: t,
    };
  });
}

function Round({ items, mode, onExit, onAgain }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState([]);
  const item = items[index];
  const score = right.filter(Boolean).length;

  const choose = (option) => {
    if (picked !== null) return;
    setPicked(option);
    setRight((r) => [...r, option === item.correct]);
    // A missed concept question joins the review deck, due now.
    if (mode !== "topics" && option !== item.correct) saveState("review", questionCardId(item.prompt), { reps: 0, interval: 0, ease: 2.3, due: Date.now() });
  };
  const next = () => {
    if (index === items.length - 1) addAttempt(mode, score, items.length);
    setIndex(index + 1);
    setPicked(null);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (item && picked === null && /^[1-4]$/.test(e.key) && item.options[e.key - 1]) choose(item.options[e.key - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const dots = <ol className="dots" aria-hidden="true">{items.map((_, i) => <li key={i} className={i < right.length ? (right[i] ? "right" : "wrong") : i === index ? "now" : ""} />)}</ol>;

  if (!item) {
    const share = score / items.length;
    return (
      <div className="page narrow quiz result">
        {dots}
        <p className="big"><CountUp value={score} /><span>/ {items.length}</span></p>
        <h1>{share === 1 ? "A clean sweep." : share >= 0.7 ? "Solid. A few to revisit." : "Worth another pass."}</h1>
        <div className="actions">
          <button className="btn" onClick={onAgain}>Another round</button>
          <button className="btn ghost" onClick={onExit}>Choose a different quiz</button>
          <Link className="btn ghost" to="/progress">See progress</Link>
          {score < items.length && mode !== "topics" && <Link className="btn ghost" to="/review">Review what you missed</Link>}
        </div>
      </div>
    );
  }

  return (
    <div className="page narrow quiz">
      <div className="quiz-top"><button className="text-link" onClick={onExit}>Leave quiz</button><span>Question {index + 1} of {items.length}</span></div>
      {dots}
      <div className="question" key={index}>
        <h1 className={mode === "topics" ? "quote" : ""}>{mode === "topics" && <small>Which topic is this?</small>}{item.prompt}</h1>
        <div className="quiz-options">
          {item.options.map((o, i) => (
            <button key={o} disabled={picked !== null} className={picked !== null && o === item.correct ? "right" : picked === o ? "wrong" : ""} onClick={() => choose(o)}>
              <kbd>{i + 1}</kbd><span>{o}</span>
            </button>
          ))}
        </div>
        {picked !== null && (
          <div className="feedback" role="status">
            <p><b>{picked === item.correct ? "Correct." : "Not quite."}</b> {item.why || `It is “${item.correct}”.`} <Link to={`/topic/${item.topic.id}`}>Read about it</Link></p>
            <button className="btn" autoFocus onClick={next}>{index === items.length - 1 ? "See result" : "Next question"}</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuizPage() {
  const attempts = useLearner((s) => s.data.attempts);
  const [round, setRound] = useState(null);
  const start = (mode) => {
    const group = mode.startsWith("group-") ? Number(mode.slice(6)) : 0;
    setRound({ mode, key: Date.now(), items: mode === "topics" ? topicRound() : conceptRound(group) });
  };
  const best = (mode) => {
    const scores = attempts.filter((a) => a.mode === mode).map((a) => Math.round((a.score / a.total) * 100));
    return scores.length ? Math.max(...scores) : null;
  };

  if (round) return <Round key={round.key} items={round.items} mode={round.mode} onExit={() => setRound(null)} onAgain={() => start(round.mode)} />;

  return (
    <div className="page">
      <header className="page-head">
        <h1>Quiz</h1>
        <p>Answer with the mouse or the keys 1 to 4. Every answer comes with the reason, and your scores are kept.</p>
      </header>
      <div className="quiz-modes">
        <button className="mode primary" onClick={() => start("mixed")}>
          <b>Mixed round</b><span>10 questions from all {questions.length}</span><small>{best("mixed") === null ? "Not tried yet" : `Best ${best("mixed")}%`}</small>
        </button>
        <button className="mode" onClick={() => start("topics")}>
          <b>Name the topic</b><span>8 descriptions, key words hidden</span><small>{best("topics") === null ? "Not tried yet" : `Best ${best("topics")}%`}</small>
        </button>
      </div>
      <h2>By part</h2>
      <ul className="part-grid">
        {groups.map((g, i) => (
          <li key={g}>
            <button onClick={() => start(`group-${i + 1}`)}>
              <b>{groupName(g)}</b>
              <small>{questions.filter((x) => x.group === i + 1).length} questions{best(`group-${i + 1}`) !== null && `, best ${best(`group-${i + 1}`)}%`}</small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
