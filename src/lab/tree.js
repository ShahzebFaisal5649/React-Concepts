// A model of which components re-render when state changes. React.memo lets a child be skipped only
// while its props stay equal. A prop created during render (an inline function or object) is new
// every time, so it defeats memo. Context consumers re-render even when memoised.
export const TREE = {
  id: "App", children: [
    { id: "Header", consumes: true, children: [{ id: "SearchBox" }, { id: "ThemeButton", consumes: true }] },
    { id: "Sidebar", children: [{ id: "TopicItem A" }, { id: "TopicItem B" }] },
    { id: "TopicPage", children: [{ id: "Example" }, { id: "CodeBlock" }] },
  ],
};

export const NODES = [];
(function walk(node, parent, depth) {
  NODES.push({ ...node, parent, depth });
  node.children?.forEach((c) => walk(c, node.id, depth + 1));
})(TREE, null, 0);

const childrenOf = (id) => NODES.filter((n) => n.parent === id);

// Returns a Map of id -> why it rendered, after `trigger` ("context" or a component id).
export function explain(trigger, memo, unstable = new Set()) {
  const out = new Map();
  const render = (id, why) => {
    out.set(id, why);
    childrenOf(id).forEach((c) => {
      if (!memo.has(c.id)) render(c.id, `its parent ${id} rendered`);
      else if (unstable.has(c.id)) render(c.id, `memo was defeated: ${id} passed it a new function`);
      else if (trigger === "context" && c.consumes) render(c.id, "it reads the context that changed");
      else if (trigger === "context") childrenOf(c.id).forEach(visit);
    });
  };
  // A skipped component can still have context consumers further down.
  const visit = (n) => (n.consumes ? render(n.id, "it reads the context that changed") : childrenOf(n.id).forEach(visit));
  if (trigger === "context") visit(NODES[0]);
  else if (trigger) render(trigger, "its own state changed");
  return out;
}
export const rerendered = (trigger, memo, unstable) => new Set(explain(trigger, memo, unstable).keys());
