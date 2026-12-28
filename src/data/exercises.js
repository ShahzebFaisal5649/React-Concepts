// Write-and-check exercises. Each check is a short script run against the rendered component:
// click (by button text or "css:selector"), type, see, gone, count, value, focused, title, logged.
export const exercises = [
  {
    id: "greeting-props", title: "Greet people with props", topicId: "what-is-props", level: "Starter", minutes: 4,
    brief: "Write a Greeting component that takes a name prop, then use it to greet Ada and Grace.",
    tasks: ["Greeting renders \"Hello, <name>!\" in a paragraph", "App renders Greeting for Ada and for Grace"],
    starter: `function Greeting(props) {
  // return a paragraph that says Hello, <name>!
  return null;
}

function App() {
  return (
    <div>
      {/* greet Ada and Grace */}
    </div>
  );
}`,
    checks: [
      { label: "Greets Ada", steps: [{ see: "Hello, Ada!" }] },
      { label: "Greets Grace", steps: [{ see: "Hello, Grace!" }] },
      { label: "Uses a paragraph for each greeting", steps: [{ count: "css:p", n: 2 }] },
    ],
    solution: `function Greeting({ name }) {
  return <p>Hello, {name}!</p>;
}

function App() {
  return (
    <div>
      <Greeting name="Ada" />
      <Greeting name="Grace" />
    </div>
  );
}`,
  },
  {
    id: "counter", title: "A counter with useState", topicId: "usestate-hook", level: "Starter", minutes: 5,
    brief: "Keep a number in state. Buttons add one, take one away and reset it. It must never drop below zero.",
    tasks: ["Show \"Count: 0\" at first", "Buttons labelled +, - and Reset", "The count never goes below 0"],
    starter: `function App() {
  const count = 0; // replace with useState

  return (
    <div>
      <p>Count: {count}</p>
      <button>+</button>
      <button>-</button>
      <button>Reset</button>
    </div>
  );
}`,
    checks: [
      { label: "+ adds one each click", steps: [{ click: "+" }, { click: "+" }, { see: "Count: 2" }] },
      { label: "- takes one away", steps: [{ click: "+" }, { click: "+" }, { click: "-" }, { see: "Count: 1" }] },
      { label: "Never goes below zero", steps: [{ click: "-" }, { see: "Count: 0" }] },
      { label: "Reset returns to zero", steps: [{ click: "+" }, { click: "Reset" }, { see: "Count: 0" }] },
    ],
    solution: `function App() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount((c) => c + 1)}>+</button>
      <button onClick={() => setCount((c) => Math.max(0, c - 1))}>-</button>
      <button onClick={() => setCount(0)}>Reset</button>
    </div>
  );
}`,
  },
  {
    id: "show-hide", title: "Show and hide", topicId: "conditional-rendering", level: "Starter", minutes: 4,
    brief: "Render the details only when the reader asks for them, and change the button label to match.",
    tasks: ["Details are hidden at first", "The button reads \"Show details\" or \"Hide details\""],
    starter: `function App() {
  return (
    <div>
      <button>Show details</button>
      <p>Ships in two working days.</p>
    </div>
  );
}`,
    checks: [
      { label: "Hidden at first", steps: [{ gone: "Ships in two working days." }] },
      { label: "Shows on click and offers to hide", steps: [{ click: "Show details" }, { see: "Ships in two working days." }, { see: "Hide details" }] },
      { label: "Hides again", steps: [{ click: "Show details" }, { click: "Hide details" }, { gone: "Ships in two working days." }] },
    ],
    solution: `function App() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setOpen(!open)}>{open ? "Hide details" : "Show details"}</button>
      {open && <p>Ships in two working days.</p>}
    </div>
  );
}`,
  },
  {
    id: "list-keys", title: "Render a list with keys", topicId: "lists-keys", level: "Starter", minutes: 6,
    brief: "Turn the array into list items and let the reader remove any one of them.",
    tasks: ["One li per book, using a stable key", "Each item has a Remove button", "Show \"Nothing left to read.\" when the list is empty"],
    starter: `const BOOKS = [
  { id: "a", title: "Dune" },
  { id: "b", title: "Emma" },
  { id: "c", title: "Kindred" },
];

function App() {
  return <ul>{/* map over the books */}</ul>;
}`,
    checks: [
      { label: "Renders one item per book", steps: [{ count: "css:li", n: 3 }, { see: "Kindred" }] },
      { label: "Remove deletes that book only", steps: [{ click: "Remove", index: 1 }, { gone: "Emma" }, { see: "Dune" }, { see: "Kindred" }, { count: "css:li", n: 2 }] },
      { label: "Says when the list is empty", steps: [{ click: "Remove" }, { click: "Remove" }, { click: "Remove" }, { see: "Nothing left to read." }] },
      { label: "No missing-key warning", steps: [{ logged: "unique \"key\"", n: 0 }] },
    ],
    solution: `const BOOKS = [
  { id: "a", title: "Dune" },
  { id: "b", title: "Emma" },
  { id: "c", title: "Kindred" },
];

function App() {
  const [books, setBooks] = useState(BOOKS);
  if (books.length === 0) return <p>Nothing left to read.</p>;

  return (
    <ul>
      {books.map((book) => (
        <li key={book.id}>
          {book.title}{" "}
          <button onClick={() => setBooks(books.filter((b) => b.id !== book.id))}>Remove</button>
        </li>
      ))}
    </ul>
  );
}`,
  },
  {
    id: "controlled-input", title: "A controlled input", topicId: "controlled-vs-uncontrolled", level: "Starter", minutes: 5,
    brief: "Make React the owner of the input's value, then derive everything else from it.",
    tasks: ["Show \"Hello, stranger\" while the field is empty", "Greet by name as the reader types", "Show how many of 20 characters are used and cap the value there"],
    starter: `function App() {
  return (
    <div>
      <input aria-label="Name" />
      <p>Hello, stranger</p>
      <p>0/20</p>
    </div>
  );
}`,
    checks: [
      { label: "Starts with stranger", steps: [{ see: "Hello, stranger" }, { see: "0/20" }] },
      { label: "Greets as you type", steps: [{ type: "css:input", value: "Ada" }, { see: "Hello, Ada" }, { see: "3/20" }] },
      { label: "Caps at 20 characters", steps: [{ type: "css:input", value: "abcdefghijklmnopqrstuvwxyz" }, { see: "20/20" }, { value: "abcdefghijklmnopqrst", of: "css:input" }] },
    ],
    solution: `function App() {
  const [name, setName] = useState("");

  return (
    <div>
      <input aria-label="Name" value={name} onChange={(e) => setName(e.target.value.slice(0, 20))} />
      <p>Hello, {name || "stranger"}</p>
      <p>{name.length}/20</p>
    </div>
  );
}`,
  },
  {
    id: "lift-state", title: "Lift state up", topicId: "lifting-state-up", level: "Core", minutes: 8,
    brief: "Two temperature fields must always agree. Keep one value in the parent and compute the other.",
    tasks: ["First field is Celsius, second is Fahrenheit", "Typing in either updates the other", "Keep the state in App, not in the fields"],
    starter: `function Field({ label }) {
  const [value, setValue] = useState("");
  return (
    <label>
      {label} <input value={value} onChange={(e) => setValue(e.target.value)} />
    </label>
  );
}

function App() {
  return (
    <div>
      <Field label="Celsius" />
      <Field label="Fahrenheit" />
    </div>
  );
}`,
    checks: [
      { label: "Celsius drives Fahrenheit", steps: [{ type: "css:input", value: "100" }, { value: "212", of: "css:input", index: 1 }] },
      { label: "Fahrenheit drives Celsius", steps: [{ type: "css:input", index: 1, value: "32" }, { value: "0", of: "css:input" }] },
      { label: "An empty field clears the other", steps: [{ type: "css:input", value: "5" }, { type: "css:input", value: "" }, { value: "", of: "css:input", index: 1 }] },
    ],
    solution: `function Field({ label, value, onChange }) {
  return (
    <label>
      {label} <input value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function App() {
  const [temp, setTemp] = useState({ value: "", scale: "c" });
  const convert = (fn) => (temp.value === "" ? "" : String(Math.round(fn(Number(temp.value)) * 10) / 10));
  const c = temp.scale === "c" ? temp.value : convert((f) => ((f - 32) * 5) / 9);
  const f = temp.scale === "f" ? temp.value : convert((n) => (n * 9) / 5 + 32);

  return (
    <div>
      <Field label="Celsius" value={c} onChange={(value) => setTemp({ value, scale: "c" })} />
      <Field label="Fahrenheit" value={f} onChange={(value) => setTemp({ value, scale: "f" })} />
    </div>
  );
}`,
  },
  {
    id: "todo-form", title: "A to-do form", topicId: "controlled-forms", level: "Core", minutes: 10,
    brief: "Add items through a real form so that the Enter key works, and refuse blank ones.",
    tasks: ["Use a form with onSubmit and prevent the page reload", "Clear the field after adding", "Ignore blank text", "Show \"Items: n\""],
    starter: `function App() {
  return (
    <form>
      <input aria-label="New item" />
      <button type="submit">Add</button>
      <ul></ul>
      <p>Items: 0</p>
    </form>
  );
}`,
    checks: [
      { label: "Adds an item and clears the field", steps: [{ type: "css:input", value: "Buy milk" }, { click: "Add" }, { see: "Buy milk" }, { see: "Items: 1" }, { value: "", of: "css:input" }] },
      { label: "Keeps earlier items", steps: [{ type: "css:input", value: "One" }, { click: "Add" }, { type: "css:input", value: "Two" }, { click: "Add" }, { count: "css:li", n: 2 }] },
      { label: "Ignores blank text", steps: [{ type: "css:input", value: "   " }, { click: "Add" }, { see: "Items: 0" }] },
    ],
    solution: `function App() {
  const [text, setText] = useState("");
  const [items, setItems] = useState([]);

  function add(event) {
    event.preventDefault();
    if (!text.trim()) return;
    setItems([...items, { id: items.length, label: text.trim() }]);
    setText("");
  }

  return (
    <form onSubmit={add}>
      <input aria-label="New item" value={text} onChange={(e) => setText(e.target.value)} />
      <button type="submit">Add</button>
      <ul>{items.map((i) => <li key={i.id}>{i.label}</li>)}</ul>
      <p>Items: {items.length}</p>
    </form>
  );
}`,
  },
  {
    id: "effect-title", title: "Synchronise with useEffect", topicId: "useeffect-hook", level: "Core", minutes: 6,
    brief: "Keep the document title in step with the number of unread messages.",
    tasks: ["Title reads \"Inbox (n)\" and \"Inbox\" when n is 0", "Do it in an effect with the right dependency"],
    starter: `function App() {
  const [unread, setUnread] = useState(0);

  // sync document.title here

  return (
    <div>
      <p>Unread: {unread}</p>
      <button onClick={() => setUnread(unread + 1)}>New message</button>
      <button onClick={() => setUnread(0)}>Mark all read</button>
    </div>
  );
}`,
    checks: [
      { label: "Title is Inbox at first", steps: [{ title: "Inbox" }] },
      { label: "Title follows the count", steps: [{ click: "New message" }, { click: "New message" }, { title: "Inbox (2)" }] },
      { label: "Title resets", steps: [{ click: "New message" }, { click: "Mark all read" }, { title: "Inbox" }] },
    ],
    solution: `function App() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    document.title = unread ? \`Inbox (\${unread})\` : "Inbox";
  }, [unread]);

  return (
    <div>
      <p>Unread: {unread}</p>
      <button onClick={() => setUnread(unread + 1)}>New message</button>
      <button onClick={() => setUnread(0)}>Mark all read</button>
    </div>
  );
}`,
  },
  {
    id: "focus-ref", title: "Focus with useRef", topicId: "useref-hook", level: "Core", minutes: 5,
    brief: "Reach the DOM node directly: one button focuses the field, without any state.",
    tasks: ["Attach a ref to the input", "\"Search\" moves focus to it"],
    starter: `function App() {
  return (
    <div>
      <input aria-label="Query" />
      <button>Search</button>
    </div>
  );
}`,
    checks: [{ label: "The button focuses the input", steps: [{ click: "Search" }, { focused: "css:input" }] }],
    solution: `function App() {
  const input = useRef(null);

  return (
    <div>
      <input aria-label="Query" ref={input} />
      <button onClick={() => input.current.focus()}>Search</button>
    </div>
  );
}`,
  },
  {
    id: "memo-work", title: "Skip repeated work with useMemo", topicId: "usememo-hook", level: "Core", minutes: 8,
    brief: "Filtering should happen when the query changes, not when an unrelated counter does.",
    tasks: ["Keep the console.log inside the filtering step", "Memoise the result on the query"],
    starter: `const CITIES = ["Lahore", "Lima", "London", "Oslo"];

function App() {
  const [query, setQuery] = useState("");
  const [likes, setLikes] = useState(0);

  console.log("filtering");
  const shown = CITIES.filter((c) => c.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <input aria-label="City" value={query} onChange={(e) => setQuery(e.target.value)} />
      <button onClick={() => setLikes(likes + 1)}>Like ({likes})</button>
      <ul>{shown.map((c) => <li key={c}>{c}</li>)}</ul>
    </div>
  );
}`,
    checks: [
      { label: "Filters by the query", steps: [{ type: "css:input", value: "l" }, { count: "css:li", n: 4 }, { type: "css:input", value: "lon" }, { count: "css:li", n: 1 }] },
      { label: "Liking does not filter again", steps: [{ clearLogs: true }, { click: "css:button" }, { see: "Like (1)" }, { logged: "filtering", n: 0 }] },
      { label: "Typing does filter again", steps: [{ clearLogs: true }, { type: "css:input", value: "o" }, { logged: "filtering", n: 1 }] },
    ],
    solution: `const CITIES = ["Lahore", "Lima", "London", "Oslo"];

function App() {
  const [query, setQuery] = useState("");
  const [likes, setLikes] = useState(0);

  const shown = useMemo(() => {
    console.log("filtering");
    return CITIES.filter((c) => c.toLowerCase().includes(query.toLowerCase()));
  }, [query]);

  return (
    <div>
      <input aria-label="City" value={query} onChange={(e) => setQuery(e.target.value)} />
      <button onClick={() => setLikes(likes + 1)}>Like ({likes})</button>
      <ul>{shown.map((c) => <li key={c}>{c}</li>)}</ul>
    </div>
  );
}`,
  },
  {
    id: "memo-child", title: "Stop a child re-rendering", topicId: "react-memo", level: "Stretch", minutes: 10,
    brief: "The toolbar re-renders on every tick of the parent. Make React skip it. One wrapper is not enough on its own.",
    tasks: ["Wrap Toolbar in memo", "Give it a callback that keeps the same identity"],
    starter: `function Toolbar({ onSave }) {
  console.log("toolbar rendered");
  return <button onClick={onSave}>Save</button>;
}

function App() {
  const [ticks, setTicks] = useState(0);
  const [saved, setSaved] = useState(false);

  return (
    <div>
      <p>Ticks: {ticks}</p>
      <button onClick={() => setTicks(ticks + 1)}>Tick</button>
      <Toolbar onSave={() => setSaved(true)} />
      {saved && <p>Saved.</p>}
    </div>
  );
}`,
    checks: [
      { label: "Ticking leaves the toolbar alone", steps: [{ clearLogs: true }, { click: "Tick" }, { click: "Tick" }, { see: "Ticks: 2" }, { logged: "toolbar rendered", n: 0 }] },
      { label: "Save still works", steps: [{ click: "Save" }, { see: "Saved." }] },
    ],
    solution: `const Toolbar = memo(function Toolbar({ onSave }) {
  console.log("toolbar rendered");
  return <button onClick={onSave}>Save</button>;
});

function App() {
  const [ticks, setTicks] = useState(0);
  const [saved, setSaved] = useState(false);
  const save = useCallback(() => setSaved(true), []);

  return (
    <div>
      <p>Ticks: {ticks}</p>
      <button onClick={() => setTicks(ticks + 1)}>Tick</button>
      <Toolbar onSave={save} />
      {saved && <p>Saved.</p>}
    </div>
  );
}`,
  },
  {
    id: "reducer-cart", title: "A basket with useReducer", topicId: "context-reducer", level: "Stretch", minutes: 12,
    brief: "Put every change to the basket in one reducer, then render from its state.",
    tasks: ["Buttons \"Add tea\", \"Add bread\" and \"Empty\"", "Show \"Items: n\" and \"Total: n\"", "Tea costs 4, bread costs 3"],
    starter: `function reducer(state, action) {
  return state;
}

function App() {
  const [basket, dispatch] = useReducer(reducer, []);

  return (
    <div>
      <button>Add tea</button>
      <button>Add bread</button>
      <button>Empty</button>
      <p>Items: 0</p>
      <p>Total: 0</p>
    </div>
  );
}`,
    checks: [
      { label: "Adds items and totals them", steps: [{ click: "Add tea" }, { click: "Add bread" }, { click: "Add tea" }, { see: "Items: 3" }, { see: "Total: 11" }] },
      { label: "Empties the basket", steps: [{ click: "Add tea" }, { click: "Empty" }, { see: "Items: 0" }, { see: "Total: 0" }] },
    ],
    solution: `function reducer(state, action) {
  switch (action.type) {
    case "add":
      return [...state, action.price];
    case "empty":
      return [];
    default:
      return state;
  }
}

function App() {
  const [basket, dispatch] = useReducer(reducer, []);
  const total = basket.reduce((sum, price) => sum + price, 0);

  return (
    <div>
      <button onClick={() => dispatch({ type: "add", price: 4 })}>Add tea</button>
      <button onClick={() => dispatch({ type: "add", price: 3 })}>Add bread</button>
      <button onClick={() => dispatch({ type: "empty" })}>Empty</button>
      <p>Items: {basket.length}</p>
      <p>Total: {total}</p>
    </div>
  );
}`,
  },
  {
    id: "theme-context", title: "Share a theme with context", topicId: "usecontext-hook", level: "Stretch", minutes: 8,
    brief: "A label three levels down needs the theme. Deliver it without passing a prop through the middle.",
    tasks: ["Create a context and provide it from App", "Label reads it and shows \"Theme: light\" or \"Theme: dark\"", "\"Switch\" toggles it"],
    starter: `function Label() {
  return <p>Theme: light</p>;
}

function Panel() {
  return <Label />;
}

function App() {
  return (
    <div>
      <button>Switch</button>
      <Panel />
    </div>
  );
}`,
    checks: [
      { label: "Starts light", steps: [{ see: "Theme: light" }] },
      { label: "Switches to dark and back", steps: [{ click: "Switch" }, { see: "Theme: dark" }, { click: "Switch" }, { see: "Theme: light" }] },
    ],
    solution: `const Theme = createContext("light");

function Label() {
  return <p>Theme: {useContext(Theme)}</p>;
}

function Panel() {
  return <Label />;
}

function App() {
  const [theme, setTheme] = useState("light");

  return (
    <Theme.Provider value={theme}>
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Switch</button>
      <Panel />
    </Theme.Provider>
  );
}`,
  },
];
