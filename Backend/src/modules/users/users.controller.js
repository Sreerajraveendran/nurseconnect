import asyncHandler from "../../utils/asyncHandler.js";
import ApiError from "../../utils/ApiError.js";
import { publicPath } from "../../middleware/upload.js";
import * as usersService from "./users.service.js";
import { ROLES } from "../../middleware/authorize.js";

export const register = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest("A profile image is required");

  const { user, token } = await usersService.register({
    ...req.body,
    image: publicPath(req.file.filename),
  });

  res.status(201).json({ success: true, data: user, token });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await usersService.login(req.body);
  res.status(200).json({
    success: true,
    message: "Login success",
    data: user,
    token,
  });
});

/** Returns the signed-in caller, so the client never has to trust cached copies. */
export const me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: req.principal.account });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (req.file) updates.image = publicPath(req.file.filename);

  const user = await usersService.updateProfile(req.params.id, updates);
  res.status(200).json({ success: true, data: user });
});

export const setBlocked = asyncHandler(async (req, res) => {
  const user = await usersService.setBlocked(req.params.id, req.body.block);
  res.status(200).json({ success: true, data: user });
});

export const listAll = asyncHandler(async (_req, res) => {
  const users = await usersService.listAll();
  res.status(200).json({ data: users });
});

export const countUsers = asyncHandler(async (_req, res) => {
  const total = await usersService.countByRole(ROLES.USER);
  res.status(200).json({ total });
});

export const countHospitals = asyncHandler(async (_req, res) => {
  const total = await usersService.countByRole(ROLES.HOSPITAL);
  res.status(200).json({ total });
});

export const getById = asyncHandler(async (req, res) => {
  const user = await usersService.findById(req.params.id);
  res.status(200).json(user);
});
