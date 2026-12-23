import { z } from "zod";

export const completeTutorialSchema = z.object({
  submittedCode: z.string().min(1).max(15000),
});
