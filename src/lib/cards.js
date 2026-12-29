// The review deck: one card per topic (its interview question) and one per quiz question you missed.
import { topics } from "../data/topics";
import { insights } from "../data/insights";
import { questions } from "../data/questions";

const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36);
export const questionCardId = (prompt) => `q-${hash(prompt)}`;

export const topicCards = topics.map((t) => ({ id: `t-${t.id}`, topicId: t.id, label: t.title, front: insights[t.id][1], back: insights[t.id][2], mistake: insights[t.id][0] }));
export const questionCards = questions.map((q) => ({ id: questionCardId(q.q), label: "Missed in a quiz", front: q.q, back: q.answer, mistake: q.why }));
