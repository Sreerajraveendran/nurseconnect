import Complaint from "./complaints.model.js";
import { ApiError } from "@nurseconnect/common";

export function create(data) {
  return Complaint.create(data);
}

export function listAll() {
  return Complaint.find({})
    .populate("nurse", "name email phone image")
    .populate("user", "name email image role")
    .sort({ createdAt: -1 });
}

export function listByAuthor({ nurse, user }) {
  const filter = nurse ? { nurse } : { user };
  return Complaint.find(filter).sort({ createdAt: -1 });
}

export async function setRead(id, read) {
  const complaint = await Complaint.findByIdAndUpdate(id, { read }, { new: true });
  if (!complaint) throw ApiError.notFound("Complaint not found");
  return complaint;
}
