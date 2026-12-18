import { Navigate, Outlet } from "react-router-dom";
import { ROLE_HOME } from "../constants/brand";
import { useAuth } from "../hooks/useAuth";

/**
 * Ensures authenticated users are routed to their role-specific portal
 * instead of mixing Doctor/Admin/Patient into the public guest shell.
 */
export default function PublicRoute() {
  const { isLoggedIn, user } = useAuth();
  if (isLoggedIn && user?.role) {
    return <Navigate to={ROLE_HOME[user.role] || "/"} replace />;
  }
  return <Outlet />;
}
