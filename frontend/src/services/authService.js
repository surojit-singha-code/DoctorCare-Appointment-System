import api from "./api";

export const registerUser = async (userData) =>
  (await api.post("/auth/register", userData)).data;

export const loginUser = async (credentials) =>
  (await api.post("/auth/login", credentials)).data;

export const getMe = async () => (await api.get("/auth/me")).data;

export const changePassword = async (payload) =>
  (await api.put("/auth/change-password", payload)).data;

export const updateAccountSettings = async (payload) =>
  (await api.put("/auth/settings", payload)).data;
