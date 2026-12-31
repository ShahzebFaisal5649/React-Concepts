import { useState, useMemo, useCallback, useContext, useEffect, lazy, Suspense } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { topics } from "./data/topics";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { ThemeContext } from "./context/ThemeContext";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import CommandPalette from "./components/CommandPalette";
import Toasts from "./components/Toasts";
import PrivateRoute from "./components/PrivateRoute";

// Code splitting: each page is downloaded the first time it is visited.
const HomePage = lazy(() => import("./pages/HomePage"));
const TopicPage = lazy(() => import("./components/TopicPage"));
const PracticePage = lazy(() => import("./pages/PracticePage"));
const ExercisePage = lazy(() => import("./pages/ExercisePage"));
const LabPage = lazy(() => import("./pages/LabPage"));
const QuizPage = lazy(() => import("./pages/QuizPage"));
const ProgressPage = lazy(() => import("./pages/ProgressPage"));
const LibraryPage = lazy(() => import("./pages/LibraryPage"));
const PlaygroundPage = lazy(() => import("./pages/PlaygroundPage"));
const ReviewPage = lazy(() => import("./pages/ReviewPage"));
const PlanPage = lazy(() => import("./pages/PlanPage"));
const SheetPage = lazy(() => import("./pages/SheetPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

const TITLES = { practice: "Practice", lab: "Render lab", quiz: "Quiz", progress: "Progress", library: "Notes", playground: "Playground", review: "Review", plan: "Study plan", sheet: "Revision sheet", login: "Sign in", reset: "New password", signup: "Create account", settings: "Account" };

// The persistent frame: header, the topic sidebar on topic pages, and the Outlet for the page.
function Layout({ filteredTopics, onTopicSelect, setSearchQuery }) {
  const { theme } = useContext(ThemeContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const { pathname } = useLocation();
  const toggleMenu = useCallback(() => setMenuOpen((open) => !open), []);
  const openPalette = useCallback(() => setPalette(true), []);
  const closePalette = useCallback(() => setPalette(false), []);
  const [, section, id] = pathname.split("/");
  const withSidebar = section === "topic";

  // A new page starts at the top, with the mobile topic list closed.
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
    const name = section === "topic" ? topics.find((t) => t.id === id)?.title : TITLES[section];
    document.title = name ? `${name} | React Concepts` : "React Concepts: learn React by watching it work";
  }, [pathname, section, id]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`app-container ${theme}-theme ${menuOpen ? "menu-open" : ""} ${withSidebar ? "with-sidebar" : ""}`}>
      <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.getElementById("content").focus(); }}>Skip to content</a>
      <Header onSearchChange={setSearchQuery} onMenuToggle={toggleMenu} onPalette={openPalette} withSidebar={withSidebar} />

      <div className="app-body">
        {/* Memoised: it does not re-render when you switch topics. */}
        {withSidebar && <Sidebar topics={filteredTopics} onTopicSelect={onTopicSelect} />}
        {menuOpen && <button className="scrim" aria-label="Close topic list" onClick={toggleMenu} />}

        <main className="main-content" id="content" tabIndex={-1}>
          <div className="route" key={section === "playground" ? section : pathname}>
            <Suspense fallback={<div className="page skeleton" aria-busy="true"><span /><span /><span /></div>}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      <CommandPalette open={palette} onClose={closePalette} />
      <Toasts />
    </div>
  );
}

export function App() {
  // Last visited topic, kept by our own useLocalStorage hook.
  const [lastVisitedTopic, setLastVisitedTopic] = useLocalStorage("last_topic_id", "reconciliation");

  // Search query from the header, used to filter the sidebar. Starts from the saved value.
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem("search_query") || "");

  // useCallback keeps this stable so the memoised Sidebar does not re-render on every page change.
  const handleTopicSelect = useCallback((topicId) => setLastVisitedTopic(topicId), [setLastVisitedTopic]);

  // useMemo: filtering runs only when the query changes, not on theme switches or clicks.
  const filteredTopics = useMemo(() => {
    console.log("useMemo: Filtering topics list based on query: ", searchQuery);
    const q = searchQuery.toLowerCase();
    return topics.filter((t) => [t.title, t.summary, t.group].some((text) => text.toLowerCase().includes(q)));
  }, [searchQuery]);

  return (
    <Routes>
      <Route path="/" element={<Layout filteredTopics={filteredTopics} onTopicSelect={handleTopicSelect} setSearchQuery={setSearchQuery} />}>
        <Route index element={<HomePage lastTopicId={lastVisitedTopic} />} />
        <Route path="topic/:id" element={<TopicPage />} />
        <Route path="practice" element={<PracticePage />} />
        <Route path="practice/:id" element={<ExercisePage />} />
        <Route path="lab" element={<LabPage />} />
        <Route path="playground" element={<PlaygroundPage />} />
        <Route path="playground/:id" element={<PlaygroundPage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="plan" element={<PlanPage />} />
        <Route path="sheet" element={<SheetPage />} />
        <Route path="quiz" element={<QuizPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="notes" element={<Navigate to="/library" replace />} />
        <Route path="login" element={<AuthPage mode="signin" />} />
        <Route path="signup" element={<AuthPage mode="signup" />} />
        <Route path="reset" element={<AuthPage key="reset" mode="reset" />} />

        {/* Private route: needs an account */}
        <Route element={<PrivateRoute />}>
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
