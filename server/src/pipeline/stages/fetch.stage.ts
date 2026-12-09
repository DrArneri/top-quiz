import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { WikipediaClient } from '../../sources/wikipedia.client.js';
import { TMDBClient } from '../../sources/tmdb.client.js';
import { StageResult } from '../pipeline.types.js';

@Injectable()
export class FetchStage {
  private readonly logger = new Logger(FetchStage.name);

  constructor(
    private prisma: PrismaService,
    private wikipediaClient: WikipediaClient,
    private tmdbClient: TMDBClient,
  ) {}

  async execute(topicId: string, context: Record<string, any>): Promise<StageResult> {
    try {
      const topic = await this.prisma.topic.findUnique({ where: { id: topicId } });
      if (!topic) {
        return { status: 'failed', error: 'Topic not found' };
      }

      const warnings: string[] = [];
      const sources: Array<{ type: string; url: string; title: string; materials: any[] }> = [];

      // Fetch Wikipedia data
      if (topic.kind === 'wiki' || topic.kind === 'custom') {
        try {
          const articles = await this.wikipediaClient.getArticleDetails([topic.title]);

          if (articles.length > 0) {
            const article = articles[0];

            // Create Wikipedia source
            const wikiSource = await this.prisma.source.create({
              data: {
                topicId,
                type: 'wikipedia',
                url: article.canonicalurl || `https://ru.wikipedia.org/wiki/${topic.title.replace(/ /g, '_')}`,
                title: article.title,
              },
            });

            const materials: any[] = [];

            // Add extract as text material
            if (article.extract) {
              const textMaterial = await this.prisma.material.create({
                data: {
                  sourceId: wikiSource.id,
                  kind: 'text',
                  text: article.extract,
                },
              });
              materials.push(textMaterial);
            }

            // Add thumbnail as image material
            if (article.thumbnail) {
              const imageMaterial = await this.prisma.material.create({
                data: {
                  sourceId: wikiSource.id,
                  kind: 'image',
                  imageUrl: article.thumbnail.source,
                },
              });
              materials.push(imageMaterial);
            }

            sources.push({
              type: 'wikipedia',
              url: wikiSource.url,
              title: wikiSource.title,
              materials,
            });
          } else {
            warnings.push('Wikipedia article not found');
          }
        } catch (error) {
          warnings.push(`Wikipedia fetch failed: ${error}`);
        }

        // Fetch pageviews
        try {
          const endDate = new Date();
          const startDate = new Date();
          startDate.setDate(startDate.getDate() - 7);

          const views = await this.wikipediaClient.getArticlePageviews(
            topic.title,
            startDate,
            endDate,
          );

          if (views !== null) {
            const pageviewsSource = await this.prisma.source.create({
              data: {
                topicId,
                type: 'pageviews',
                url: `https://pageviews.wmcloud.org/?pages=${topic.title.replace(/ /g, '_')}`,
                title: 'Pageviews (7 days)',
              },
            });

            await this.prisma.material.create({
              data: {
                sourceId: pageviewsSource.id,
                kind: 'text',
                text: JSON.stringify({ views, period: '7 days' }),
              },
            });

            sources.push({
              type: 'pageviews',
              url: pageviewsSource.url,
              title: pageviewsSource.title,
              materials: [],
            });
          }
        } catch (error) {
          warnings.push(`Pageviews fetch failed: ${error}`);
        }
      }

      // Fetch TMDB data
      if ((topic.kind === 'movie' || topic.kind === 'tv') && topic.externalId && this.tmdbClient.isAvailable()) {
        try {
          const tmdbId = parseInt(topic.externalId);

          if (topic.kind === 'movie') {
            const details = await this.tmdbClient.getMovieDetails(tmdbId);

            if (details) {
              const tmdbSource = await this.prisma.source.create({
                data: {
                  topicId,
                  type: 'tmdb',
                  url: `https://www.themoviedb.org/movie/${tmdbId}`,
                  title: details.title,
                },
              });

              // Add overview as text
              if (details.overview) {
                await this.prisma.material.create({
                  data: {
                    sourceId: tmdbSource.id,
                    kind: 'text',
                    text: details.overview,
                  },
                });
              }

              // Add poster as image
              if (details.poster_path) {
                await this.prisma.material.create({
                  data: {
                    sourceId: tmdbSource.id,
                    kind: 'image',
                    imageUrl: this.tmdbClient.getImageUrl(details.poster_path, 'original') || undefined,
                  },
                });
              }

              sources.push({
                type: 'tmdb',
                url: tmdbSource.url,
                title: tmdbSource.title,
                materials: [],
              });
            }
          } else {
            const details = await this.tmdbClient.getTVDetails(tmdbId);

            if (details) {
              const tmdbSource = await this.prisma.source.create({
                data: {
                  topicId,
                  type: 'tmdb',
                  url: `https://www.themoviedb.org/tv/${tmdbId}`,
                  title: details.name,
                },
              });

              if (details.overview) {
                await this.prisma.material.create({
                  data: {
                    sourceId: tmdbSource.id,
                    kind: 'text',
                    text: details.overview,
                  },
                });
              }

              if (details.poster_path) {
                await this.prisma.material.create({
                  data: {
                    sourceId: tmdbSource.id,
                    kind: 'image',
                    imageUrl: this.tmdbClient.getImageUrl(details.poster_path, 'original') || undefined,
                  },
                });
              }

              sources.push({
                type: 'tmdb',
                url: tmdbSource.url,
                title: tmdbSource.title,
                materials: [],
              });
            }
          }
        } catch (error) {
          warnings.push(`TMDB fetch failed: ${error}`);
        }
      }

      if (sources.length === 0) {
        return { status: 'failed', error: 'No sources fetched' };
      }

      // Update job warnings if any
      if (warnings.length > 0) {
        this.logger.warn(`Fetch stage warnings: ${warnings.join(', ')}`);
      }

      return {
        status: 'success',
        data: { sources, warnings },
      };
    } catch (error) {
      this.logger.error(`Fetch stage failed: ${error}`);
      return {
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
