import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { topics } from "../data/topics";
import { buildPlan, dayKey, download, fromKey, toIcs } from "../lib/study";
import { removeState, saveState, setMark, useLearner } from "../store/learner";
import { toast } from "../store/toast";

const groups = [...new Set(topics.map((t) => t.group))];
const groupName = (g) => g.split("— ")[1] || g;
const DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];
const long = (key) => fromKey(key).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

function PlanForm({ plan, onDone }) {
  const [form, setForm] = useState(() => plan || { parts: groups.map((_, i) => i + 1), perDay: 3, weekdays: [1, 2, 3, 4, 5], start: dayKey(new Date()) });
  const learned = useLearner((s) => s.data.learned);
  const preview = buildPlan({ ...form, start: form.start > dayKey(new Date()) ? form.start : dayKey(new Date()) }, topics, groups, learned);
  const flip = (key, v) => setForm((f) => ({ ...f, [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] }));
  const problem = !form.parts.length ? "Choose at least one part." : !form.weekdays.length ? "Choose at least one study day." : !preview.left ? "Every topic in these parts is already learned." : "";
  const submit = (e) => {
    e.preventDefault();
    if (problem) return;
    saveState("plan", "main", { ...form, target: preview.finish });
    toast("Study plan saved.", "ok");
    onDone();
  };
  return (
    <form className="panel plan-form" onSubmit={submit}>
      <h2>{plan ? "Change your plan" : "Make a study plan"}</h2>
      <fieldset>
        <legend>Parts to cover</legend>
        <div className="chips">
          {groups.map((g, i) => <label key={g} className="chip"><input type="checkbox" checked={form.parts.includes(i + 1)} onChange={() => flip("parts", i + 1)} /> {groupName(g)}</label>)}
        </div>
        <button type="button" className="text-link" onClick={() => setForm((f) => ({ ...f, parts: f.parts.length ? [] : groups.map((_, i) => i + 1) }))}>{form.parts.length ? "Clear all" : "Choose all"}</button>
      </fieldset>
      <fieldset>
        <legend>Study days</legend>
        <div className="chips">
          {DAYS.map(([n, label]) => <label key={n} className="chip"><input type="checkbox" checked={form.weekdays.includes(n)} onChange={() => flip("weekdays", n)} /> {label}</label>)}
        </div>
      </fieldset>
      <div className="actions">
        <label className="inline-field">Topics a day
          <select value={form.perDay} onChange={(e) => setForm({ ...form, perDay: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 8, 10].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label className="inline-field">Start on <input type="date" required value={form.start} onChange={(e) => e.target.value && setForm({ ...form, start: e.target.value })} /></label>
      </div>
      {problem ? <p className="form-error" role="alert">{problem}</p> : <p><b>{preview.left}</b> topics over <b>{preview.days.length}</b> study days, finishing <b>{long(preview.finish)}</b>.</p>}
      <div className="actions">
        <button className="btn" disabled={!!problem}>Save plan</button>
        {plan && <button type="button" className="btn ghost" onClick={onDone}>Cancel</button>}
      </div>
    </form>
  );
}

export default function PlanPage() {
  const plan = useLearner((s) => s.data.plan.main);
  const learned = useLearner((s) => s.data.learned);
  const [editing, setEditing] = useState(false);
  const today = dayKey(new Date());
  const view = useMemo(() => {
    if (!plan) return null;
    const doneToday = topics.filter((t) => plan.parts.includes(groups.indexOf(t.group) + 1) && learned[t.id] && dayKey(new Date(learned[t.id])) === today).length;
    return { ...buildPlan({ ...plan, start: plan.start > today ? plan.start : today }, topics, groups, learned, doneToday), doneToday };
  }, [plan, learned, today]);
  const todays = view?.days[0]?.date === today ? view.days[0].items : [];
  const next = view?.days.find((d) => d.date > today);

  return (
    <div className="page">
      <header className="page-head">
        <h1>Study plan</h1>
        <p>Choose what to cover and when you study. The days rearrange themselves as you learn, and the whole plan can go into your calendar.</p>
      </header>
      {!plan || editing ? <PlanForm plan={plan} onDone={() => setEditing(false)} /> : (
        <>
          <dl className="figures panel">
            <div><dt>Learned in plan</dt><dd>{view.done}<span>/ {view.total}</span></dd></div>
            <div><dt>Learned today</dt><dd>{view.doneToday}<span>/ {plan.perDay}</span></dd></div>
            <div><dt>Study days left</dt><dd>{view.days.length}</dd></div>
          </dl>
          {view.left > 0 && (
            <p className={`notice ${view.finish > plan.target ? "late" : ""}`}>
              {view.finish > plan.target ? `You have slipped: aimed for ${long(plan.target)}, now finishing ${long(view.finish)}.` : `On course to finish ${long(view.finish)}.`}
            </p>
          )}
          <section className="panel">
            <h2>Today</h2>
            {todays.length > 0 ? (
              <ul className="row-list">
                {todays.map((t) => (
                  <li key={t.id}><Link to={`/topic/${t.id}`}><b>{t.title}</b><span>{groupName(t.group)}</span></Link><button className="btn small ghost" onClick={() => setMark("learned", t.id, true)}>Done</button></li>
                ))}
              </ul>
            ) : (
              <p className="meta">{!view.left ? "You have learned everything in this plan." : view.doneToday >= plan.perDay ? "Today is done." : "Not a study day."}{next && ` Next: ${long(next.date)}.`}</p>
            )}
          </section>
          {view.days.length > (todays.length ? 1 : 0) && (
            <section className="panel">
              <h2>Coming up</h2>
              <ol className="agenda">
                {view.days.filter((d) => d.date > today).slice(0, 10).map((d) => <li key={d.date}><time dateTime={d.date}>{long(d.date)}</time><span>{d.items.map((t) => t.title).join(", ")}</span></li>)}
              </ol>
            </section>
          )}
          <div className="actions spaced">
            <button className="btn" disabled={!view.days.length} onClick={() => download("react-study-plan.ics", toIcs(view.days), "text/calendar")}>Add to calendar (.ics)</button>
            <button className="btn ghost" onClick={() => setEditing(true)}>Change plan</button>
            <button className="btn ghost" onClick={() => { if (window.confirm("Delete this study plan? What you have learned is kept.")) removeState("plan", "main"); }}>Delete plan</button>
          </div>
        </>
      )}
    </div>
  );
}
