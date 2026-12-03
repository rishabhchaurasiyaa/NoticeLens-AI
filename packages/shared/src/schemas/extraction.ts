import { z } from "zod";
import { parseNoticeDate } from "../utils/date.js";
import { SafeHttpUrlSchema } from "../utils/url.js";

export const NOTICE_CATEGORIES = [
  "academic",
  "hackathon",
  "internship",
  "workshop",
  "scholarship",
  "competition",
  "event",
  "other",
] as const;

export const NOTICE_MODES = ["in_person", "online", "hybrid", "unknown"] as const;

export const NoticeCategorySchema = z.enum(NOTICE_CATEGORIES);
export const NoticeModeSchema = z.enum(NOTICE_MODES);

export const NoticeDateStringSchema = z.string().refine((val) => parseNoticeDate(val) !== null, {
  message: "Must be a valid ISO 8601 date (YYYY-MM-DD) or datetime",
});

export const EvidenceSnippetSchema = z.object({
  field: z.string().trim().min(1),
  text: z.string().trim().min(1),
  page: z.number().int().positive().nullable(),
});

export const NoticeExtractedSchema = z.object({
  title: z.string().trim().min(1),
  category: NoticeCategorySchema,
  organizer: z.string().trim().min(1).nullable(),
  summary: z.string().trim().min(1),
  description: z.string().trim().min(1).nullable(),
  eventStart: NoticeDateStringSchema.nullable(),
  eventEnd: NoticeDateStringSchema.nullable(),
  registrationDeadline: NoticeDateStringSchema.nullable(),
  venue: z.string().trim().min(1).nullable(),
  mode: NoticeModeSchema,
  eligibility: z.array(z.string().trim().min(1)),
  requiredActions: z.array(z.string().trim().min(1)),
  sourceLinks: z.array(SafeHttpUrlSchema),
  contactDetails: z.array(z.string().trim().min(1)),
  uncertainties: z.array(z.string().trim().min(1)),
  evidenceSnippets: z.array(EvidenceSnippetSchema),
});

export const NoticeExtractedPatchSchema = NoticeExtractedSchema.partial().refine(
  (patch) => Object.values(patch).some((value) => value !== undefined),
  { message: "At least one field must be provided when updating extracted details" },
);

export type NoticeCategory = z.infer<typeof NoticeCategorySchema>;
export type NoticeMode = z.infer<typeof NoticeModeSchema>;
export type EvidenceSnippet = z.infer<typeof EvidenceSnippetSchema>;
export type NoticeExtracted = z.infer<typeof NoticeExtractedSchema>;
export type NoticeExtractedPatch = z.infer<typeof NoticeExtractedPatchSchema>;
