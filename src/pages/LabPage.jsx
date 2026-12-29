import { Link } from "react-router-dom";
import RenderLab from "../lab/RenderLab";

export default function LabPage() {
  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Render lab: what re-renders?</h1>
        <p>A model of React’s rule: a component renders when its state changes, when its parent renders, or when a context it reads changes. React.memo skips the second only while props stay the same.</p>
      </header>
      <RenderLab />
      <section className="lab-guide">
        <h2>Things to try</h2>
        <ol>
          <li><b>Set state in App.</b> Everything renders. Then press “Memo every child” and do it again.</li>
          <li><b>Tick “new fn prop” on Sidebar</b> with memo still on. An inline function is a new value each time, so memo no longer helps.</li>
          <li><b>Change theme context.</b> Consumers render even behind memo.</li>
          <li><b>Work through the challenges.</b> Each is ticked off the moment the tree does what it asks.</li>
        </ol>
        <p>Related: <Link to="/topic/react-memo">React.memo</Link>, <Link to="/topic/usecallback-hook">useCallback</Link>, <Link to="/practice/memo-child">the memo exercise</Link>.</p>
      </section>
    </div>
  );
}
