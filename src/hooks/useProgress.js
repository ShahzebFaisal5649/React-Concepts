import { setMark, useLearner } from "../store/learner";

// Topics the reader has marked as learned: saved in the account, or on this device when signed out.
const lists = new WeakMap();
const asList = (map) => lists.get(map) || lists.set(map, Object.keys(map)).get(map);
const toggle = (id) => setMark("learned", id);

export function useProgress() {
  return [useLearner((s) => asList(s.data.learned)), toggle];
}
