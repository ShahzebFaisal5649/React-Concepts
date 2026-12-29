// Starting points for the playground. Hooks are in scope, so there are no imports.
export const templates = [
  {
    id: "blank", title: "Blank component",
    code: `function App() {
  const [name, setName] = useState("world");

  return (
    <div>
      <h2>Hello, {name}!</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} />
    </div>
  );
}`,
  },
  {
    id: "todo", title: "To-do list with keys",
    code: `function App() {
  const [items, setItems] = useState([{ id: 1, text: "Read about keys" }]);
  const [text, setText] = useState("");

  function add(event) {
    event.preventDefault();
    if (!text.trim()) return;
    setItems([...items, { id: Date.now(), text }]);
    setText("");
  }

  return (
    <div>
      <form onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New task" />
        <button>Add</button>
      </form>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.text}{" "}
            <button onClick={() => setItems(items.filter((x) => x.id !== item.id))}>Done</button>
          </li>
        ))}
      </ul>
    </div>
  );
}`,
  },
  {
    id: "effect", title: "A timer with useEffect",
    code: `function App() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    console.log("timer started");
    return () => {
      clearInterval(id);
      console.log("timer cleared");
    };
  }, [running]);

  return (
    <div>
      <h2>{seconds}s</h2>
      <button onClick={() => setRunning(!running)}>{running ? "Pause" : "Resume"}</button>
    </div>
  );
}`,
  },
  {
    id: "reducer", title: "A cart with useReducer",
    code: `function reducer(cart, action) {
  switch (action.type) {
    case "add": return { ...cart, [action.id]: (cart[action.id] || 0) + 1 };
    case "clear": return {};
    default: return cart;
  }
}

function App() {
  const [cart, dispatch] = useReducer(reducer, {});
  const total = Object.values(cart).reduce((a, b) => a + b, 0);

  return (
    <div>
      {["Tea", "Coffee", "Juice"].map((id) => (
        <button key={id} onClick={() => dispatch({ type: "add", id })}>Add {id}</button>
      ))}
      <p>{total} in the cart: {JSON.stringify(cart)}</p>
      <button onClick={() => dispatch({ type: "clear" })}>Clear</button>
    </div>
  );
}`,
  },
];
