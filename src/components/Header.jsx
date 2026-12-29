import React, { useRef, useEffect, useContext, useState, useCallback } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ThemeContext } from "../context/ThemeContext";
import { UserContext } from "../context/UserContext";

export const NAV = [
  ["/topic/reconciliation", "Topics"], ["/practice", "Practice"], ["/playground", "Playground"], ["/lab", "Render lab"],
  ["/quiz", "Quiz"], ["/review", "Review"], ["/plan", "Plan"], ["/progress", "Progress"], ["/library", "Notes"],
];

// This header sits at the very top. React.memo means it renders again only when its props or the
// contexts it reads change, which is why the counter below stays still while you move between topics.
export const Header = React.memo(function Header({ onSearchChange, onMenuToggle, onPalette, withSidebar }) {
  // 1. Theme from context.
  const { theme, toggleTheme } = useContext(ThemeContext);
  // 2. The signed-in account from context.
  const { user, loading } = useContext(UserContext);

  // 3. Render counter. Updating a ref does not cause a render, so counting here cannot loop.
  const renderCount = useRef(0);
  renderCount.current = renderCount.current + 1;

  // 4. The search box value survives a reload through sessionStorage.
  const [searchVal, setSearchVal] = useState(() => sessionStorage.getItem("search_query") || "");

  // 5. Ref used to focus the box when "/" is pressed.
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey) return;
      const active = document.activeElement;
      if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable)) return;
      event.preventDefault();
      if (searchInputRef.current?.offsetParent) searchInputRef.current.focus();
      else onPalette();
    };
    window.addEventListener("keydown", handleKeyDown);
    // Cleanup removes the listener when the component unmounts.
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onPalette]);

  const { pathname } = useLocation();
  const nav = useRef(null);
  useEffect(() => {
    const link = nav.current?.querySelector(".active");
    if (link) nav.current.scrollLeft = link.offsetLeft - (nav.current.clientWidth - link.offsetWidth) / 2;
  }, [pathname]);

  const handleInputChange = useCallback((event) => {
    const newVal = event.target.value;
    setSearchVal(newVal);
    sessionStorage.setItem("search_query", newVal);
    onSearchChange(newVal);
  }, [onSearchChange]);

  return (
    <header className="app-header">
      {withSidebar && <button className="menu-btn" onClick={onMenuToggle} aria-label="Show topic list">Topics</button>}
      <Link to="/" className="brand">
        <svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" /><path d="M10 8h8a5 5 0 0 1 1 10l4 6h-4l-4-6h-1v6h-4zm4 3v4h4a2 2 0 0 0 0-4z" /></svg>
        <span>React Concepts</span>
      </Link>

      <div className="header-tools">
        {withSidebar && (
          <>
            <span className="render-badge" title="How many times this header has rendered">Header renders <b>{renderCount.current}</b></span>
            <input
              id="search-topics" name="search-topics" ref={searchInputRef} type="search" className="search-input"
              placeholder="Filter topics" aria-label="Filter the topic list" value={searchVal} onChange={handleInputChange}
            />
          </>
        )}
        <button className="tool-btn palette-btn" onClick={onPalette} aria-label="Search everything (Ctrl K)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
          <kbd>Ctrl K</kbd>
        </button>
        <button className="tool-btn" onClick={toggleTheme} aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {theme === "light"
              ? <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5z" />
              : <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></>}
          </svg>
        </button>
        {!loading && (user
          ? <Link to="/settings" className="account-chip" aria-label={`Account settings for ${user.name}`}><i>{user.name[0].toUpperCase()}</i><span>{user.name.split(" ")[0]}</span></Link>
          : <Link to="/login" className="btn small login-btn">Sign in</Link>)}
      </div>
      <nav className="top-nav" aria-label="Main" ref={nav}>
        {NAV.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive || (label === "Topics" && pathname.startsWith("/topic/")) ? "active" : "")}>{label}</NavLink>)}
      </nav>
    </header>
  );
});

export default Header;
