// A model of which components re-render. It assumes props stay the same between renders,
// which is when React.memo can skip a child. Context consumers re-render even when memoised.
export const TREE = {
  id: "App", children: [
    { id: "Header", consumes: true, children: [{ id: "SearchBox" }, { id: "ThemeButton", consumes: true }] },
    { id: "Sidebar", children: [{ id: "TopicItem A" }, { id: "TopicItem B" }] },
    { id: "TopicPage", children: [{ id: "Demo" }, { id: "CodeBlock" }] },
  ],
};

export const NODES = [];
(function walk(node, parent, depth) {
  NODES.push({ ...node, parent, depth });
  node.children?.forEach((c) => walk(c, node.id, depth + 1));
})(TREE, null, 0);

const childrenOf = (id) => NODES.filter((n) => n.parent === id);

// Returns the set of ids that render after `trigger` ("context" or a component id).
export function rerendered(trigger, memo) {
  const out = new Set();
  const render = (id) => {
    out.add(id);
    childrenOf(id).forEach((c) => {
      if (!memo.has(c.id) || (trigger === "context" && c.consumes)) render(c.id);
      else if (trigger === "context") childrenOf(c.id).forEach(visit);
    });
  };
  // A skipped component can still have context consumers further down.
  const visit = (n) => (n.consumes ? render(n.id) : childrenOf(n.id).forEach(visit));
  if (trigger === "context") visit(NODES[0]);
  else render(trigger);
  return out;
}
