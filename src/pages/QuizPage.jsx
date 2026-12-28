import { useState } from "react";
import { Link } from "react-router-dom";
import { topics } from "../data/topics";

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Questions are built from the topic summaries; the title is blanked so it does not give the answer away.
function makeRound() {
  return shuffle(topics).slice(0, 8).map((t) => {
    const words = t.title.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !/^(what|with|react|when|does|this|that|from)$/i.test(w));
    const question = words.reduce((s, w) => s.replace(new RegExp(w, "gi"), "____"), t.summary);
    return { id: t.id, question, options: shuffle([t, ...shuffle(topics.filter((x) => x.id !== t.id)).slice(0, 3)]) };
  });
}

export default function QuizPage() {
  const [round, setRound] = useState(makeRound);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const item = round[index];

  const restart = () => { setRound(makeRound()); setIndex(0); setPicked(null); setScore(0); };

  if (!item) {
    return (
      <div className="quiz">
        <h2>You got {score} of {round.length}</h2>
        <button className="demo-btn" onClick={restart}>Try another round</button>
      </div>
    );
  }

  return (
    <div className="quiz">
      <p className="topic-group-badge">Question {index + 1} of {round.length} · score {score}</p>
      <h2>Which topic is this?</h2>
      <blockquote>{item.question}</blockquote>
      <div className="quiz-options">
        {item.options.map((o) => (
          <button key={o.id} disabled={picked !== null}
            className={picked && o.id === item.id ? "right" : picked === o.id ? "wrong" : ""}
            onClick={() => { setPicked(o.id); if (o.id === item.id) setScore(score + 1); }}>
            {o.title}
          </button>
        ))}
      </div>
      {picked && (
        <p role="status">
          {picked === item.id ? "Correct. " : "Not quite. "}
          <Link to={`/topic/${item.id}`}>Read the topic</Link>
          <button className="demo-btn" onClick={() => { setIndex(index + 1); setPicked(null); }}>Next</button>
        </p>
      )}
    </div>
  );
}
