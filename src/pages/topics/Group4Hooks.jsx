import React, { useState, useEffect, useRef, useCallback, useMemo, useContext } from "react";
import { ThemeContext } from "../../context/ThemeContext";
import { UserContext } from "../../context/UserContext";

// ==========================================
// 1. What is Hook Demo (Rules of Hooks)
// ==========================================

// A simple ErrorBoundary to catch errors from a conditionally-called hook
class HookRuleErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ marginTop: "15px", backgroundColor: "var(--bad-bg)", border: "2px solid var(--bad-solid)", padding: "12px", borderRadius: "8px", color: "var(--bad)" }}>
          <h4 style={{ margin: "0 0 6px" }}>React Error: Rendered more hooks than during the previous render.</h4>
          <p style={{ fontSize: "12px", margin: "0 0 6px" }}>
            <strong>Actual React Error caught:</strong> <code>{this.state.errorMessage}</code>
          </p>
          <p style={{ fontSize: "12px", margin: 0 }}>
            <strong>Why did this happen?</strong> React relies on the <em>order</em> in which Hooks are called each render.
            By placing <code>useState</code> inside an <code>if</code> block, it ran on the first render but not the second.
            React's internal index became misaligned and it threw this error.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

// This component INTENTIONALLY breaks the Rules of Hooks:
// It calls useState conditionally, which causes React to crash.
function BrokenHookComponent({ shouldViolate }) {
  // Hook 1 — always runs
  const [normalCount] = useState(0);

  // Hook 2 — only runs when shouldViolate is true
  // This breaks the rule: hooks must be called in the same order every render.
  if (shouldViolate) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [conditionalVal] = useState("VIOLATION");
    return <div style={{ color: "var(--bad)", fontFamily: "monospace", fontSize: "12px" }}>Rendering with violation: {conditionalVal} (count was {normalCount})</div>;
  }

  return <div style={{ color: "var(--ok-solid)", fontFamily: "monospace", fontSize: "12px" }}>Rendering normally (count = {normalCount})</div>;
}

export function WhatIsHookDemo() {
  const [showViolation, setShowViolation] = useState(false);
  // We use a key to remount the ErrorBoundary so errors can be reset
  const [boundaryKey, setBoundaryKey] = useState(0);

  const triggerViolation = () => {
    setBoundaryKey(k => k + 1); // fresh ErrorBoundary
    setShowViolation(true);
  };

  const resetDemo = () => {
    setShowViolation(false);
    setBoundaryKey(k => k + 1);
  };

  return (
    <div className="demo-box">
      <p>React hooks cannot be called inside if-statements. Click the button to intentionally break this rule and see the <strong>real React error</strong> it throws:</p>

      <div className="flex-row" style={{ gap: "8px" }}>
        <button 
          className="demo-btn"
          onClick={triggerViolation}
          disabled={showViolation}
          style={{ backgroundColor: showViolation ? "var(--neutral-solid)" : "var(--bad-solid)" }}
        >
          Trigger Hook Rule Violation
        </button>
        <button 
          className="demo-btn"
          onClick={resetDemo}
          style={{ backgroundColor: "var(--ok-solid)" }}
        >
          Reset Demo
        </button>
      </div>

      <div style={{ marginTop: "14px", padding: "10px", backgroundColor: "var(--tint)", borderRadius: "6px", fontSize: "12px", fontFamily: "monospace" }}>
        <strong>What happens:</strong><br />
        1st render: <code>useState(0)</code> runs → index 0. Then <code>if(true)</code> → <code>useState("VIOLATION")</code> runs → index 1.<br />
        2nd render (after state update): <code>useState(0)</code> runs → index 0. Then <code>if(false)</code> → the 2nd hook is skipped!<br />
        React sees fewer hooks than expected → <strong>crashes with an error ↓</strong>
      </div>

      <HookRuleErrorBoundary key={boundaryKey}>
        <BrokenHookComponent shouldViolate={showViolation} />
      </HookRuleErrorBoundary>
    </div>
  );
}

