import api from "./api";

export const getAdminOverview = async () =>
  (await api.get("/admin/overview")).data;

export const getAdminDoctors = async () =>
  (await api.get("/admin/doctors")).data;

export const createAdminDoctor = async (payload) =>
  (await api.post("/admin/doctors", payload)).data;

export const updateAdminDoctor = async (id, payload) =>
  (await api.put(`/admin/doctors/${id}`, payload)).data;

export const setAdminDoctorApproval = async (id, status) =>
  (await api.put(`/admin/doctors/${id}/approval`, { status })).data;

export const removeAdminDoctor = async (id) =>
  (await api.delete(`/admin/doctors/${id}`)).data;

export const getAdminPatients = async () =>
  (await api.get("/admin/patients")).data;

export const getAdminPatientDetail = async (id) =>
  (await api.get(`/admin/patients/${id}`)).data;

export const toggleAdminPatientStatus = async (id, isActive) =>
  (await api.put(`/admin/patients/${id}/status`, { isActive })).data;

export const cancelAdminAppointment = async (id, reason) =>
  (await api.put(`/admin/appointments/${id}/cancel`, { reason })).data;

export const getAdminSpecializations = async () =>
  (await api.get("/admin/specializations")).data;

export const createAdminSpecialization = async (payload) =>
  (await api.post("/admin/specializations", payload)).data;

export const updateAdminSpecialization = async (id, payload) =>
  (await api.put(`/admin/specializations/${id}`, payload)).data;

export const deleteAdminSpecialization = async (id) =>
  (await api.delete(`/admin/specializations/${id}`)).data;

export const getAdminReviews = async () =>
  (await api.get("/admin/reviews")).data;

export const moderateAdminReview = async (id, payload) =>
  (await api.put(`/admin/reviews/${id}/moderate`, payload)).data;

export const getAdminReports = async () =>
  (await api.get("/admin/reports")).data;

export const downloadAdminReportCSV = async (type) => {
  const response = await api.get("/admin/reports/export", {
    params: { type },
    responseType: "blob",
  });
  return response.data;
};

export const getAdminSettings = async () =>
  (await api.get("/admin/settings")).data;

export const updateAdminSettings = async (payload) =>
  (await api.put("/admin/settings", payload)).data;
