import { Link } from "react-router-dom";
import { exercises } from "../data/exercises";
import { useLearner } from "../store/learner";
import Reveal from "../components/Reveal";

export default function PracticePage() {
  const solved = useLearner((s) => s.data.solved);
  const code = useLearner((s) => s.data.code);
  const done = exercises.filter((e) => solved[e.id]).length;
  const next = exercises.find((e) => !solved[e.id]);

  return (
    <div className="page">
      <header className="page-head">
        <h1>Practice</h1>
        <p>Write the component, run it, and the checks click through it for you.</p>
        <div className="meter">
          <progress max={exercises.length} value={done} aria-label="Exercises solved" />
          <span>{done} of {exercises.length} solved</span>
          {next ? <Link className="btn" to={`/practice/${next.id}`}>{done ? "Next exercise" : "Start the first one"}</Link> : <b>All solved. Try them again from scratch any time.</b>}
        </div>
      </header>
      {["Starter", "Core", "Stretch"].map((level) => (
        <section key={level} aria-label={level}>
          <h2>{level}</h2>
          <ul className="exercise-grid">
            {exercises.filter((e) => e.level === level).map((e, i) => (
              <Reveal as="li" key={e.id} delay={(i % 3) * 60}>
                <Link to={`/practice/${e.id}`} className={solved[e.id] ? "solved" : ""}>
                  <span className="status">{solved[e.id] ? "Solved" : code[e.id] ? "In progress" : `${e.minutes} min`}</span>
                  <b>{e.title}</b>
                  <p>{e.brief}</p>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
