import { useToasts } from "../store/toast";

export default function Toasts() {
  const list = useToasts();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((t) => <p key={t.id} className={`toast ${t.tone}`}>{t.message}</p>)}
    </div>
  );
}
