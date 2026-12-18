import api from "./api";

export const getPatientDashboard = async () =>
  (await api.get("/patient/dashboard")).data;

export const getPatientProfile = async () =>
  (await api.get("/patient/profile")).data;

export const updatePatientProfile = async (payload) =>
  (await api.put("/patient/profile", payload)).data;

export const clearOptionalProfile = async () =>
  (await api.delete("/patient/profile/optional")).data;

export const getMedicalRecords = async () =>
  (await api.get("/patient/records")).data;

export const addMedicalRecord = async (payload) =>
  (await api.post("/patient/records", payload)).data;

export const deleteMedicalRecord = async (id) =>
  (await api.delete(`/patient/records/${id}`)).data;

export const getPatientPrescriptions = async () =>
  (await api.get("/patient/prescriptions")).data;

export const submitReview = async (payload) =>
  (await api.post("/patient/reviews", payload)).data;
