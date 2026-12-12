import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ROLE_HOME } from "./ProtectedRoute";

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
