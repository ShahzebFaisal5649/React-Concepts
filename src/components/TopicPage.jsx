import React, { useRef, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import CodeBlock from "./CodeBlock";
import { useProgress } from "../hooks/useProgress";
import NoteCard from "./NoteCard";
import { topics } from "../data/topics";
import { exercises } from "../data/exercises";
import { insights } from "../data/insights";
import { deleteNote, saveNote, setMark, useLearner } from "../store/learner";

// Import all interactive demo components from our pages/topics directory
import {
  ReconciliationDemo,
  VirtualDomDemo,
  SpaDemo,
  WhyReactDemo
} from "../pages/topics/Group1Fundamentals";
import {
  ComponentsDemo,
  HocDemo,
  StatelessStatefulDemo,
  StyledComponentsDemo,
  JsxJsSyntaxDemo,
  JsxJsDifferenceDemo,
  ConditionalRenderingDemo,
  ListsKeysDemo,
  ReactFragmentsDemo,
  JsxRuntimeRafceDemo
} from "../pages/topics/Group2Components";
import {
  ParentChildDemo,
  WhatIsStateDemo,
  WhatIsPropsDemo,
  LiftingStateUpDemo,
  ControlledVsUncontrolledDemo
} from "../pages/topics/Group3DataFlow";
import {
  WhatIsHookDemo,
  TypesOfHooksDemo,
  UseStateDemo,
  UseEffectDemo,
  UseRefDemo,
  UseCallbackDemo,
  UseMemoDemo,
  UseContextDemo
} from "../pages/topics/Group4Hooks";
import {
  LocalStorageDemo,
  SessionStorageDemo,
  CookieStorageDemo,
  StorageDifferencesDemo
} from "../pages/topics/Group5Storage";
import {
  ReactRouterDemo,
  RoutesPublicPrivateDemo,
  LinkVsNavLinkDemo,
  ReactRouterHooksDemo,
  PrivateRouteTimingDemo
} from "../pages/topics/Group6Routing";
import {
  DashboardLayoutDemo
} from "../pages/topics/Group7Layout";
import {
  PreloadDemo,
  PrefetchDemo,
  PreflightRequestDemo,
  PreloadPrefetchPreflightDiffDemo
} from "../pages/topics/Group8Performance";
import {
  FetchApiDemo,
  AxiosApiDemo,
  AxiosVsFetchDemo,
  AxiosFetchPreflightDemo,
  AsyncAwaitDemo,
  ReactQueryDemo,
  FetchErrorCodesDemo
} from "../pages/topics/Group9ApiCalls";
import {
  ComponentLifecycleDemo,
  ReactMemoDemo
} from "../pages/topics/Group10Lifecycle";
import {
  ContextReducerDemo,
  ReduxToolkitDemo,
  ZustandDemo
} from "../pages/topics/Group11StateManagement";
import {
  ControlledFormsDemo,
  ReactHookFormDemo,
  FormValidationDemo
} from "../pages/topics/Group12Forms";
import {
  CssModulesDemo,
  TailwindCssDemo,
  InlineStylesDemo
} from "../pages/topics/Group13StylingOptions";
import {
  LazySuspenseDemo,
  CodeSplittingDemo,
  ViteVsCraDemo,
  EnvVariablesDemo,
  FolderStructureDemo
} from "../pages/topics/Group14PerformanceBuild";
import {
  ReactTestingLibraryDemo,
  JestDemo,
  UnitTestingDemo,
  IntegrationTestingDemo
} from "../pages/topics/Group15Testing";
import {
  ErrorBoundaryDemo,
  PortalsDemo,
  ForwardRefsDemo,
  SsrBasicsDemo
} from "../pages/topics/Group16AdvancedReact";
import {
  WhyNextjsDemo,
  FileRoutingDemo,
  ServerVsClientComponentsDemo,
  SsrSsgDataFetchingDemo,
  ApiRoutesDemo,
  ImageOptimizationDemo,
  VercelDeploymentDemo
} from "../pages/topics/Group17NextjsBasics";

// Map each topic ID to its corresponding interactive demo component
const DEMO_MAP = {
  // Group 1
  "reconciliation": ReconciliationDemo,
  "virtual-vs-real-dom": VirtualDomDemo,
  "spa": SpaDemo,
  "why-react": WhyReactDemo,
  // Group 2
  "react-components": ComponentsDemo,
  "hoc-vs-lower": HocDemo,
  "stateless-vs-stateful": StatelessStatefulDemo,
  "styled-components": StyledComponentsDemo,
  "jsx-vs-js-syntax": JsxJsSyntaxDemo,
  "jsx-vs-js-difference": JsxJsDifferenceDemo,
  "conditional-rendering": ConditionalRenderingDemo,
  "lists-keys": ListsKeysDemo,
  "react-fragments": ReactFragmentsDemo,
  "jsx-runtime-rafce": JsxRuntimeRafceDemo,
  // Group 3
  "communication-parent-child": ParentChildDemo,
  "what-is-state": WhatIsStateDemo,
  "what-is-props": WhatIsPropsDemo,
  "lifting-state-up": LiftingStateUpDemo,
  "controlled-vs-uncontrolled": ControlledVsUncontrolledDemo,
  // Group 4
  "what-is-hook": WhatIsHookDemo,
  "types-of-hooks": TypesOfHooksDemo,
  "usestate-hook": UseStateDemo,
  "useeffect-hook": UseEffectDemo,
  "useref-hook": UseRefDemo,
  "usecallback-hook": UseCallbackDemo,
  "usememo-hook": UseMemoDemo,
  "usecontext-hook": UseContextDemo,
  // Group 5
  "localstorage": LocalStorageDemo,
  "sessionstorage": SessionStorageDemo,
  "cookie-storage": CookieStorageDemo,
  "storage-differences": StorageDifferencesDemo,
  // Group 6
  "react-router-dom": ReactRouterDemo,
  "routes-public-private": RoutesPublicPrivateDemo,
  "link-vs-navlink": LinkVsNavLinkDemo,
  "react-router-hooks": ReactRouterHooksDemo,
  "private-route-auth-timing": PrivateRouteTimingDemo,
  // Group 7
  "dashboard-layout": DashboardLayoutDemo,
  // Group 8
  "preload": PreloadDemo,
  "prefetch": PrefetchDemo,
  "preflight-request": PreflightRequestDemo,
  "preload-prefetch-preflight-diff": PreloadPrefetchPreflightDiffDemo,
  // Group 9
  "fetch-api": FetchApiDemo,
  "axios-api": AxiosApiDemo,
  "axios-vs-fetch": AxiosVsFetchDemo,
  "axios-fetch-preflight": AxiosFetchPreflightDemo,
  "async-await-react": AsyncAwaitDemo,
  "react-query": ReactQueryDemo,
  "fetch-error-codes": FetchErrorCodesDemo,
  // Group 10
  "component-lifecycle": ComponentLifecycleDemo,
  "react-memo": ReactMemoDemo,
  // Group 11
  "context-reducer": ContextReducerDemo,
  "redux-toolkit": ReduxToolkitDemo,
  "zustand": ZustandDemo,
  // Group 12
  "controlled-forms": ControlledFormsDemo,
  "react-hook-form": ReactHookFormDemo,
  "form-validation": FormValidationDemo,
  // Group 13
  "css-modules": CssModulesDemo,
  "tailwind-css": TailwindCssDemo,
  "inline-styles": InlineStylesDemo,
  // Group 14
  "lazy-suspense": LazySuspenseDemo,
  "code-splitting": CodeSplittingDemo,
  "vite-vs-cra": ViteVsCraDemo,
  "env-variables": EnvVariablesDemo,
  "folder-structure": FolderStructureDemo,
  // Group 15
  "react-testing-library": ReactTestingLibraryDemo,
  "jest-testing": JestDemo,
  "unit-testing": UnitTestingDemo,
  "integration-testing": IntegrationTestingDemo,
  // Group 16
  "error-boundaries": ErrorBoundaryDemo,
  "portals": PortalsDemo,
  "forward-refs": ForwardRefsDemo,
  "ssr-basics": SsrBasicsDemo,
  // Group 17
  "why-nextjs": WhyNextjsDemo,
  "file-routing": FileRoutingDemo,
  "server-vs-client-components": ServerVsClientComponentsDemo,
  "ssr-ssg-data-fetching": SsrSsgDataFetchingDemo,
  "api-routes": ApiRoutesDemo,
  "image-optimization": ImageOptimizationDemo,
  "vercel-deployment": VercelDeploymentDemo
};

// ============================================================================
// HIGHER ORDER COMPONENT (HOC)
// ============================================================================
// A Higher Order Component is a function that wraps a component and returns a new one.
// We wrap our main TopicPage with this withLogger function.
function withLogger(WrappedComponent) {
  return function LoggedComponent(props) {
    // This logs inside the browser console whenever the wrapped page mounts.
    useEffect(() => {
      console.log(`[HOC Log] Topic content wrapped with withLogger HOC has mounted!`);
    }, []); // Runs only when component first mounts

    // Return the original component, passing all props through
    return <WrappedComponent {...props} />;
  };
}

// Lesson text marks code with backticks: show those parts as code.
const rich = (text) => text.split("`").map((part, i) => (i % 2 ? <code className="inline" key={i}>{part}</code> : part));

// ============================================================================
// NOTES FOR ONE TOPIC
// ============================================================================
function TopicNotes({ topic }) {
  const notes = useLearner((s) => s.data.notes);
  const user = useLearner((s) => s.user);
  const [body, setBody] = useState("");
  const mine = Object.values(notes).filter((n) => n.topicId === topic.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <section className="topic-section" id="notes" aria-label="Your notes on this topic">
      <h3>Your notes</h3>
      <form className="note-form" onSubmit={(e) => { e.preventDefault(); if (body.trim()) { saveNote({ topicId: topic.id, body }); setBody(""); } }}>
        <textarea rows="2" maxLength="4000" aria-label="New note" placeholder="Write it in your own words" value={body} onChange={(e) => setBody(e.target.value)} />
        <button className="btn small" disabled={!body.trim()}>Save note</button>
        <small>{user ? "Saved in your account." : "Saved on this device."}</small>
      </form>
      {mine.length > 0 && <ul className="note-grid">{mine.map((n) => <NoteCard key={n.id} note={n} title={topic.title} onSave={saveNote} onDelete={deleteNote} />)}</ul>}
    </section>
  );
}

// The answer stays hidden until the reader has had a go.
function Interview({ question, answer }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="topic-section interview">
      <h3>Interview question</h3>
      <p>{question}</p>
      {shown ? <p className="answer">{answer}</p> : <button className="btn small ghost" onClick={() => setShown(true)}>Show an answer</button>}
    </div>
  );
}

