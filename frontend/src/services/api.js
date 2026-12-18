import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("doctorcare_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired token: clear the stale session and ask for login again
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !error.config.url.startsWith("/auth")) {
    localStorage.removeItem("doctorcare_token");
    localStorage.removeItem("doctorcare_user");
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export default api;
