import { z } from "zod";
import { EvidenceSnippetSchema } from "./extraction.js";

export const QuestionRequestSchema = z.object({
  question: z.string().trim().min(1).max(1000),
});

export const QuestionResponseSchema = z.object({
  answerable: z.boolean(),
  answer: z.string().trim().min(1),
  evidence: z.array(EvidenceSnippetSchema),
});

export type QuestionRequest = z.infer<typeof QuestionRequestSchema>;
export type QuestionResponse = z.infer<typeof QuestionResponseSchema>;
