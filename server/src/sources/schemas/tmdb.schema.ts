import { z } from 'zod';

// Common schemas
const TMDBMediaSchema = z.object({
  id: z.number(),
  title: z.string().optional(),
  name: z.string().optional(),
  overview: z.string().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  popularity: z.number().optional(),
  vote_average: z.number().optional(),
  release_date: z.string().optional(),
  first_air_date: z.string().optional(),
  media_type: z.string().optional(),
});

// Trending response
export const TrendingResponseSchema = z.object({
  results: z.array(TMDBMediaSchema),
  page: z.number(),
  total_pages: z.number(),
  total_results: z.number(),
});

// Search multi response
export const SearchMultiResponseSchema = z.object({
  results: z.array(TMDBMediaSchema),
  page: z.number(),
  total_pages: z.number(),
  total_results: z.number(),
});

// Movie details with credits and images
const CastMemberSchema = z.object({
  id: z.number(),
  name: z.string(),
  character: z.string().optional(),
  profile_path: z.string().nullable().optional(),
  order: z.number().optional(),
});

const CrewMemberSchema = z.object({
  id: z.number(),
  name: z.string(),
  job: z.string(),
  department: z.string(),
});

const GenreSchema = z.object({
  id: z.number(),
  name: z.string(),
});

const ImageSchema = z.object({
  file_path: z.string(),
  width: z.number(),
  height: z.number(),
  vote_average: z.number().optional(),
});

export const MovieDetailsSchema = z.object({
  id: z.number(),
  title: z.string(),
  original_title: z.string().optional(),
  overview: z.string().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  popularity: z.number(),
  vote_average: z.number(),
  release_date: z.string().optional(),
  runtime: z.number().optional(),
  genres: z.array(GenreSchema).optional(),
  credits: z
    .object({
      cast: z.array(CastMemberSchema).optional(),
      crew: z.array(CrewMemberSchema).optional(),
    })
    .optional(),
  images: z
    .object({
      backdrops: z.array(ImageSchema).optional(),
      posters: z.array(ImageSchema).optional(),
    })
    .optional(),
});

// TV details (similar structure)
export const TVDetailsSchema = z.object({
  id: z.number(),
  name: z.string(),
  original_name: z.string().optional(),
  overview: z.string().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  popularity: z.number(),
  vote_average: z.number(),
  first_air_date: z.string().optional(),
  genres: z.array(GenreSchema).optional(),
  credits: z
    .object({
      cast: z.array(CastMemberSchema).optional(),
      crew: z.array(CrewMemberSchema).optional(),
    })
    .optional(),
  images: z
    .object({
      backdrops: z.array(ImageSchema).optional(),
      posters: z.array(ImageSchema).optional(),
    })
    .optional(),
});

export type TMDBMedia = z.infer<typeof TMDBMediaSchema>;
export type MovieDetails = z.infer<typeof MovieDetailsSchema>;
export type TVDetails = z.infer<typeof TVDetailsSchema>;
