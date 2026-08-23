import asyncHandler from "../../utils/asyncHandler.js";
import env from "../../config/env.js";
import { ROLES } from "../../middleware/authorize.js";
import * as complaintsService from "./complaints.service.js";

export const create = asyncHandler(async (req, res) => {
  const { role, id } = req.principal;

  // The complainant is whoever is signed in, resolved to the right reference.
  const author = role === ROLES.NURSE ? { nurse: id } : { user: id };

  // Stored as "uploads/<file>" with forward slashes. Multer's `file.path` uses
  // the OS separator, which produced backslashes in URLs on Windows.
  const images = (req.files ?? []).map(
    (file) => `${env.UPLOAD_DIR}/${file.filename}`,
  );

  const complaint = await complaintsService.create({
    complaint: req.body.complaint,
    ...author,
    images,
  });

  res.status(201).json({
    success: true,
    message: "Complaint submitted successfully",
    data: complaint,
  });
});

export const listAll = asyncHandler(async (req, res) => {
  const { role, id } = req.principal;

  // Complaints are moderation records: only admins see everyone's.
  const complaints =
    role === ROLES.ADMIN
      ? await complaintsService.listAll()
      : await complaintsService.listByAuthor(
          role === ROLES.NURSE ? { nurse: id } : { user: id },
        );

  res.status(200).json({ success: true, data: complaints });
});

export const setRead = asyncHandler(async (req, res) => {
  const complaint = await complaintsService.setRead(req.params.id, req.body.read);
  res.status(200).json({
    success: true,
    message: "Read status updated",
    data: complaint,
  });
});
