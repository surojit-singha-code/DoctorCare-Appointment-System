export const BRAND = {
  appName: "Doctor Care Appointment System",
  shortName: "Doctor Care",
  repositoryName: "DoctorCare-Appointment-System",
  packageName: "doctorcare-appointment-system",
  technicalIdentifier: "DoctorCareAppointmentSystem",
  repositoryUrl: "https://github.com/surojit-singha-code/DoctorCare-Appointment-System",
  gitRemoteUrl: "https://github.com/surojit-singha-code/DoctorCare-Appointment-System.git",
  getPageTitle(pageTitle) {
    return pageTitle ? `${pageTitle} | ${this.appName}` : this.appName;
  },
};

export const ROLE_HOME = {
  user: "/patient/dashboard",
  doctor: "/doctor/dashboard",
  admin: "/admin/dashboard",
};
