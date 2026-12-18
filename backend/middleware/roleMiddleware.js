module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    const label = allowedRoles.map((r) => (r === "user" ? "patient" : r)).join(" or ");
    return res.status(403).json({ message: `Only ${label} accounts can access this resource` });
  }
  next();
};
