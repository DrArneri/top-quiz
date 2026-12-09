import { z } from 'zod';

// Top articles response schema
export const TopArticleSchema = z.object({
  article: z.string(),
  views: z.number(),
  rank: z.number(),
});

export const TopArticlesResponseSchema = z.object({
  items: z.array(
    z.object({
      articles: z.array(TopArticleSchema),
    })
  ),
});

// Article details response schema
export const ArticlePageSchema = z.object({
  pageid: z.number().optional(),
  title: z.string(),
  extract: z.string().optional(),
  description: z.string().optional(),
  canonicalurl: z.string().optional(),
  missing: z.boolean().optional(),
  thumbnail: z
    .object({
      source: z.string(),
      width: z.number(),
      height: z.number(),
    })
    .optional(),
  categories: z
    .array(
      z.object({
        title: z.string(),
      })
    )
    .optional(),
  links: z
    .array(
      z.object({
        title: z.string(),
      })
    )
    .optional(),
});

export const ArticleDetailsResponseSchema = z.object({
  query: z.object({
    pages: z.array(ArticlePageSchema),
  }),
  continue: z.record(z.string()).optional(),
});

// Pageviews response schema
export const PageviewsItemSchema = z.object({
  project: z.string(),
  article: z.string(),
  granularity: z.string(),
  timestamp: z.string(),
  views: z.number(),
});

export const PageviewsResponseSchema = z.object({
  items: z.array(PageviewsItemSchema),
});

export type TopArticle = z.infer<typeof TopArticleSchema>;
export type ArticlePage = z.infer<typeof ArticlePageSchema>;
export type PageviewsItem = z.infer<typeof PageviewsItemSchema>;
