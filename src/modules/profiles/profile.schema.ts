import { z } from "zod";

export const onboardingSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain letters, numbers, and underscores",
    ),
  headline: z.string().max(100).optional().default("DEVTHER Member"),
  bio: z.string().max(500).optional().default(""),
  country: z.string().optional().default("Global"),
  timezone: z.string(),
  status: z.enum(["STUDENT", "GRADUATE", "PROFESSIONAL", "MENTOR", "EDUCATOR"]),
  universityId: z.string().optional(),
  skills: z.array(z.string()).default([]),
  interests: z.array(z.string()).default([]),
  testRole: z
    .enum([
      "SUPER_ADMIN",
      "PLATFORM_ADMIN",
      "COMMUNITY_MOD",
      "ORG_ADMIN",
      "UNI_ADMIN",
      "MENTOR",
      "RECRUITER",
      "MEMBER",
      "STUDENT",
      "GRADUATE",
      "PROFESSIONAL",
    ])
    .optional(),
  testRoleKey: z.string().optional(),
});

export type OnboardingData = z.infer<typeof onboardingSchema>;
