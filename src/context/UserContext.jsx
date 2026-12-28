import { createContext, useEffect, useMemo } from "react";
import { init, useLearner } from "../store/learner";

// 1. Create the User Context box.
export const UserContext = createContext({ user: null, loading: true });

// 2. The Provider asks the server who is signed in, once, and shares the answer with any component.
export function UserProvider({ children }) {
  const user = useLearner((s) => s.user);
  const loading = useLearner((s) => s.loading);

  useEffect(() => { init(); }, []);

  // useMemo: a new object only when user or loading change, so consumers do not re-render for nothing.
  const value = useMemo(() => ({ user, loading }), [user, loading]);

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
