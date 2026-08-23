import { z } from "zod";
import { objectId } from "../../middleware/validate.js";

export const idParam = z.object({ id: objectId });

export const createJobSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required"),
  location: z.string().trim().min(1, "Location is required"),
  coordinates: z
    .array(z.coerce.number())
    .length(2, "Coordinates must be [latitude, longitude]"),
  level: z.string().trim().min(1, "Level is required"),
  salary: z.coerce.number().nonnegative("Salary cannot be negative"),
  date: z.coerce.date(),
  startingTime: z.string().min(1, "Starting time is required"),
  endingTime: z.string().min(1, "Ending time is required"),
  preferences: z.string().optional(),
});

export const blockSchema = z.object({ blocked: z.boolean() });
export const hideSchema = z.object({ hidden: z.boolean() });
