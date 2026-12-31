import jwt from "jsonwebtoken";
import User from "../models/User.js";

export function authenticate(required = true) {
  return async (request, response, next) => {
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!token) {
      if (!required) return next();
      return response.status(401).json({ message: "Authentication required." });
    }

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub);

      if (!user || !user.isActive) {
        return response.status(401).json({ message: "User is inactive or unavailable." });
      }

      request.user = user;
      return next();
    } catch (_error) {
      return response.status(401).json({ message: "Invalid or expired token." });
    }
  };
}

export function authorize(...allowedRoles) {
  return (request, response, next) => {
    if (!request.user || !allowedRoles.includes(request.user.role)) {
      return response.status(403).json({ message: "Forbidden for this role." });
    }
    return next();
  };
}