// ============================================================================
// MAIN TOPIC PAGE COMPONENT
// ============================================================================
function RawTopicPage() {
  // The id comes from the URL, e.g. /topic/usestate-hook
  const { id } = useParams();
  const topic = topics.find((t) => t.id === id);

  // A ref remembers the previous topic. Changing a ref does not re-render.
  const prevTopicRef = useRef(null);
  const [prevTopic, setPrevTopic] = useState(null);
  const [learned, toggleLearned] = useProgress();
  const bookmarked = useLearner((s) => !!s.data.bookmark[id]);

  useEffect(() => {
    if (prevTopicRef.current && prevTopicRef.current !== topic) setPrevTopic(prevTopicRef.current);
    prevTopicRef.current = topic;
  }, [topic]);

  if (!topic) {
    return (
      <div className="page empty">
        <h1>Topic not found</h1>
        <p>There is no topic called “{id}”. Choose one from the list.</p>
        <Link to="/" className="btn">Go home</Link>
      </div>
    );
  }

  const DemoComponent = DEMO_MAP[topic.id];
  const [mistake, question, answer] = insights[topic.id];
  const practice = exercises.find((e) => e.topicId === topic.id);
  const words = `${topic.summary} ${topic.howItWorks} ${topic.realLife} ${topic.howThisAppUsesIt}`.split(/\s+/).length;
  const jump = (target) => document.getElementById(target)?.scrollIntoView({ behavior: "smooth" });

  return (
    <article className="topic-page-content">
      <p className="topic-group-badge">{topic.group.replace("Group", "Part").replace(" —", ",")}</p>
      <h1>{topic.title}</h1>
      <p className="meta">About {Math.max(1, Math.round(words / 180))} min read, {topics.indexOf(topic) + 1} of {topics.length}</p>
      <div className="topic-actions">
        <button className={`btn small ${learned.includes(topic.id) ? "done" : ""}`} aria-pressed={learned.includes(topic.id)} onClick={() => toggleLearned(topic.id)}>
          {learned.includes(topic.id) ? "Learned" : "Mark as learned"}
        </button>
        <button className="btn small ghost" aria-pressed={bookmarked} onClick={() => setMark("bookmark", topic.id)}>{bookmarked ? "Bookmarked" : "Bookmark"}</button>
        {DemoComponent && <button className="btn small ghost" onClick={() => jump("try")}>Try it</button>}
        <button className="btn small ghost" onClick={() => jump("notes")}>Notes</button>
        {practice && <Link className="btn small amber" to={`/practice/${practice.id}`}>Practise this</Link>}
      </div>

      <p className="summary-box">{rich(topic.summary)}</p>

      <div className="topic-section">
        <h3>How it works</h3>
        <div className="explain-text">
          {topic.howItWorks.split("\n").map((para, index) => <p key={index}>{rich(para)}</p>)}
        </div>
      </div>

      <div className="topic-section aside">
        <h3>Real-life analogy</h3>
        <p>{rich(topic.realLife)}</p>
      </div>

      <div className="topic-section">
        <h3>Code</h3>
        <CodeBlock code={topic.codeExample} />
      </div>

      <div className="topic-section pitfall">
        <h3>Common mistake</h3>
        <p>{mistake}</p>
      </div>

      <div className="topic-section aside">
        <h3>In this app</h3>
        <p>{rich(topic.howThisAppUsesIt)}</p>
      </div>

      {DemoComponent && (
        <div className="topic-section demo-panel" id="try">
          <h3>Try it here</h3>
          <p className="try-note"><b>What to check:</b> {rich(topic.outcomeToCheck)}</p>
          <DemoComponent key={topic.id} />
        </div>
      )}

      <Interview key={`q-${topic.id}`} question={question} answer={answer} />
      <TopicNotes key={`n-${topic.id}`} topic={topic} />

      <nav className="pager" aria-label="Previous and next topic">
        {[-1, 1].map((step) => {
          const other = topics[topics.indexOf(topic) + step];
          return other ? <Link key={step} to={`/topic/${other.id}`}><small>{step < 0 ? "Previous" : "Next"}</small>{other.title}</Link> : <span key={step} />;
        })}
      </nav>

      {prevTopic && <p className="meta">You were just reading <Link to={`/topic/${prevTopic.id}`}>{prevTopic.title}</Link>.</p>}
    </article>
  );
}

// Wrap the page with the higher-order logger before exporting it.
const TopicPage = withLogger(RawTopicPage);
export default TopicPage;
