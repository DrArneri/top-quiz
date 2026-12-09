import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { WikipediaClient } from '../sources/wikipedia.client.js';
import { TMDBClient } from '../sources/tmdb.client.js';
import { PopularityService } from '../popularity/popularity.service.js';

export interface RefreshResult {
  topics: Array<{ id: string; title: string; kind: string; popularityScore: number }>;
  warnings: string[];
  timestamp: Date;
}

@Injectable()
export class TopicsService {
  private readonly logger = new Logger(TopicsService.name);

  constructor(
    private prisma: PrismaService,
    private wikipediaClient: WikipediaClient,
    private tmdbClient: TMDBClient,
    private popularityService: PopularityService,
  ) {}

  /**
   * Refresh topics: fetch Wikipedia top articles and TMDB trending, compute popularity.
   */
  async refreshTopics(): Promise<RefreshResult> {
    const warnings: string[] = [];
    const topics: Array<{ id: string; title: string; kind: string; popularityScore: number }> = [];

    try {
      // Fetch Wikipedia top articles
      const wikiArticles = await this.wikipediaClient.getTopArticles();
      this.logger.log(`Fetched ${wikiArticles.length} Wikipedia articles`);

      // Create topics from Wikipedia articles with pageviews
      for (const article of wikiArticles.slice(0, 20)) {
        // Limit to top 20
        try {
          const title = article.article.replace(/_/g, ' ');
          const { score, breakdown } = this.popularityService.computePopularity({
            wikiViews: article.views,
            sourceUrls: {
              wikiViews: `https://ru.wikipedia.org/wiki/${article.article}`,
            },
          });

          const topic = await this.prisma.topic.create({
            data: {
              title,
              kind: 'wiki',
              popularityScore: score,
              popularityBreakdown: this.popularityService.serializeBreakdown(breakdown),
            },
          });

          topics.push({
            id: topic.id,
            title: topic.title,
            kind: topic.kind,
            popularityScore: topic.popularityScore,
          });
        } catch (error) {
          warnings.push(`Failed to create topic for ${article.article}: ${error}`);
        }
      }

      // Fetch TMDB trending movies
      if (this.tmdbClient.isAvailable()) {
        const trendingMovies = await this.tmdbClient.getTrendingMovies();
        this.logger.log(`Fetched ${trendingMovies.length} trending movies`);

        for (const movie of trendingMovies.slice(0, 10)) {
          // Limit to top 10
          try {
            const title = movie.title || movie.name || `Movie ${movie.id}`;
            const { score, breakdown } = this.popularityService.computePopularity({
              tmdbTrending: movie.popularity,
              sourceUrls: {
                tmdbTrending: `https://www.themoviedb.org/movie/${movie.id}`,
              },
            });

            const posterUrl = this.tmdbClient.getImageUrl(movie.poster_path);

            const topic = await this.prisma.topic.create({
              data: {
                title,
                kind: 'movie',
                externalId: String(movie.id),
                popularityScore: score,
                popularityBreakdown: this.popularityService.serializeBreakdown(breakdown),
                posterUrl,
              },
            });

            topics.push({
              id: topic.id,
              title: topic.title,
              kind: topic.kind,
              popularityScore: topic.popularityScore,
            });
          } catch (error) {
            warnings.push(`Failed to create topic for movie ${movie.id}: ${error}`);
          }
        }

        // Fetch TMDB trending TV shows
        const trendingTV = await this.tmdbClient.getTrendingTV();
        this.logger.log(`Fetched ${trendingTV.length} trending TV shows`);

        for (const show of trendingTV.slice(0, 10)) {
          // Limit to top 10
          try {
            const title = show.name || show.title || `TV ${show.id}`;
            const { score, breakdown } = this.popularityService.computePopularity({
              tmdbTrending: show.popularity,
              sourceUrls: {
                tmdbTrending: `https://www.themoviedb.org/tv/${show.id}`,
              },
            });

            const posterUrl = this.tmdbClient.getImageUrl(show.poster_path);

            const topic = await this.prisma.topic.create({
              data: {
                title,
                kind: 'tv',
                externalId: String(show.id),
                popularityScore: score,
                popularityBreakdown: this.popularityService.serializeBreakdown(breakdown),
                posterUrl,
              },
            });

            topics.push({
              id: topic.id,
              title: topic.title,
              kind: topic.kind,
              popularityScore: topic.popularityScore,
            });
          } catch (error) {
            warnings.push(`Failed to create topic for TV show ${show.id}: ${error}`);
          }
        }
      } else {
        warnings.push('TMDB API key not configured - movies and TV shows unavailable');
      }
    } catch (error) {
      this.logger.error(`Failed to refresh topics: ${error}`);
      throw error;
    }

    return {
      topics,
      warnings,
      timestamp: new Date(),
    };
  }

