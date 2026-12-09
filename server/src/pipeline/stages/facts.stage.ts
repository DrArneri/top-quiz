import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { WikipediaClient } from '../../sources/wikipedia.client.js';
import { StageResult } from '../pipeline.types.js';

@Injectable()
export class FactsStage {
  private readonly logger = new Logger(FactsStage.name);

  constructor(
    private prisma: PrismaService,
    private wikipediaClient: WikipediaClient,
  ) {}

  async execute(
    topicId: string,
    context: Record<string, any>,
    useLlm: boolean,
  ): Promise<StageResult> {
    try {
      const topic = await this.prisma.topic.findUnique({
        where: { id: topicId },
        include: {
          sources: {
            include: {
              materials: true,
            },
          },
        },
      });

      if (!topic) {
        return { status: 'failed', error: 'Topic not found' };
      }

      const facts: Array<{ key: string; value: any; sourceIds: string[]; origin: string }> = [];

      // Extract structured facts from Wikipedia
      const wikiSource = topic.sources.find((s) => s.type === 'wikipedia');
      if (wikiSource) {
        const textMaterial = wikiSource.materials.find((m) => m.kind === 'text');

        if (textMaterial?.text) {
          // Extract description
          const description = textMaterial.text.substring(0, 500);
          facts.push({
            key: 'description',
            value: description,
            sourceIds: [wikiSource.id],
            origin: 'structured',
          });

          // Extract years using regex
          const yearMatches = textMaterial.text.match(/\b(19|20)\d{2}\b/g);
          if (yearMatches) {
            const uniqueYears = [...new Set(yearMatches)].slice(0, 5);
            facts.push({
              key: 'years',
              value: uniqueYears,
              sourceIds: [wikiSource.id],
              origin: 'structured',
            });
          }

          // Extract numbers
          const numberMatches = textMaterial.text.match(/\b\d+\b/g);
          if (numberMatches) {
            const numbers = [...new Set(numberMatches.slice(0, 10))];
            facts.push({
              key: 'numbers',
              value: numbers,
              sourceIds: [wikiSource.id],
              origin: 'structured',
            });
          }
        }
      }

      // Extract TMDB structured facts
      const tmdbSource = topic.sources.find((s) => s.type === 'tmdb');
      if (tmdbSource && topic.externalId) {
        const tmdbId = parseInt(topic.externalId);

        if (topic.kind === 'movie') {
          // These would come from the TMDB details already fetched
          facts.push({
            key: 'externalId',
            value: tmdbId,
            sourceIds: [tmdbSource.id],
            origin: 'structured',
          });
        }
      }

      // Extract categories from Wikipedia article details
      if (wikiSource && topic.kind === 'wiki') {
        try {
          const articles = await this.wikipediaClient.getArticleDetails([topic.title]);
          if (articles.length > 0 && articles[0].categories) {
            const categoryTitles = articles[0].categories.map((c) => c.title);
            const cleanedCategories = this.wikipediaClient.cleanCategories(categoryTitles);

            if (cleanedCategories.length > 0) {
              facts.push({
                key: 'categories',
                value: cleanedCategories.slice(0, 10),
                sourceIds: [wikiSource.id],
                origin: 'structured',
              });
            }
          }

          // Extract related links
          if (articles.length > 0 && articles[0].links) {
            const relatedLinks = articles[0].links
              .map((l) => l.title)
              .slice(0, 20);

            facts.push({
              key: 'relatedLinks',
              value: relatedLinks,
              sourceIds: [wikiSource.id],
              origin: 'structured',
            });
          }
        } catch (error) {
          this.logger.warn(`Failed to fetch categories/links: ${error}`);
        }
      }

      // LLM extraction placeholder (would use LLM client if implemented)
      if (useLlm) {
        this.logger.log('LLM extraction requested but not yet implemented - using template fallback');
        // In a full implementation, this would extract 8 verifiable statements
        // For now, we just log a warning and continue with structured facts
      }

      // Save all facts to database
      for (const fact of facts) {
        await this.prisma.fact.create({
          data: {
            topicId,
            key: fact.key,
            value: JSON.stringify(fact.value),
            sourceIds: JSON.stringify(fact.sourceIds),
            origin: fact.origin,
          },
        });
      }

      return {
        status: 'success',
        data: { factsCount: facts.length, facts },
      };
    } catch (error) {
      this.logger.error(`Facts stage failed: ${error}`);
      return {
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