// ==========================================
// 2. Types of Hooks Demo
// ==========================================
export function TypesOfHooksDemo() {
  return (
    <div className="demo-box">
      <p>Here is a map of the Hooks used in this React Learning Application:</p>
      <table className="demo-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid var(--border-color)", textAlign: "left" }}>
            <th style={{ padding: "8px" }}>Hook Name</th>
            <th style={{ padding: "8px" }}>Usage in this App</th>
            <th style={{ padding: "8px" }}>File Path</th>
          </tr>
        </thead>
        <tbody>
          <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
            <td style={{ padding: "8px" }}><strong>useState</strong></td>
            <td style={{ padding: "8px" }}>Tracks active topic, search filter inputs, note creations</td>
            <td style={{ padding: "8px" }}><code>src/App.jsx</code>, <code>src/components/Header.jsx</code></td>
          </tr>
          <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
            <td style={{ padding: "8px" }}><strong>useEffect</strong></td>
            <td style={{ padding: "8px" }}>Fetches user profiles, hooks page titles, handles keyboard listeners</td>
            <td style={{ padding: "8px" }}><code>src/context/UserContext.jsx</code>, <code>src/components/TopicPage.jsx</code></td>
          </tr>
          <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
            <td style={{ padding: "8px" }}><strong>useRef</strong></td>
            <td style={{ padding: "8px" }}>Tracks header render counters, holds previous topic name, focuses search</td>
            <td style={{ padding: "8px" }}><code>src/components/Header.jsx</code>, <code>src/components/TopicPage.jsx</code></td>
          </tr>
          <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
            <td style={{ padding: "8px" }}><strong>useCallback</strong></td>
            <td style={{ padding: "8px" }}>Memoizes topic selection handler to prevent sidebar from re-rendering</td>
            <td style={{ padding: "8px" }}><code>src/App.jsx</code></td>
          </tr>
          <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
            <td style={{ padding: "8px" }}><strong>useMemo</strong></td>
            <td style={{ padding: "8px" }}>Caches the filtered topics array calculation based on search query</td>
            <td style={{ padding: "8px" }}><code>src/App.jsx</code></td>
          </tr>
          <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
            <td style={{ padding: "8px" }}><strong>useContext</strong></td>
            <td style={{ padding: "8px" }}>Provides global styling theme and the signed-in account</td>
            <td style={{ padding: "8px" }}><code>src/context/ThemeContext.jsx</code>, <code>src/context/UserContext.jsx</code></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ==========================================
// 3. useState Demo
// ==========================================
export function UseStateDemo() {
  const [count, setCount] = useState(0);

  return (
    <div className="demo-box" style={{ textAlign: "center" }}>
      <h3 style={{ fontSize: "28px", margin: "10px 0" }}>{count}</h3>
      <div className="flex-row" style={{ justifyContent: "center" }}>
        <button className="demo-btn" onClick={() => setCount(count - 1)}>Decrease</button>
        <button className="demo-btn" onClick={() => setCount(0)}>Reset</button>
        <button className="demo-btn" onClick={() => setCount(count + 1)}>Increase</button>
      </div>
    </div>
  );
}

