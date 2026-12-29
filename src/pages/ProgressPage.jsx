import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { topics } from "../data/topics";
import { exercises } from "../data/exercises";
import { streakOf, useLearner } from "../store/learner";
import Scene3D from "../components/Scene3D";
import Reveal, { CountUp } from "../components/Reveal";

const loadShelf = () => import("../three/shelfScene");
const groups = [...new Set(topics.map((t) => t.group))];
const groupName = (g) => g.split("— ")[1] || g;
const modeName = (m) => (m === "mixed" ? "Mixed round" : m === "topics" ? "Name the topic" : groupName(groups[m.slice(6) - 1] || m));
const when = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

function ScoreChart({ attempts }) {
  const last = attempts.slice(-12);
  if (!last.length) return <p className="empty-note">No quiz taken yet. <Link to="/quiz">Take your first round</Link>.</p>;
  return (
    <ol className="bars" aria-label="Scores of your latest quiz rounds">
      {last.map((a) => {
        const pct = Math.round((a.score / a.total) * 100);
        return <li key={a.id} title={`${modeName(a.mode)}, ${a.score}/${a.total}`}><span>{pct}%</span><i style={{ height: `${Math.max(pct, 3)}%` }} /><small>{when(a.at)}</small></li>;
      })}
    </ol>
  );
}

export default function ProgressPage() {
  const data = useLearner((s) => s.data);
  const navigate = useNavigate();
  const [hover, setHover] = useState(null);
  const towers = useMemo(() => groups.map((g) => ({ name: groupName(g), items: topics.filter((t) => t.group === g).map((t) => ({ id: t.id, title: t.title, done: !!data.learned[t.id] })) })), [data.learned]);
  const learned = topics.filter((t) => data.learned[t.id]).length;
  const solved = exercises.filter((e) => data.solved[e.id]).length;
  const best = data.attempts.length ? Math.max(...data.attempts.map((a) => Math.round((a.score / a.total) * 100))) : 0;
  const recent = useMemo(() => [
    ...Object.entries(data.learned).map(([id, at]) => ({ at, text: `Learned ${topics.find((t) => t.id === id)?.title || id}`, to: `/topic/${id}` })),
    ...Object.entries(data.solved).map(([id, at]) => ({ at, text: `Solved ${exercises.find((e) => e.id === id)?.title || "a render lab challenge"}`, to: id.startsWith("lab-") ? "/lab" : `/practice/${id}` })),
    ...data.attempts.map((a) => ({ at: a.at, text: `${modeName(a.mode)}: ${a.score} of ${a.total}`, to: "/quiz" })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8), [data]);
  const next = topics.find((t) => !data.learned[t.id]);

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Your progress</h1>
        <p>{learned === 0 ? "Each set on the shelf is a part of the course. A book turns apricot when you mark its topic learned." : `${topics.length - learned} topics still to learn.`} {next && <Link to={`/topic/${next.id}`}>Next: {next.title}</Link>}</p>
      </header>

      <dl className="figures">
        <div><dt>Topics learned</dt><dd><CountUp value={learned} /><span>/ {topics.length}</span></dd></div>
        <div><dt>Exercises solved</dt><dd><CountUp value={solved} /><span>/ {exercises.length}</span></dd></div>
        <div><dt>Best quiz score</dt><dd><CountUp value={best} /><span>%</span></dd></div>
        <div><dt>Day streak</dt><dd><CountUp value={streakOf(data)} /></dd></div>
      </dl>

      <section className="shelf">
        <Scene3D
          className="shelf-stage" load={loadShelf} data={towers}
          onEvent={(e) => (e.type === "open" ? navigate(`/topic/${e.info.id}`) : setHover(e.info || null))}
          label="A bookshelf with one book per topic. Apricot books are topics you have learned. The list below shows the same numbers."
          fallback={<p>The 3D view needs WebGL. The list below shows the same numbers.</p>}
        />
        <p aria-live="polite">{hover ? <><b>{hover.title}</b> Part {hover.group + 1}, {hover.name}: {hover.done} of {hover.total} learned. Click the book to open it.</> : "One book for every topic. Point at a book to read its title."}</p>
      </section>

      <ol className="group-list">
        {towers.map((g, i) => {
          const done = g.items.filter((t) => t.done).length;
          return (
            <li key={g.name}>
              <Link to={`/topic/${(g.items.find((t) => !t.done) || g.items[0]).id}`}>{i + 1}. {g.name}</Link>
              <progress max={g.items.length} value={done} aria-label={`${done} of ${g.items.length} learned`} />
              <span>{done}/{g.items.length}</span>
            </li>
          );
        })}
      </ol>

      <div className="two-up">
        <Reveal as="section" className="panel"><h2>Quiz scores</h2><ScoreChart attempts={data.attempts} /></Reveal>
        <Reveal as="section" className="panel" delay={100}>
          <h2>Recent activity</h2>
          {recent.length === 0
            ? <p className="empty-note">Nothing yet. Mark a topic learned, solve an exercise or take a quiz.</p>
            : <ul className="row-list">{recent.map((r) => <li key={r.at + r.text}><Link to={r.to}><b>{r.text}</b><span>{when(r.at)}</span></Link></li>)}</ul>}
        </Reveal>
      </div>
    </div>
  );
}