  /**
   * Get all topics, optionally filtered by kind.
   */
  async getTopics(kind?: string) {
    const where = kind ? { kind } : {};

    return this.prisma.topic.findMany({
      where,
      orderBy: { popularityScore: 'desc' },
      select: {
        id: true,
        title: true,
        kind: true,
        popularityScore: true,
        popularityBreakdown: true,
        posterUrl: true,
        createdAt: true,
      },
    });
  }

  /**
   * Search for topics via Wikipedia search and TMDB search.
   */
  async searchTopics(query: string) {
    const results: Array<{
      title: string;
      kind: string;
      externalId?: string;
      description?: string;
      posterUrl?: string;
    }> = [];

    // Search Wikipedia (using article details as a proxy for search)
    try {
      const wikiArticles = await this.wikipediaClient.getArticleDetails([query]);
      for (const article of wikiArticles) {
        results.push({
          title: article.title,
          kind: 'wiki',
          description: article.description || article.extract?.substring(0, 200),
        });
      }
    } catch (error) {
      this.logger.error(`Wikipedia search failed: ${error}`);
    }

    // Search TMDB
    if (this.tmdbClient.isAvailable()) {
      try {
        const tmdbResults = await this.tmdbClient.searchMulti(query);
        for (const result of tmdbResults.slice(0, 5)) {
          const kind = result.media_type === 'movie' ? 'movie' : 'tv';
          results.push({
            title: result.title || result.name || '',
            kind,
            externalId: String(result.id),
            description: result.overview?.substring(0, 200),
            posterUrl: this.tmdbClient.getImageUrl(result.poster_path) || undefined,
          });
        }
      } catch (error) {
        this.logger.error(`TMDB search failed: ${error}`);
      }
    }

    return results;
  }

  /**
   * Create a custom topic from user query.
   */
  async createCustomTopic(query: string, externalId?: string) {
    // Try to find the topic via search first
    const searchResults = await this.searchTopics(query);

    if (searchResults.length === 0) {
      throw new NotFoundException('No topics found for the given query');
    }

    // If externalId provided, use that specific result
    const selectedResult = externalId
      ? searchResults.find((r) => r.externalId === externalId)
      : searchResults[0];

    if (!selectedResult) {
      throw new NotFoundException('Topic not found with the provided externalId');
    }

    // Compute popularity based on available signals
    let wikiViews: number | undefined;
    let tmdbTrending: number | undefined;

    if (selectedResult.kind === 'wiki') {
      // Fetch 7-day pageviews
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      wikiViews = (await this.wikipediaClient.getArticlePageviews(
        selectedResult.title,
        startDate,
        endDate,
      )) || undefined;
    } else if (selectedResult.externalId && this.tmdbClient.isAvailable()) {
      // Fetch TMDB details for popularity
      const id = parseInt(selectedResult.externalId);
      if (selectedResult.kind === 'movie') {
        const details = await this.tmdbClient.getMovieDetails(id);
        tmdbTrending = details?.popularity;
      } else {
        const details = await this.tmdbClient.getTVDetails(id);
        tmdbTrending = details?.popularity;
      }
    }

    const { score, breakdown } = this.popularityService.computePopularity({
      wikiViews,
      tmdbTrending,
    });

    const topic = await this.prisma.topic.create({
      data: {
        title: selectedResult.title,
        kind: 'custom',
        externalId: selectedResult.externalId,
        popularityScore: score,
        popularityBreakdown: this.popularityService.serializeBreakdown(breakdown),
        posterUrl: selectedResult.posterUrl,
      },
    });

    return topic;
  }

  /**
   * Get topic by ID with full details (sources, materials, popularity breakdown).
   */
  async getTopicById(id: string) {
    const topic = await this.prisma.topic.findUnique({
      where: { id },
      include: {
        sources: {
          include: {
            materials: true,
          },
        },
      },
    });

    if (!topic) {
      throw new NotFoundException(`Topic with ID ${id} not found`);
    }

    // Deserialize popularity breakdown
    let breakdown = null;
    if (topic.popularityBreakdown) {
      try {
        breakdown = this.popularityService.deserializeBreakdown(topic.popularityBreakdown);
      } catch (error) {
        this.logger.error(`Failed to deserialize popularity breakdown: ${error}`);
      }
    }

    return {
      ...topic,
      popularityBreakdownParsed: breakdown,
    };
  }
}
