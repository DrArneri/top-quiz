import { Injectable, Logger } from '@nestjs/common';
import { POPULARITY_WEIGHTS, POPULARITY_MAX_VALUES } from './constants.js';

export interface PopularitySignal {
  key: string;
  label: string;
  raw: number;
  normalized: number;
  weight: number;
  contribution: number;
  sourceUrl?: string;
  status: 'available' | 'unavailable';
}

export interface PopularityBreakdown {
  items: PopularitySignal[];
  computedAt: Date;
}

@Injectable()
export class PopularityService {
  private readonly logger = new Logger(PopularityService.name);

  /**
   * Compute popularity score from multiple signals with log normalization.
   * Redistributes weights if signals are unavailable.
   */
  computePopularity(signals: {
    wikiViews?: number;
    tmdbTrending?: number;
    sourceUrls?: { wikiViews?: string; tmdbTrending?: string };
  }): { score: number; breakdown: PopularityBreakdown } {
    const availableSignals: PopularitySignal[] = [];
    const unavailableSignals: PopularitySignal[] = [];

    // Wiki views signal
    if (signals.wikiViews !== undefined && signals.wikiViews !== null) {
      const normalized = this.logNormalize(
        signals.wikiViews,
        POPULARITY_MAX_VALUES.wikiViews,
      );
      availableSignals.push({
        key: 'wikiViews',
        label: 'Просмотры Wikipedia',
        raw: signals.wikiViews,
        normalized,
        weight: POPULARITY_WEIGHTS.wikiViews,
        contribution: 0, // Will be calculated after weight redistribution
        sourceUrl: signals.sourceUrls?.wikiViews,
        status: 'available',
      });
    } else {
      unavailableSignals.push({
        key: 'wikiViews',
        label: 'Просмотры Wikipedia',
        raw: 0,
        normalized: 0,
        weight: POPULARITY_WEIGHTS.wikiViews,
        contribution: 0,
        sourceUrl: signals.sourceUrls?.wikiViews,
        status: 'unavailable',
      });
    }

    // TMDB trending signal
    if (signals.tmdbTrending !== undefined && signals.tmdbTrending !== null) {
      const normalized = this.logNormalize(
        signals.tmdbTrending,
        POPULARITY_MAX_VALUES.tmdbTrending,
      );
      availableSignals.push({
        key: 'tmdbTrending',
        label: 'Популярность TMDB',
        raw: signals.tmdbTrending,
        normalized,
        weight: POPULARITY_WEIGHTS.tmdbTrending,
        contribution: 0,
        sourceUrl: signals.sourceUrls?.tmdbTrending,
        status: 'available',
      });
    } else {
      unavailableSignals.push({
        key: 'tmdbTrending',
        label: 'Популярность TMDB',
        raw: 0,
        normalized: 0,
        weight: POPULARITY_WEIGHTS.tmdbTrending,
        contribution: 0,
        sourceUrl: signals.sourceUrls?.tmdbTrending,
        status: 'unavailable',
      });
    }

    // Redistribute weights if some signals are unavailable
    const totalAvailableWeight = availableSignals.reduce((sum, s) => sum + s.weight, 0);
    const redistributionFactor = totalAvailableWeight > 0 ? 1 / totalAvailableWeight : 0;

    // Calculate contributions and final score
    let score = 0;
    for (const signal of availableSignals) {
      const adjustedWeight = signal.weight * redistributionFactor;
      signal.contribution = Math.round(signal.normalized * adjustedWeight);
      score += signal.contribution;
    }

    score = Math.round(score);

    const breakdown: PopularityBreakdown = {
      items: [...availableSignals, ...unavailableSignals],
      computedAt: new Date(),
    };

    return { score, breakdown };
  }

  /**
   * Log normalize a value: min(100, round(log10(v+1) / log10(max+1) * 100))
   */
  private logNormalize(value: number, max: number): number {
    if (value <= 0) return 0;
    const normalized = (Math.log10(value + 1) / Math.log10(max + 1)) * 100;
    return Math.min(100, Math.round(normalized));
  }

  /**
   * Serialize breakdown to JSON string for storage.
   */
  serializeBreakdown(breakdown: PopularityBreakdown): string {
    return JSON.stringify(breakdown);
  }

  /**
   * Deserialize breakdown from JSON string.
   */
  deserializeBreakdown(json: string): PopularityBreakdown {
    const parsed = JSON.parse(json);
    return {
      ...parsed,
      computedAt: new Date(parsed.computedAt),
    };
  }
}
