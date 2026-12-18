import api from "./api";

export const getNotifications = async () =>
  (await api.get("/notifications")).data;

export const markNotificationRead = async (id) =>
  (await api.put(`/notifications/${id}/read`)).data;

export const markAllNotificationsRead = async () =>
  (await api.put("/notifications/read-all")).data;
