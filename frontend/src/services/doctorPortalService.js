import api from "./api";

export const getDoctorDashboard = async () =>
  (await api.get("/doctor/dashboard")).data;

export const getDoctorOwnProfile = async () =>
  (await api.get("/doctor/profile")).data;

export const updateDoctorOwnProfile = async (payload) =>
  (await api.put("/doctor/profile", payload)).data;

export const getDoctorAppointments = async () =>
  (await api.get("/doctor/appointments")).data;

export const acceptDoctorAppointment = async (id) =>
  (await api.put(`/doctor/appointments/${id}/accept`)).data;

export const rejectDoctorAppointment = async (id, reason) =>
  (await api.put(`/doctor/appointments/${id}/reject`, { reason })).data;

export const completeDoctorAppointment = async (id, payload = {}) =>
  (await api.put(`/doctor/appointments/${id}/complete`, payload)).data;

export const cancelDoctorAppointment = async (id, reason) =>
  (await api.put(`/doctor/appointments/${id}/cancel`, { reason })).data;

export const rescheduleDoctorAppointment = async (id, payload) =>
  (await api.put(`/doctor/appointments/${id}/reschedule`, payload)).data;

export const updateDoctorRemarks = async (id, payload) =>
  (await api.put(`/doctor/appointments/${id}/remarks`, payload)).data;

export const getDoctorPatients = async () =>
  (await api.get("/doctor/patients")).data;

export const getDoctorPatientDetail = async (patientId) =>
  (await api.get(`/doctor/patients/${patientId}`)).data;

export const getDoctorAvailability = async () =>
  (await api.get("/doctor/availability")).data;

export const updateDoctorAvailability = async (payload) =>
  (await api.put("/doctor/availability", payload)).data;

export const blockDoctorSlot = async (payload) =>
  (await api.post("/doctor/availability/block-slot", payload)).data;

export const unblockDoctorSlot = async (payload) =>
  (await api.delete("/doctor/availability/block-slot", { data: payload })).data;

export const getDoctorPrescriptions = async () =>
  (await api.get("/doctor/prescriptions")).data;

export const saveDoctorPrescription = async (payload) =>
  (await api.post("/doctor/prescriptions", payload)).data;

export const getDoctorReviews = async () =>
  (await api.get("/doctor/reviews")).data;

export const reportDoctorReview = async (id, reason) =>
  (await api.put(`/doctor/reviews/${id}/report`, { reason })).data;

export const getDoctorEarnings = async () =>
  (await api.get("/doctor/earnings")).data;
