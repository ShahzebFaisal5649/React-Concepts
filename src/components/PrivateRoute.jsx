import { useContext } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { UserContext } from "../context/UserContext";

// A guard for pages that need an account. While the session is still being checked it shows a
// placeholder: redirecting too early would sign people out on every reload.
export function PrivateRoute() {
  const { user, loading } = useContext(UserContext);
  const location = useLocation();
  if (loading) return <div className="page skeleton" aria-busy="true"><span /><span /><span /></div>;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
export default PrivateRoute;
