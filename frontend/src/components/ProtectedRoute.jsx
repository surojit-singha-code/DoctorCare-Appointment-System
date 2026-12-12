import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ROLE_HOME } from "../constants/brand";
import { useAuth } from "../hooks/useAuth";

function ProtectedRoute({ role }) {
  const { isLoggedIn, user } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (role && user?.role !== role) {
    return <Navigate to={ROLE_HOME[user?.role] || "/"} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
