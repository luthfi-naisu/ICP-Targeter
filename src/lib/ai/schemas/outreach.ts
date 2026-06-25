import { z } from "zod";

export const outreachSchema = z.object({
  outreachCampaign: z.object({
    subjectLine: z.string().max(75),
    executiveSummary: z.string(),
    identifiedPainPoints: z.array(z.string()),
    proposedCreativeAngle: z.string(),
    emailSequenceDrafts: z.array(
      z.object({
        day: z.number(),
        bodyContent: z.string(),
        callToAction: z.string(),
      })
    ),
  }),
});

export type OutreachSchemaOutput = z.infer<typeof outreachSchema>;

export const icpCriteriaSchema = z.object({
  industries: z.array(z.string()).optional(),
  employeeRange: z
    .object({ min: z.number(), max: z.number() })
    .optional(),
  revenueRange: z
    .object({ min: z.number(), max: z.number() })
    .optional(),
  locations: z.array(z.string()).optional(),
  technographics: z.array(z.string()).optional(),
  growthSignals: z.array(z.string()).optional(),
  summary: z.string().optional(),
});

export type IcpCriteriaOutput = z.infer<typeof icpCriteriaSchema>;
