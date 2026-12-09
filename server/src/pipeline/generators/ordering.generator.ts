import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { QuizGenerator, GeneratorContext, GeneratorResult, QuestionData } from './generator.types.js';

@Injectable()
export class OrderingGenerator implements QuizGenerator {
  private readonly logger = new Logger(OrderingGenerator.name);
  name = 'Расставь по порядку';
  mechanic = 'ordering';

  constructor(private prisma: PrismaService) {}

  canRun(context: GeneratorContext): boolean {
    // Need years for chronology, or fallback to popularity
    return true; // Always can run with popularity fallback
  }

  async generate(context: GeneratorContext, otherTopics: any[]): Promise<GeneratorResult> {
    const questions: QuestionData[] = [];

    // Try chronology first
    const yearsFact = context.facts.find((f) => f.key === 'years');
    if (yearsFact && Array.isArray(yearsFact.value) && yearsFact.value.length >= 3) {
      const years = [...yearsFact.value]
        .map((y) => parseInt(y))
        .filter((y) => !isNaN(y))
        .sort((a, b) => a - b)
        .slice(0, 4);

      if (years.length >= 3) {
        const shuffled = this.shuffleArray(years.map(String));
        const correctOrder = years.map(String);

        questions.push({
          type: 'ordering',
          text: `Расставьте годы в хронологическом порядке (от раннего к позднему) для темы "${context.topicTitle}"`,
          options: shuffled,
          correctAnswer: correctOrder,
          difficulty: 3,
          sourceIds: yearsFact.sourceIds,
          factIds: [yearsFact.id],
          explanation: `Правильный порядок: ${correctOrder.join(' → ')}`,
        });
      }
    }

    // Use popularity ranking for remaining questions
    if (questions.length < 5) {
      const topicsWithPopularity = await this.getTopicsForRanking(context, otherTopics);

      if (topicsWithPopularity.length >= 3) {
        // Sort by popularity score (descending)
        const sorted = [...topicsWithPopularity].sort((a, b) => b.popularityScore - a.popularityScore);
        const shuffled = this.shuffleArray([...sorted]);
        const correctOrder = sorted.map((t) => t.title);

        questions.push({
          type: 'ordering',
          text: 'Расставьте темы по популярности (от более популярной к менее популярной)',
          options: shuffled.map((t) => t.title),
          correctAnswer: correctOrder,
          difficulty: 2,
          sourceIds: [],
          factIds: [],
          explanation: `Правильный порядок по популярности: ${correctOrder.join(' → ')}`,
        });
      }
    }

    // Create related links ordering if available
    const relatedLinksFact = context.facts.find((f) => f.key === 'relatedLinks');
    if (relatedLinksFact && Array.isArray(relatedLinksFact.value) && questions.length < 5) {
      const links = relatedLinksFact.value.slice(0, 4);
      if (links.length >= 3) {
        const shuffled = this.shuffleArray([...links]);

        questions.push({
          type: 'ordering',
          text: `Расставьте понятия в порядке их связи с темой "${context.topicTitle}" (от более важного к менее важному)`,
          options: shuffled,
          correctAnswer: links, // Original order is considered correct
          difficulty: 2,
          sourceIds: relatedLinksFact.sourceIds,
          factIds: [relatedLinksFact.id],
          explanation: `Порядок отражает связь понятий с темой.`,
        });
      }
    }

    // Fill remaining slots with generic ordering
    while (questions.length < 5) {
      questions.push({
        type: 'ordering',
        text: 'Расставьте элементы в правильном порядке',
        options: ['Первый', 'Второй', 'Третий'],
        correctAnswer: ['Первый', 'Второй', 'Третий'],
        difficulty: 1,
        sourceIds: [],
        factIds: [],
        explanation: 'Порядок: Первый → Второй → Третий',
      });
    }

    return {
      quizTitle: this.name,
      mechanic: this.mechanic,
      questions: questions.slice(0, 5),
    };
  }

  private async getTopicsForRanking(context: GeneratorContext, otherTopics: any[]): Promise<any[]> {
    // Get current topic with popularity
    const currentTopic = await this.prisma.topic.findUnique({
      where: { id: context.topicId },
      select: { id: true, title: true, popularityScore: true },
    });

    if (!currentTopic) return [];

    // Get 3 other random topics
    const others = await this.prisma.topic.findMany({
      where: {
        id: { not: context.topicId },
      },
      select: { id: true, title: true, popularityScore: true },
      take: 3,
      orderBy: { createdAt: 'desc' },
    });

    return [currentTopic, ...others];
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}
