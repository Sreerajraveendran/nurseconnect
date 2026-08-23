import asyncHandler from "../../utils/asyncHandler.js";
import * as nursesService from "./nurses.service.js";

/**
 * Certificate fields accepted by the profile update endpoint, mapped to the
 * multipart field name the client sends.
 */
const FILE_FIELDS = [
  "image",
  "SSLCcertificate",
  "HScertificate",
  "Nursingcertificate",
  "experienceCertificate",
];

/**
 * Nurse media is persisted as a bare filename (the frontend prepends
 * `${BASE_URL}/uploads/`), unlike recruiter images which store a rooted
 * `/uploads/...` path. Preserved as-is so existing records keep resolving.
 */
function collectUploadedFilenames(files) {
  if (!files) return {};

  return FILE_FIELDS.reduce((acc, field) => {
    const uploaded = files[field]?.[0];
    if (uploaded) acc[field] = uploaded.filename;
    return acc;
  }, {});
}

export const register = asyncHandler(async (req, res) => {
  const { nurse, token } = await nursesService.register(req.body);
  res.status(201).json({ success: true, data: nurse, token });
});

export const login = asyncHandler(async (req, res) => {
  const { nurse, token } = await nursesService.login(req.body);
  res.status(200).json({
    success: true,
    message: "Login success",
    data: nurse,
    token,
  });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: req.principal.account });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const nurse = await nursesService.updateProfile(req.params.id, {
    ...req.body,
    ...collectUploadedFilenames(req.files),
  });

  // Historic shape: this endpoint returned the document under `message`.
  res.status(200).json({ status: true, message: nurse, data: nurse });
});

export const setVerified = asyncHandler(async (req, res) => {
  const nurse = await nursesService.setVerified(req.params.id, req.body.verified);
  res.status(200).json({ success: true, data: nurse });
});

export const setBlocked = asyncHandler(async (req, res) => {
  const nurse = await nursesService.setBlocked(req.params.id, req.body.blocked);
  res.status(200).json({ success: true, data: nurse });
});

export const setAgreement = asyncHandler(async (req, res) => {
  const nurse = await nursesService.setAgreement(req.params.id, req.body.agreement);
  res.status(200).json({ success: true, data: nurse });
});

export const count = asyncHandler(async (_req, res) => {
  const total = await nursesService.count();
  res.status(200).json({ total });
});

export const listAll = asyncHandler(async (_req, res) => {
  const nurses = await nursesService.listAll();
  res.status(200).json(nurses);
});

export const getById = asyncHandler(async (req, res) => {
  const nurse = await nursesService.findById(req.params.id);
  res.status(200).json(nurse);
});
