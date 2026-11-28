import Complaint from "./complaints.model.js";
import { ApiError } from "@nurseconnect/common";
import { attachAccounts } from "../../clients/identity.js";

export function create(data) {
  return Complaint.create(data);
}

export async function listAll() {
  const complaints = await Complaint.find({}).sort({ createdAt: -1 });
  return attachAccounts(complaints, [
    { path: "nurse", kind: "nurses", select: "name email phone image" },
    { path: "user", kind: "users", select: "name email image role" },
  ]);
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
