import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { StageResult } from '../pipeline.types.js';
import { GeneratorRegistry } from '../generators/registry.js';
import { GeneratorContext } from '../generators/generator.types.js';

@Injectable()
export class GenerateStage {
  private readonly logger = new Logger(GenerateStage.name);

  constructor(
    private prisma: PrismaService,
    private generatorRegistry: GeneratorRegistry,
  ) {}

  async execute(topicId: string, context: Record<string, any>): Promise<StageResult> {
    try {
      // Load topic with facts and sources
      const topic = await this.prisma.topic.findUnique({
        where: { id: topicId },
        include: {
          facts: true,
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

      // Parse facts (values are JSON strings)
      const parsedFacts = topic.facts.map((f) => ({
        ...f,
        value: JSON.parse(f.value),
        sourceIds: JSON.parse(f.sourceIds),
      }));

      // Load other topics for distractors
      const otherTopics = await this.prisma.topic.findMany({
        where: {
          id: { not: topicId },
        },
        select: {
          id: true,
          title: true,
          kind: true,
          popularityScore: true,
        },
        take: 20,
        orderBy: { createdAt: 'desc' },
      });

      // Build generator context
      const generatorContext: GeneratorContext = {
        topicId: topic.id,
        topicTitle: topic.title,
        topicKind: topic.kind,
        facts: parsedFacts,
        sources: topic.sources.map((s) => ({
          id: s.id,
          type: s.type,
          url: s.url,
          materials: s.materials.map((m) => ({
            kind: m.kind,
            text: m.text || undefined,
            imageUrl: m.imageUrl || undefined,
          })),
        })),
      };

      // Run all 5 generators
      this.logger.log('Running all quiz generators...');
      const results = await this.generatorRegistry.generateAll(generatorContext, otherTopics);

      // Save quizzes to database
      const savedQuizzes = [];
      for (const result of results) {
        // Determine initial status
        const hasWarnings = result.warnings && result.warnings.length > 0;
        const hasEnoughQuestions = result.questions.length >= 5;
        const status = hasWarnings || !hasEnoughQuestions ? 'needs_review' : 'draft';

        const quiz = await this.prisma.quiz.create({
          data: {
            topicId,
            mechanic: result.mechanic,
            title: result.quizTitle,
            status,
            questions: {
              create: result.questions.map((q) => ({
                type: q.type,
                text: q.text,
                mediaUrl: q.mediaUrl,
                mediaStatus: q.mediaUrl ? 'none' : 'none',
                options: JSON.stringify(q.options),
                correctAnswer: JSON.stringify(q.correctAnswer),
                difficulty: q.difficulty,
                verified: false,
                sourceIds: JSON.stringify(q.sourceIds),
                factIds: JSON.stringify(q.factIds),
                explanation: q.explanation,
              })),
            },
          },
          include: {
            questions: true,
          },
        });

        savedQuizzes.push(quiz);
      }

      return {
        status: 'success',
        data: {
          quizzesCount: savedQuizzes.length,
          quizzes: savedQuizzes.map((q) => ({
            id: q.id,
            title: q.title,
            mechanic: q.mechanic,
            status: q.status,
            questionCount: q.questions.length,
          })),
        },
      };
    } catch (error) {
      this.logger.error(`Generate stage failed: ${error}`);
      return {
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
