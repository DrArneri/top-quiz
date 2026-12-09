import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  TopArticlesResponseSchema,
  ArticleDetailsResponseSchema,
  PageviewsResponseSchema,
  TopArticle,
  ArticlePage,
} from './schemas/wikipedia.schema.js';
import {
  SERVICE_PREFIXES,
  BANNED_EXACT_NAMES,
  SERVICE_CATEGORY_PREFIXES,
  SERVICE_CATEGORY_PATTERNS,
  getBanWords,
} from '../common/constants.js';

@Injectable()
export class WikipediaClient {
  private readonly logger = new Logger(WikipediaClient.name);
  private readonly userAgent: string;

  constructor(private configService: ConfigService) {
    this.userAgent = this.configService.get<string>('USER_AGENT')!;
  }

  /**
   * Fetch top articles from Wikipedia for a given date.
   * Falls back to previous days (up to 3 tries) if 404.
   */
  async getTopArticles(date?: Date): Promise<TopArticle[]> {
    const targetDate = date || this.getDaysAgo(2);

    for (let attempt = 0; attempt < 3; attempt++) {
      const checkDate = this.addDays(targetDate, -attempt);
      const year = checkDate.getFullYear();
      const month = String(checkDate.getMonth() + 1).padStart(2, '0');
      const day = String(checkDate.getDate()).padStart(2, '0');

      const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/ru.wikipedia/all-access/${year}/${month}/${day}`;

      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': this.userAgent },
        });

        if (response.status === 404 && attempt < 2) {
          this.logger.warn(`Top articles not found for ${year}-${month}-${day}, trying previous day`);
          continue;
        }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        const parsed = TopArticlesResponseSchema.parse(data);

        const articles = parsed.items[0]?.articles || [];
        return this.filterArticles(articles);
      } catch (error) {
        if (attempt === 2) {
          this.logger.error(`Failed to fetch top articles after 3 attempts: ${error}`);
          throw error;
        }
      }
    }

    return [];
  }

  /**
   * Fetch detailed information for multiple articles (batched, 20 at a time).
   * Handles continuation for categories and links.
   */
  async getArticleDetails(titles: string[]): Promise<ArticlePage[]> {
    const results: ArticlePage[] = [];

    // Process in batches of 20
    for (let i = 0; i < titles.length; i += 20) {
      const batch = titles.slice(i, i + 20);
      const batchResults = await this.fetchArticleBatch(batch);
      results.push(...batchResults);
    }

    return results;
  }

  private async fetchArticleBatch(titles: string[]): Promise<ArticlePage[]> {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      origin: '*',
      titles: titles.join('|'),
      prop: 'extracts|description|categories|info|pageimages|links',
      exintro: '1',
      explaintext: '1',
      exlimit: 'max',
      cllimit: 'max',
      clshow: '!hidden',
      inprop: 'url',
      piprop: 'thumbnail',
      pithumbsize: '600',
      pllimit: '50',
      plnamespace: '0',
    });

    const baseUrl = 'https://ru.wikipedia.org/w/api.php';
    let continueParams: Record<string, string> = {};
    const pagesMap = new Map<number, ArticlePage>();

    // Handle continuation for categories and links
    do {
      const url = `${baseUrl}?${params.toString()}&${new URLSearchParams(continueParams).toString()}`;

      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': this.userAgent },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        const parsed = ArticleDetailsResponseSchema.parse(data);

        // Merge pages data
        for (const page of parsed.query.pages) {
          if (page.missing) continue;

          const pageId = page.pageid!;
          if (pagesMap.has(pageId)) {
            // Merge categories and links
            const existing = pagesMap.get(pageId)!;
            existing.categories = [...(existing.categories || []), ...(page.categories || [])];
            existing.links = [...(existing.links || []), ...(page.links || [])];
          } else {
            pagesMap.set(pageId, page);
          }
        }

        continueParams = parsed.continue || {};
      } catch (error) {
        this.logger.error(`Failed to fetch article batch: ${error}`);
        throw error;
      }
    } while (Object.keys(continueParams).length > 0);

    return Array.from(pagesMap.values());
  }

  /**
   * Fetch pageviews for a specific article over a date range.
   * Returns null if article not found (404).
   */
  async getArticlePageviews(
    title: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number | null> {
    const start = this.formatDateForPageviews(startDate);
    const end = this.formatDateForPageviews(endDate);
    const titleEncoded = encodeURIComponent(title.replace(/ /g, '_'));

    const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ru.wikipedia/all-access/user/${titleEncoded}/daily/${start}/${end}`;

    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': this.userAgent },
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = PageviewsResponseSchema.parse(data);

      return parsed.items.reduce((sum, item) => sum + item.views, 0);
    } catch (error) {
      this.logger.error(`Failed to fetch pageviews for ${title}: ${error}`);
      return null;
    }
  }

  /**
   * Filter articles: remove service pages, banned words, and articles without title.
   */
  private filterArticles(articles: TopArticle[]): TopArticle[] {
    const banWords = getBanWords();

    return articles.filter((article) => {
      // Guard against missing article field
      if (!article.article || typeof article.article !== 'string') {
        return false;
      }

      const title = article.article;

      // Drop exact banned names
      if (BANNED_EXACT_NAMES.includes(title)) {
        return false;
      }

      // Check for service namespace prefix (before ':')
      const colonIndex = title.indexOf(':');
      if (colonIndex > 0) {
        const prefix = title.substring(0, colonIndex).toLowerCase();
        if (SERVICE_PREFIXES.includes(prefix)) {
          return false;
        }
      }

      // Check ban words
      if (banWords.some((word) => title.includes(word))) {
        return false;
      }

      return true;
    });
  }

  /**
   * Clean up categories: strip prefix and filter service categories.
   */
  cleanCategories(categories: string[]): string[] {
    return categories
      .map((cat) => {
        // Strip "Категория:" prefix
        if (cat.startsWith('Категория:')) {
          return cat.substring('Категория:'.length);
        }
        return cat;
      })
      .filter((cat) => {
        // Drop service category prefixes
        if (SERVICE_CATEGORY_PREFIXES.some((prefix) => cat.startsWith(prefix))) {
          return false;
        }

        // Drop service category patterns
        if (SERVICE_CATEGORY_PATTERNS.some((pattern) => pattern.test(cat))) {
          return false;
        }

        return true;
      });
  }

  // Helper methods
  private getDaysAgo(days: number): Date {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  private formatDateForPageviews(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }
}
