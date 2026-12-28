import { useState } from "react";
import { Link } from "react-router-dom";
import { topics } from "../data/topics";
import { exercises } from "../data/exercises";
import { questions } from "../data/questions";
import { useLearner } from "../store/learner";
import Scene3D from "../components/Scene3D";
import Reveal, { CountUp } from "../components/Reveal";
import CodeBlock from "../components/CodeBlock";

const loadHero = () => import("../three/heroScene");
const PHASES = [["render", "Render", "State changed, so React builds a new tree."], ["diff", "Compare", "It walks both trees to find what differs."], ["commit", "Commit", "Only that difference reaches the DOM."]];
const groups = [...new Set(topics.map((t) => t.group))];
const groupName = (g) => g.split("— ")[1] || g;

export default function HomePage({ lastTopicId }) {
  const learned = useLearner((s) => s.data.learned);
  const last = topics.find((t) => t.id === lastTopicId) || topics[0];
  const count = Object.keys(learned).length;
  const [step, setStep] = useState({ phase: "render", tag: "button", total: 8 });
  const order = ["render", "diff", "commit", "done"];

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Learn React by <em>watching it work.</em></h1>
          <p>{topics.length} topics that explain, show the code and let you try it. Write components in the browser, have them checked, and see exactly what re-renders.</p>
          <div className="actions">
            <Link className="btn amber" to={`/topic/${last.id}`}>{count || lastTopicId !== "reconciliation" ? "Continue reading" : "Start with topic one"}</Link>
            <Link className="btn line" to="/practice">Write some code</Link>
          </div>
          <p className="hero-note">{count ? <>You have learned <b>{count}</b> of {topics.length}.</> : "No account needed. Sign in only if you want it on every device."}</p>
        </div>
        <figure className="hero-stage">
          <Scene3D
            load={loadHero} onEvent={setStep}
            label="Three stacked trees showing a previous render, the next render and the real DOM. One changed node is patched into the DOM."
            fallback={<p>React renders a new tree, compares it with the previous one and patches only the differences into the DOM.</p>}
          />
          <figcaption>
            <ol className="phases">
              {PHASES.map(([id, title, text]) => (
                <li key={id} className={order.indexOf(step.phase) >= order.indexOf(id) ? "on" : ""}><b>{title}</b><span>{text}</span></li>
              ))}
            </ol>
            <p>Patched <code>&lt;{step.tag}&gt;</code>: 1 of {step.total} nodes. Click a block in the middle layer to change it yourself.</p>
          </figcaption>
        </figure>
      </section>

      <Reveal as="section" className="band">
        <dl className="figures">
          <div><dt>Topics</dt><dd><CountUp value={topics.length} /></dd></div>
          <div><dt>Checked exercises</dt><dd><CountUp value={exercises.length} /></dd></div>
          <div><dt>Quiz questions</dt><dd><CountUp value={questions.length} /></dd></div>
          <div><dt>Learned by you</dt><dd><CountUp value={count} /></dd></div>
        </dl>
      </Reveal>

      <section className="band split">
        <Reveal>
          <h2>Write it, run it, get it checked</h2>
          <p>Each exercise runs your component in an isolated frame, then clicks and types in it the way a person would. You see which behaviour passes and why the rest does not.</p>
          <ul className="row-list">
            {exercises.slice(0, 4).map((e) => (
              <li key={e.id}><Link to={`/practice/${e.id}`}><b>{e.title}</b><span>{e.level}, about {e.minutes} min</span></Link></li>
            ))}
          </ul>
          <Link className="text-link" to="/practice">All {exercises.length} exercises</Link>
        </Reveal>
        <Reveal delay={120} className="code-preview">
          <CodeBlock code={exercises[1].solution} />
          <ul className="checks">
            {exercises[1].checks.map((c) => <li key={c.label} className="pass">{c.label}</li>)}
          </ul>
        </Reveal>
      </section>

      <Reveal as="section" className="band dark-band">
        <div>
          <h2>See what re-renders, and why</h2>
          <p>The render lab is a component tree you can poke. Change state, add React.memo, pass a new function as a prop and watch the protection fall away.</p>
          <Link className="btn amber" to="/lab">Open the render lab</Link>
        </div>
        <pre aria-hidden="true">{`App
├─ Header      renders: reads context
├─ Sidebar     skipped: memo, same props
└─ TopicPage   renders: new function prop`}</pre>
      </Reveal>

      <section className="band">
        <Reveal>
          <h2>A path through React</h2>
          <p>Seventeen parts, from reconciliation to Next.js. Jump in anywhere; your place is remembered.</p>
        </Reveal>
        <ol className="path">
          {groups.map((g, i) => {
            const items = topics.filter((t) => t.group === g);
            const done = items.filter((t) => learned[t.id]).length;
            return (
              <Reveal as="li" key={g} delay={(i % 3) * 70}>
                <Link to={`/topic/${(items.find((t) => !learned[t.id]) || items[0]).id}`}>
                  <span className="path-n">{i + 1}</span>
                  <b>{groupName(g)}</b>
                  <small>{done ? `${done} of ${items.length} learned` : `${items.length} ${items.length === 1 ? "topic" : "topics"}`}</small>
                  <progress max={items.length} value={done} aria-label={`${done} of ${items.length} learned in ${groupName(g)}`} />
                </Link>
              </Reveal>
            );
          })}
        </ol>
      </section>

      <footer className="site-foot">
        <p>React Concepts</p>
        <nav aria-label="Footer">
          <Link to="/practice">Practice</Link><Link to="/quiz">Quiz</Link><Link to="/progress">Progress</Link><Link to="/library">Notes</Link>
          <a href="https://react.dev/learn" target="_blank" rel="noreferrer">Official React docs</a>
        </nav>
      </footer>
    </div>
  );
}
