import { authenticateUser, registerUser } from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authCookieName, authCookieOptions, signAuthToken } from "../utils/auth.js";
import { User } from "../models/User.js";

function sendSession(user, res, status = 200) {
  const token = signAuthToken(user.id);
  const maxAge = 24 * 60 * 60 * 1000;
  res.cookie(authCookieName, token, { ...authCookieOptions(), maxAge });
  res.status(status).json({ user });
}

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body || {});
  sendSession(user, res, 201);
});

export const login = asyncHandler(async (req, res) => {
  const user = await authenticateUser(req.body || {});
  sendSession(user, res);
});

export const logout = (req, res) => {
  res.clearCookie(authCookieName, authCookieOptions());
  res.status(204).end();
};

export const currentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).select("name email");
  if (!user) {
    res.clearCookie(authCookieName, authCookieOptions());
    return res.status(401).json({ error: "Account no longer exists" });
  }
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});
