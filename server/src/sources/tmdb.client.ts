import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  TrendingResponseSchema,
  SearchMultiResponseSchema,
  MovieDetailsSchema,
  TVDetailsSchema,
  TMDBMedia,
  MovieDetails,
  TVDetails,
} from './schemas/tmdb.schema.js';

@Injectable()
export class TMDBClient {
  private readonly logger = new Logger(TMDBClient.name);
  private readonly apiKey: string | null;
  private readonly baseUrl = 'https://api.themoviedb.org/3';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('TMDB_API_KEY') || null;
  }

  isAvailable(): boolean {
    return this.apiKey !== null && this.apiKey.length > 0;
  }

  /**
   * Fetch trending movies for the week.
   */
  async getTrendingMovies(): Promise<TMDBMedia[]> {
    if (!this.isAvailable()) {
      this.logger.warn('TMDB API key not configured');
      return [];
    }

    const url = `${this.baseUrl}/trending/movie/week?api_key=${this.apiKey}&language=ru-RU`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = TrendingResponseSchema.parse(data);

      return parsed.results;
    } catch (error) {
      this.logger.error(`Failed to fetch trending movies: ${error}`);
      return [];
    }
  }

  /**
   * Fetch trending TV shows for the week.
   */
  async getTrendingTV(): Promise<TMDBMedia[]> {
    if (!this.isAvailable()) {
      this.logger.warn('TMDB API key not configured');
      return [];
    }

    const url = `${this.baseUrl}/trending/tv/week?api_key=${this.apiKey}&language=ru-RU`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = TrendingResponseSchema.parse(data);

      return parsed.results;
    } catch (error) {
      this.logger.error(`Failed to fetch trending TV shows: ${error}`);
      return [];
    }
  }

  /**
   * Search for movies and TV shows by query.
   */
  async searchMulti(query: string): Promise<TMDBMedia[]> {
    if (!this.isAvailable()) {
      this.logger.warn('TMDB API key not configured');
      return [];
    }

    const url = `${this.baseUrl}/search/multi?api_key=${this.apiKey}&language=ru-RU&query=${encodeURIComponent(query)}`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = SearchMultiResponseSchema.parse(data);

      return parsed.results;
    } catch (error) {
      this.logger.error(`Failed to search TMDB for "${query}": ${error}`);
      return [];
    }
  }

  /**
   * Fetch detailed movie information with credits and images.
   */
  async getMovieDetails(id: number): Promise<MovieDetails | null> {
    if (!this.isAvailable()) {
      this.logger.warn('TMDB API key not configured');
      return null;
    }

    const url = `${this.baseUrl}/movie/${id}?api_key=${this.apiKey}&language=ru-RU&append_to_response=credits,images`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = MovieDetailsSchema.parse(data);

      return parsed;
    } catch (error) {
      this.logger.error(`Failed to fetch movie details for ID ${id}: ${error}`);
      return null;
    }
  }

  /**
   * Fetch detailed TV show information with credits and images.
   */
  async getTVDetails(id: number): Promise<TVDetails | null> {
    if (!this.isAvailable()) {
      this.logger.warn('TMDB API key not configured');
      return null;
    }

    const url = `${this.baseUrl}/tv/${id}?api_key=${this.apiKey}&language=ru-RU&append_to_response=credits,images`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const parsed = TVDetailsSchema.parse(data);

      return parsed;
    } catch (error) {
      this.logger.error(`Failed to fetch TV details for ID ${id}: ${error}`);
      return null;
    }
  }

  /**
   * Build image URL from path.
   */
  getImageUrl(path: string | null | undefined, size: 'w500' | 'original' = 'w500'): string | null {
    if (!path) return null;
    return `https://image.tmdb.org/t/p/${size}${path}`;
  }
}
