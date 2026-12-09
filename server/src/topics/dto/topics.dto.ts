import { z } from 'zod';

export const CreateCustomTopicDtoSchema = z.object({
  query: z.string().min(1),
  externalId: z.string().optional(),
});

export const GetTopicsQueryDtoSchema = z.object({
  kind: z.enum(['wiki', 'movie', 'tv', 'custom']).optional(),
});

export const SearchTopicsQueryDtoSchema = z.object({
  q: z.string().min(1),
});

export type CreateCustomTopicDto = z.infer<typeof CreateCustomTopicDtoSchema>;
export type GetTopicsQueryDto = z.infer<typeof GetTopicsQueryDtoSchema>;
export type SearchTopicsQueryDto = z.infer<typeof SearchTopicsQueryDtoSchema>;
