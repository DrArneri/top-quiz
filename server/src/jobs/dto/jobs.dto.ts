import { z } from 'zod';

export const CreateJobDtoSchema = z.object({
  topicId: z.string(),
  useLlm: z.boolean().optional().default(false),
  simulateFailure: z.string().optional(),
});

export type CreateJobDto = z.infer<typeof CreateJobDtoSchema>;
