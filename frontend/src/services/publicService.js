import api from "./api";

export const getPublicInfo = async () =>
  (await api.get("/public/info")).data;
