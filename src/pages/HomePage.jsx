import { Link } from "react-router-dom";
import { topics } from "../data/topics";
import { useProgress } from "../hooks/useProgress";
import RenderLab from "../lab/RenderLab";

export default function HomePage({ lastTopicId }) {
  const [learned] = useProgress();
  const last = topics.find((t) => t.id === lastTopicId) || topics[0];
  const groups = [...new Set(topics.map((t) => t.group))];

  return (
    <div className="home">
      <h1>Learn React by watching it work.</h1>
      <p className="lede">{topics.length} topics with an explanation, an example, and a demo you can click.</p>
      <div className="home-actions">
        <Link className="demo-btn" to={`/topic/${last.id}`}>Continue: {last.title}</Link>
        <Link className="ghost-btn" to="/quiz">Test yourself</Link>
      </div>
      <RenderLab />
      <h2>Your progress: {learned.length} of {topics.length}</h2>
      <ul className="group-list">
        {groups.map((g) => {
          const items = topics.filter((t) => t.group === g);
          const done = items.filter((t) => learned.includes(t.id)).length;
          return (
            <li key={g}>
              <Link to={`/topic/${(items.find((t) => !learned.includes(t.id)) || items[0]).id}`}>{g.split("— ")[1] || g}</Link>
              <progress max={items.length} value={done} aria-label={`${done} of ${items.length} learned`} />
              <span>{done}/{items.length}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