// ==========================================
// 4. useEffect Demo
// ==========================================
export function UseEffectDemo() {
  const [activeTab, setActiveTab] = useState("Home");
  const [titleLog, setTitleLog] = useState("");

  // Side Effect 1: interval timer
  const [timerOn, setTimerOn] = useState(false);
  const [seconds, setSeconds] = useState(0);

  // Side Effect 2: window resize listener
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [listeningResize, setListeningResize] = useState(false);

  // Side Effect 3: stale closure demo
  const [frozenCount, setFrozenCount] = useState(0);
  const [staleMsg, setStaleMsg] = useState("No check done yet.");
  const [liveCount, setLiveCount] = useState(0);

  // ---- Effect 1: Update browser tab title based on local tab state changes ----
  useEffect(() => {
    document.title = `React Concepts - Tab: ${activeTab}`;
    setTitleLog(`Updated browser title to: "React Concepts - Tab: ${activeTab}"`);
  }, [activeTab]); // Runs every time activeTab changes

  // ---- Effect 2: Start/stop an interval timer — shows cleanup ----
  useEffect(() => {
    // Only run the interval when timerOn is true
    if (!timerOn) return;

    // setInterval is a side effect — it lives OUTSIDE React
    const intervalId = setInterval(() => {
      // Use functional update so we always get the latest seconds value
      setSeconds(prev => prev + 1);
    }, 1000);

    // Cleanup: when timerOn becomes false or component unmounts,
    // we MUST clear the interval or it keeps running forever in the background!
    return () => {
      clearInterval(intervalId);
    };
  }, [timerOn]); // Re-run this effect only when timerOn changes

  // ---- Effect 3: Listen to window resize — shows event listener cleanup ----
  useEffect(() => {
    if (!listeningResize) return;

    // Define the handler function
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    // Attach to window
    window.addEventListener("resize", handleResize);

    // Cleanup: remove listener when we stop listening or unmount
    // Without this, every time this effect runs you add ANOTHER listener!
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [listeningResize]); // Re-run when listeningResize toggles

  // ---- Effect 4: Stale closure — missing dependency pitfall ----
  // This useEffect intentionally has an empty dependency array [],
  // so it captures frozenCount at its INITIAL value (0).
  // Even if frozenCount changes, the closure inside sees the old value.
  useEffect(() => {
    const intervalId = setInterval(() => {
      // frozenCount here is STALE — it will always be 0!
      // because we captured it at mount time and never re-subscribed.
      setStaleMsg(`Stale effect sees frozenCount = ${frozenCount} (always shows initial value!)`);
    }, 1500);

    return () => clearInterval(intervalId);
  }, []); // ← Missing frozenCount in deps — this is the bug!

  return (
    <div className="demo-box">

      {/* ---------- Demo A: Browser Tab Title ---------- */}
      <h5 style={{ marginBottom: "8px", borderBottom: "1px solid var(--border-color)", paddingBottom: "6px" }}>
        Side Effect: Updating the Browser Tab Title
      </h5>
      <p>Switching tabs below triggers a <code>useEffect</code> that updates your browser's page title:</p>
      
      <div className="flex-row" style={{ marginBottom: "12px" }}>
        {["Home", "Dashboard", "Settings"].map(tab => (
          <button
            key={tab}
            className="demo-btn"
            style={{ backgroundColor: activeTab === tab ? "var(--primary-color)" : "" }}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="sim-log-box" style={{ padding: "8px", backgroundColor: "var(--tint)", borderRadius: "4px", fontSize: "12px", fontFamily: "monospace", marginBottom: "20px" }}>
        Effect Log: {titleLog}
      </div>

      <p className="demo-instruction">
        <strong>Observe:</strong> Look at your actual browser tab at the top of the window — the title changes live!
      </p>

      {/* ---------- Demo B: Interval Timer with Cleanup ---------- */}
      <h5 style={{ margin: "20px 0 8px", borderBottom: "1px solid var(--border-color)", paddingBottom: "6px" }}>
        Side Effect: setInterval Timer — with Cleanup
      </h5>
      <p>
        Starting a timer is a side effect. If we forget to clean it up, it <strong>keeps ticking in the background</strong> even
        after the component is gone. The <code>return () =&gt; clearInterval(id)</code> inside <code>useEffect</code> is the cleanup.
      </p>

      <div className="flex-row" style={{ alignItems: "center", gap: "15px", marginBottom: "10px" }}>
        <button
          className="demo-btn"
          style={{ backgroundColor: timerOn ? "var(--bad-solid)" : "var(--ok-solid)" }}
          onClick={() => setTimerOn(prev => !prev)}
        >
          {timerOn ? "Stop Timer (runs cleanup)" : "Start Timer (registers interval)"}
        </button>
        <button className="demo-btn" style={{ backgroundColor: "var(--neutral-solid)" }} onClick={() => setSeconds(0)}>
          Reset
        </button>
        <div className="sim-log-box" style={{ padding: "8px 14px", fontFamily: "monospace", fontSize: "14px", fontWeight: "bold", minWidth: "90px", textAlign: "center" }}>
          {seconds}s
        </div>
      </div>

      <div style={{ backgroundColor: "var(--tint)", borderRadius: "6px", padding: "10px", fontSize: "12px", fontFamily: "monospace", marginBottom: "20px" }}>
        <div>Status: <strong style={{ color: timerOn ? "var(--ok-solid)" : "var(--bad-solid)" }}>{timerOn ? "Interval RUNNING" : "Interval CLEARED (cleanup ran)"}</strong></div>
      </div>

      {/* ---------- Demo C: Window Resize Listener with Cleanup ---------- */}
      <h5 style={{ margin: "20px 0 8px", borderBottom: "1px solid var(--border-color)", paddingBottom: "6px" }}>
        🅲 Side Effect: Window Resize Listener — with Cleanup
      </h5>
      <p>
        Adding a global event listener (<code>window.addEventListener</code>) is another classic side effect.
        Without cleanup, every render adds <em>another</em> duplicate listener, leaking memory.
      </p>

      <div className="flex-row" style={{ alignItems: "center", gap: "15px", marginBottom: "10px" }}>
        <button
          className="demo-btn"
          style={{ backgroundColor: listeningResize ? "var(--bad-solid)" : "var(--info-solid)" }}
          onClick={() => setListeningResize(prev => !prev)}
        >
          {listeningResize ? "Remove Listener (cleanup)" : "Add Resize Listener"}
        </button>
        <div className="sim-log-box" style={{ padding: "8px 14px", fontFamily: "monospace", fontSize: "13px", minWidth: "160px", textAlign: "center" }}>
          Window Width: <strong>{windowWidth}px</strong>
        </div>
      </div>

      <div style={{ backgroundColor: "var(--tint)", borderRadius: "6px", padding: "10px", fontSize: "12px", fontFamily: "monospace", marginBottom: "20px" }}>
        Listener: <strong style={{ color: listeningResize ? "var(--ok-solid)" : "var(--bad-solid)" }}>
          {listeningResize ? "ACTIVE — resize your window!" : "REMOVED — resize does nothing"}
        </strong>
      </div>

      <p className="demo-instruction">
        <strong>Try it:</strong> Click "Add Resize Listener", then drag your browser window edge. Width updates live. Click "Remove Listener" — dragging no longer updates the number.
      </p>

      {/* ---------- Demo D: Stale Closure / Missing Dependency Bug ---------- */}
      <h5 style={{ margin: "20px 0 8px", borderBottom: "1px solid var(--border-color)", paddingBottom: "6px" }}>
        🅳 Side Effect Pitfall: Stale Closure (Missing Dependency)
      </h5>
      <p>
        When you write <code>useEffect(() =&gt; {`{ ... }`}, [])</code> but the function inside reads a state variable,
        that variable is <strong>frozen</strong> at the value it had when the component first mounted. This is called a <em>stale closure</em>.
      </p>

      {/* Simple stale closure concept box */}
      <div style={{ backgroundColor: "var(--info-bg)", border: "1px solid var(--info-solid)", borderRadius: "6px", padding: "12px", fontSize: "12px", marginBottom: "14px" }}>
        <strong>Easy analogy: The Ice Cream Scoop Problem</strong>
        <p style={{ margin: "6px 0 0" }}>
          Imagine you take a photo of an ice cream scoop. Then someone eats half of it. 
          Your photo still shows the <em>full scoop</em> — because the photo was taken earlier and can't update itself.
          <br /><br />
          <code>useEffect</code> with <code>[]</code> is like that photo. It captures the state value at mount-time and <strong>never re-reads it</strong>, 
          even if the state changes later. Your effect is stuck with the original snapshot.
        </p>
      </div>

      <div className="flex-row" style={{ gap: "15px", alignItems: "flex-start", marginBottom: "12px" }}>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: "12px", margin: "0 0 8px" }}>
            <strong>Stale counter</strong> — increment it, but the effect won't see the new value:
          </p>
          <div className="flex-row" style={{ gap: "8px" }}>
            <button className="demo-btn" onClick={() => setFrozenCount(prev => prev + 1)}>
              Increment ({frozenCount})
            </button>
          </div>
          <div className="sim-log-box" style={{ marginTop: "10px", padding: "8px", fontSize: "12px", fontFamily: "monospace", backgroundColor: "#fff8e1" }}>
            {staleMsg}
          </div>
          <p style={{ fontSize: "11px", color: "var(--warn)", marginTop: "6px" }}>
            This interval captured <code>frozenCount = 0</code> at mount. <br />
            No matter how many times you increment, it's stuck!
          </p>
        </div>

        <div style={{ flex: 1 }}>
          <p style={{ fontSize: "12px", margin: "0 0 8px" }}>
            <strong>Live counter</strong> (correct — uses functional update, not captured variable):
          </p>
          <div className="flex-row" style={{ gap: "8px" }}>
            <button className="demo-btn" style={{ backgroundColor: "var(--ok-solid)" }} onClick={() => setLiveCount(prev => prev + 1)}>
              Increment ({liveCount})
            </button>
          </div>
          <div className="sim-log-box" style={{ marginTop: "10px", padding: "8px", fontSize: "12px", fontFamily: "monospace", backgroundColor: "var(--ok-bg)" }}>
            Live count is always current: <strong>{liveCount}</strong>
          </div>
          <p style={{ fontSize: "11px", color: "var(--ok)", marginTop: "6px" }}>
            This just reads state from React's render cycle directly — always fresh!
          </p>
        </div>
      </div>

      {/* Step-by-step breakdown */}
      <div style={{ backgroundColor: "var(--tint)", borderRadius: "6px", padding: "12px", fontSize: "12px", marginBottom: "12px" }}>
        <strong>Step-by-step breakdown of what happens:</strong>
        <ol style={{ paddingLeft: "16px", margin: "8px 0 0" }}>
          <li>Component mounts → <code>useEffect</code> runs with <code>[]</code> (runs once)</li>
          <li>The interval callback captures <code>frozenCount = 0</code> in its closure (like a photo)</li>
          <li>You click Increment → React updates <code>frozenCount</code> to 1, 2, 3…</li>
          <li>The interval still runs every 1.5s but reads its OLD snapshot → always prints <code>0</code></li>
          <li><strong>Fix 1:</strong> Change <code>[]</code> to <code>[frozenCount]</code> → effect re-subscribes on each change</li>
          <li><strong>Fix 2:</strong> Use <code>useRef</code> → always points to latest value without re-running effect</li>
        </ol>
      </div>

      <p className="demo-instruction">
        <strong>The lesson:</strong> The yellow box always shows <code>frozenCount = 0</code> no matter how many times you click, because the effect closed over the initial value. Fix: add <code>frozenCount</code> to the dependency array, OR use a <code>useRef</code> to always read the latest value.
      </p>

    </div>
  );
}


// ==========================================
// 5. useRef Demo
// ==========================================
export function UseRefDemo() {
  const localInputRef = useRef(null);

  // Ref for storing a mutable value without re-rendering
  const renderCountRef = useRef(0);
  renderCountRef.current += 1; // This does NOT trigger a re-render!

  const [displayCount, setDisplayCount] = useState(0); // This DOES trigger re-render
  const mutationCountRef = useRef(0);

  const focusInput = () => {
    localInputRef.current.focus();
  };

  const incrementMutationRef = () => {
    mutationCountRef.current += 1; // Update ref — NO re-render happens
    // (We force a state update just to show the ref value in the UI)
    setDisplayCount(c => c + 1);
  };

  return (
    <div className="demo-box">
      {/* Purpose 1: DOM reference */}
      <h5 style={{ marginBottom: "6px", borderBottom: "1px solid var(--border-color)", paddingBottom: "6px" }}>
        1. Ref to access raw DOM element (Focus Input):
      </h5>
      <p style={{ fontSize: "12px", marginBottom: "8px", color: "var(--text-muted)" }}>
        <code>useRef</code> gives you a <strong>direct link to the HTML element</strong>. 
        When you click the button below, <code>localInputRef.current.focus()</code> imperatively focuses the input — 
        no state change needed, no re-render triggered!
      </p>
      <div className="flex-row">
        <label htmlFor="focus-demo-input" style={{ display: "none" }}>Focus field</label>
        <input 
          id="focus-demo-input"
          name="focus-demo-input"
          ref={localInputRef}
          type="text" 
          placeholder="I will be focused..." 
          className="demo-input"
          style={{ flex: 1, padding: "8px", borderRadius: "4px", border: "1px solid var(--border-color)" }}
        />
        <button className="demo-btn" onClick={focusInput}>Focus Field</button>
      </div>

      {/* Purpose 2: Mutable value without re-render */}
      <h5 style={{ margin: "20px 0 6px", borderBottom: "1px solid var(--border-color)", paddingBottom: "6px" }}>
        2. Ref to store a value without triggering re-renders:
      </h5>
      <p style={{ fontSize: "12px", marginBottom: "8px", color: "var(--text-muted)" }}>
        Unlike <code>useState</code>, writing to <code>myRef.current</code> does <strong>not</strong> cause a re-render.
        This is useful for tracking values (like render counts or timers) silently in the background.
      </p>
      <div style={{ display: "flex", gap: "12px" }}>
        <div style={{ flex: 1, padding: "12px", border: "1px dashed var(--border-color)", borderRadius: "8px", backgroundColor: "var(--tint)" }}>
          <strong>useRef counter:</strong><br />
          <span style={{ fontFamily: "monospace", fontSize: "14px" }}>mutationCountRef.current = {mutationCountRef.current}</span><br />
          <small style={{ color: "var(--text-muted)" }}>(updates silently — this number only shows when state forces a re-render)</small>
        </div>
      </div>
      <button className="demo-btn" style={{ marginTop: "8px" }} onClick={incrementMutationRef}>
        Increment Ref Counter (triggers forced display refresh)
      </button>
      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>
        This component has re-rendered <strong>{renderCountRef.current}</strong> time(s) in total.
        Notice the ref counter tracks every increment accurately even though the ref update itself didn't re-render anything.
      </p>

      <p className="demo-instruction" style={{ marginTop: "12px" }}>
        <strong>Also check:</strong> Look at the very bottom of this screen! There is a message showing the topic you were reading <em>before</em> clicking this page. That value was stored inside a <code>useRef</code> box so it didn't reset on render.
      </p>
    </div>
  );
}

// ==========================================
// 6. useCallback Demo
// ==========================================
// Memoized Child Component to prevent re-renders
const MemoizedChild = React.memo(function MemoizedChild({ onClick, buttonName }) {
  const renderCount = useRef(0);
  renderCount.current = renderCount.current + 1;

  return (
    <div style={{ padding: "12px", border: "1px dashed var(--ok-solid)", borderRadius: "8px", backgroundColor: "rgba(76, 175, 80, 0.05)", flex: 1 }}>
      <h5>Memoized Child Button Component</h5>
      <p>Times Rendered: <strong style={{ color: "var(--ok-solid)" }}>{renderCount.current}</strong></p>
      <button className="demo-btn" onClick={onClick}>{buttonName}</button>
    </div>
  );
});

export function UseCallbackDemo() {
  const [parentCount, setParentCount] = useState(0);
  const [useCallbackEnabled, setUseCallbackEnabled] = useState(true);

  // Memoized callback: returns the SAME function reference on every render
  const memoizedClick = useCallback(() => {
    console.log("Memoized click executed");
  }, []);

  // Normal callback: returns a NEW function reference on every render
  const normalClick = () => {
    console.log("Normal click executed");
  };

  return (
    <div className="demo-box">
      <div className="flex-row" style={{ gap: "20px" }}>
        <div style={{ flex: 1 }}>
          <h4>Parent Area</h4>
          <p>Changing this counter forces the Parent component to re-render:</p>
          <button className="demo-btn" onClick={() => setParentCount(parentCount + 1)}>
            Increment Parent Count: {parentCount}
          </button>
          
          <div style={{ marginTop: "12px" }}>
            <label htmlFor="enable-usecallback-cb" style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px" }}>
              <input 
                id="enable-usecallback-cb"
                name="enable-usecallback-cb"
                type="checkbox" 
                checked={useCallbackEnabled}
                onChange={(e) => setUseCallbackEnabled(e.target.checked)}
              />
              Enable useCallback hook
            </label>
          </div>
        </div>

        {/* Passing the callback to the memoized child */}
        <MemoizedChild 
          onClick={useCallbackEnabled ? memoizedClick : normalClick} 
          buttonName={useCallbackEnabled ? "Callback Memoized" : "Callback Recalculated"}
        />
      </div>

      <p className="demo-instruction">
        <strong>What to do:</strong> Toggle the checkbox to disable <code>useCallback</code>, then click the parent increment button. 
        Notice that the child's render counter goes up! Now check the box, and click increment - the child renders stop increasing because the callback function reference is cached.
      </p>
    </div>
  );
}

// ==========================================
// 7. useMemo Demo
// ==========================================
export function UseMemoDemo() {
  const [searchVal, setSearchVal] = useState("");
  const [unrelatedCounter, setUnrelatedCounter] = useState(0);
  const calculationCountRef = useRef(0);

  // A sample array of items
  const items = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Cranberry", "Date", "Fig", "Grape", "Lemon"];

  // Filter list. We wrap this calculation in useMemo!
  const filteredFruits = useMemo(() => {
    // Increment calculation count tracker
    calculationCountRef.current = calculationCountRef.current + 1;
    
    // Filter list
    return items.filter(fruit => 
      fruit.toLowerCase().includes(searchVal.toLowerCase())
    );
  }, [searchVal]); // Only run this computation if searchVal changes!

  return (
    <div className="demo-box">
      <div className="flex-row" style={{ gap: "20px" }}>
        {/* Left Control Column */}
        <div style={{ flex: 1 }}>
          <div className="form-group">
            <label htmlFor="search-fruit-input">Search Fruit (Triggers calculation):</label>
            <input 
              id="search-fruit-input"
              name="search-fruit-input"
              type="text" 
              className="demo-input"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="Type to filter list..."
              style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid var(--border-color)" }}
            />
          </div>

          <div className="form-group" style={{ marginTop: "15px" }}>
            <label>Unrelated State (Re-renders page, should NOT trigger calc):</label>
            <button className="demo-btn" onClick={() => setUnrelatedCounter(unrelatedCounter + 1)}>
              Click Count: {unrelatedCounter}
            </button>
          </div>
        </div>

        {/* Right Calculation Display */}
        <div style={{ flex: 1, backgroundColor: "var(--tint)", padding: "12px", borderRadius: "8px" }}>
          <h4>Filtered Results</h4>
          <p style={{ fontSize: "12px" }}>Calculations Run: <strong style={{ color: "var(--accent-color)" }}>{calculationCountRef.current}</strong></p>
          <ul style={{ paddingLeft: "20px", fontSize: "13px" }}>
            {filteredFruits.map(fruit => <li key={fruit}>{fruit}</li>)}
            {filteredFruits.length === 0 && <li>No matches found</li>}
          </ul>
        </div>
      </div>
      
      <p className="demo-instruction">
        <strong>Observation:</strong> Changing the Search input increases both the calculations count and updates the list. 
        However, clicking the Unrelated Counter re-renders the component, but the calculations count does <strong>NOT</strong> go up because the search query remained unchanged!
      </p>
    </div>
  );
}

// ==========================================
// 8. useContext Demo
// ==========================================
export function UseContextDemo() {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { user, loading } = useContext(UserContext);

  return (
    <div className="demo-box">
      <p>We read shared settings from ThemeContext and UserContext without receiving them through props:</p>
      
      <div className="flex-row" style={{ gap: "10px", margin: "10px 0" }}>
        {/* Theme display card */}
        <div style={{ 
          flex: 1, 
          padding: "12px", 
          borderRadius: "8px", 
          border: "1px solid var(--border-color)",
          backgroundColor: theme === "dark" ? "#1e1e1e" : "#f5f5f5",
          color: theme === "dark" ? "#ffffff" : "#000000"
        }}>
          <h5>Theme Context</h5>
          <p>Current Active Theme: <strong>{theme.toUpperCase()}</strong></p>
          <button className="demo-btn" onClick={toggleTheme}>Switch Theme</button>
        </div>

        {/* User display card */}
        <div style={{ 
          flex: 1, 
          padding: "12px", 
          borderRadius: "8px", 
          border: "1px solid var(--border-color)",
          backgroundColor: "var(--tint)"
        }}>
          <h5>User Context</h5>
          {loading ? (
            <p>Loading user profile...</p>
          ) : user ? (
            <div>
              <p>Username: <strong>{user.username}</strong></p>
              <p>Full Name: <strong>{user.name}</strong></p>
              <p>City: {user.address.city}</p>
            </div>
          ) : (
            <p>No user context available.</p>
          )}
        </div>
      </div>
    </div>
  );
}
