import { Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { topics } from "../data/topics";
import { exercises } from "../data/exercises";
import { questions } from "../data/questions";
import { useLearner } from "../store/learner";
import Scene3D from "../components/Scene3D";
import Reveal, { CountUp } from "../components/Reveal";
import CodeBlock from "../components/CodeBlock";

const loadHero = () => import("../three/heroScene");
const loadShelf = () => import("../three/shelfScene");
const groups = [...new Set(topics.map((t) => t.group))];
const groupName = (g) => g.split("— ")[1] || g;
const TOOLS = [
  ["/playground", "Playground", "Write any component, watch its console, save it and send it as a link."],
  ["/review", "Review cards", "Interview questions and the quiz answers you missed, returning on a schedule."],
  ["/plan", "Study plan", "Pick parts and days, get a dated plan and add it to your calendar."],
  ["/sheet", "Revision sheet", "The parts you choose, with mistakes, answers and your notes, ready to print."],
];

export default function HomePage({ lastTopicId }) {
  const learned = useLearner((s) => s.data.learned);
  const last = topics.find((t) => t.id === lastTopicId) || topics[0];
  const count = Object.keys(learned).length;
  const [step, setStep] = useState({ trigger: "Sidebar", size: 3, total: 10 });
  const [book, setBook] = useState(null);
  const navigate = useNavigate();
  const shelf = useMemo(() => groups.map((g) => ({ name: groupName(g), items: topics.filter((t) => t.group === g).map((t) => ({ id: t.id, title: t.title, done: !!learned[t.id] })) })), [learned]);

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Learn React by <em>watching it work.</em></h1>
          <p>{topics.length} topics that explain, show the code and let you try it. Write components in the browser, have them checked, and see exactly what re-renders.</p>
          <div className="actions">
            <Link className="btn amber" to={`/topic/${last.id}`}>{count || lastTopicId !== "reconciliation" ? "Continue reading" : "Start with topic one"}</Link>
            <Link className="btn line" to="/playground">Open the playground</Link>
          </div>
          <p className="hero-note">{count ? <>You have learned <b>{count}</b> of {topics.length}.</> : "No account needed. Sign in only if you want it on every device."}</p>
        </div>
        <figure className="hero-stage">
          <Scene3D
            load={loadHero} onEvent={setStep}
            label="A component tree built on a desk: blocks joined by cables. When one changes state, it and its children lift and light up, except the ones under a glass memo cover."
            fallback={<p>When state changes, React renders that component and its children again, skipping memoised ones whose props are unchanged.</p>}
          />
          <figcaption aria-live="off">
            <p><code>{step.trigger}</code> changed state: <b>{step.size} of {step.total}</b> components render. Glass covers are <code>React.memo</code>.</p>
            <p>Click any block to change its state yourself.</p>
          </figcaption>
        </figure>
      </section>

      <Reveal as="section" className="band">
        <dl className="figures panel">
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
        <Reveal delay={120} className="code-preview panel">
          <CodeBlock code={exercises[1].solution} />
          <ul className="checks">
            {exercises[1].checks.map((c) => <li key={c.label} className="pass">{c.label}</li>)}
          </ul>
        </Reveal>
      </section>

      <Reveal as="section" className="band split">
        <div>
          <h2>Practise between reading</h2>
          <p>Reading a topic is the start. These bring it back until it sticks.</p>
        </div>
        <ul className="row-list panel">
          {TOOLS.map(([to, title, text]) => <li key={to}><Link to={to}><b>{title}</b><span className="wrap">{text}</span></Link></li>)}
        </ul>
      </Reveal>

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
          <h2>A shelf you fill</h2>
          <p>Seventeen parts, {topics.length} topics. Each book turns apricot when you mark its topic learned.</p>
        </Reveal>
        <div className="shelf">
          <Scene3D
            className="shelf-stage" load={loadShelf} data={shelf}
            onEvent={(e) => (e.type === "open" ? navigate(`/topic/${e.info.id}`) : setBook(e.info || null))}
            label="A bookshelf with one book per topic. The list of parts below leads to the same topics."
            fallback={<p>The 3D shelf needs WebGL. Use the list of parts below.</p>}
          />
          <p aria-live="polite">{book ? <><b>{book.title}</b> Part {book.group + 1}, {book.name}. Click to open it.</> : "Point at a book to read its title, click to open it."}</p>
        </div>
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
        <p>React Concepts <small>Studio lighting, wood, models and textures: Poly Haven, CC0.</small></p>
        <nav aria-label="Footer">
          <Link to="/practice">Practice</Link><Link to="/playground">Playground</Link><Link to="/sheet">Revision sheet</Link><Link to="/quiz">Quiz</Link><Link to="/progress">Progress</Link><Link to="/library">Notes</Link>
          <a href="https://react.dev/learn" target="_blank" rel="noreferrer">Official React docs</a>
        </nav>
      </footer>
    </div>
  );
}
