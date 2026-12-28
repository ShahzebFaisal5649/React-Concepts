import React, { useState, Suspense } from "react";

// ==========================================
// 1. Lazy Loading and Suspense Demo
// ==========================================
// Mock heavy component loading delayed:
const MockHeavyChart = React.lazy(() => {
  return new Promise((resolve) => {
    // Delay load by 1.5 seconds to simulate downloading chunk bundle
    setTimeout(() => {
      resolve({
        default: () => (
          <div style={{ padding: "15px", backgroundColor: "var(--ok-bg)", border: "1px solid #81c784", borderRadius: "8px" }}>
            <h5>Dynamic Analytical Data Chart</h5>
            <p>This component chunk was downloaded on-demand and loaded successfully!</p>
          </div>
        )
      });
    }, 1500);
  });
});

export function LazySuspenseDemo() {
  const [loadChart, setLoadChart] = useState(false);

  return (
    <div className="demo-box">
      <p>Click below to lazy load the heavy analytics component dynamically using React.lazy and Suspense:</p>
      
      <button className="demo-btn" onClick={() => setLoadChart(true)} disabled={loadChart}>
        {loadChart ? "Bundle Loaded" : "Load Dynamic Chart Bundle"}
      </button>

      <div style={{ marginTop: "12px" }}>
        {loadChart && (
          <Suspense fallback={<div className="loading-spinner">Downloading split JS chunk bundle...</div>}>
            <MockHeavyChart />
          </Suspense>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 2. Code Splitting Demo
// ==========================================
export function CodeSplittingDemo() {
  const [chunks, setChunks] = useState(null);
  // The browser's own record of the script files this site has downloaded.
  const read = () => setChunks(performance.getEntriesByType("resource")
    .filter((r) => new URL(r.name).origin === location.origin && /\.(js|jsx)($|\?)/.test(r.name))
    .map((r) => ({ name: r.name.split("?")[0].split("/").pop(), kb: r.decodedBodySize / 1024 })));

  return (
    <div className="demo-box">
      <p>Each page of this site is a separate chunk, downloaded the first time you visit it. List what has arrived, then open the quiz or the render lab, come back and list again.</p>
      <div className="flex-row"><button className="demo-btn" onClick={read}>List loaded scripts</button></div>
      {chunks && (
        <ul className="chunk-list">
          {chunks.map((c, i) => <li key={c.name + i}><code>{c.name}</code><span>{c.kb ? `${c.kb.toFixed(1)} KB` : "from cache"}</span></li>)}
        </ul>
      )}
    </div>
  );
}

export function ViteVsCraDemo() {
  const rows = [
    ["Dev server start", "Serves source modules on demand", "Bundles the whole app first"],
    ["Hot updates", "Replaces the edited module", "Rebuilds the affected bundle"],
    ["Production build", "Rollup or Rolldown", "webpack"],
    ["Status", "Actively developed", "Deprecated in 2025"],
  ];
  return (
    <div className="demo-box">
      <p>How Vite differs from Create React App:</p>
      <table className="demo-table">
        <thead><tr><th>Area</th><th>Vite</th><th>Create React App</th></tr></thead>
        <tbody>{rows.map(([area, vite, cra]) => <tr key={area}><th scope="row">{area}</th><td>{vite}</td><td>{cra}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function EnvVariablesDemo() {
  const envMode = import.meta.env.MODE;
  const devStatus = import.meta.env.DEV;

  return (
    <div className="demo-box">
      <p>Vite extracts configuration from <code>.env</code> files. Below is the live variables metadata configuration loaded in your current browser runner:</p>
      
      <div style={{ fontFamily: "monospace", fontSize: "12px", backgroundColor: "var(--tint)", padding: "10px", borderRadius: "6px", border: "1px solid var(--border-color)" }}>
        <div><strong>import.meta.env.MODE:</strong> "{envMode}"</div>
        <div style={{ marginTop: "6px" }}><strong>import.meta.env.DEV status:</strong> {devStatus ? "true (Development Mode)" : "false (Production Build)"}</div>
        <div style={{ marginTop: "6px" }}><strong>import.meta.env.VITE_API_URL:</strong> {import.meta.env.VITE_API_URL || "undefined (Not configured)"}</div>
      </div>
    </div>
  );
}

// ==========================================
// 5. Folder Structure Demo
// ==========================================
export function FolderStructureDemo() {
  const [structType, setStructType] = useState("layer");

  return (
    <div className="demo-box">
      <p>Compare standard layer-based file organization with feature-based modular organization formats:</p>
      
      <div className="flex-row" style={{ gap: "10px", marginBottom: "12px" }}>
        <button className="demo-btn" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => setStructType("layer")}>Layer-based structure</button>
        <button className="demo-btn" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => setStructType("feature")}>Feature-based structure</button>
      </div>

      <pre style={{ padding: "12px", backgroundColor: "var(--tint)", borderRadius: "8px", fontSize: "11px", fontFamily: "monospace", margin: 0 }}>
        {structType === "layer" ? (
`src/
├── components/
│   ├── Button.jsx
│   └── UserCard.jsx
├── hooks/
│   └── useFetch.js
└── pages/
    ├── Dashboard.jsx
    └── Profile.jsx`
        ) : (
`src/
├── features/
│   ├── dashboard/
│   │   ├── Dashboard.jsx
│   │   └── components/
│   └── user/
│       ├── Profile.jsx
│       ├── UserCard.jsx
│       └── hooks/`
        )}
      </pre>
    </div>
  );
}
