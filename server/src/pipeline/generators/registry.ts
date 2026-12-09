import { Injectable, Logger } from '@nestjs/common';
import { QuizGenerator, GeneratorContext, GeneratorResult } from './generator.types.js';
import { ChoiceGenerator } from './choice.generator.js';
import { ImageGuessGenerator } from './image-guess.generator.js';
import { TrueFalseGenerator } from './true-false.generator.js';
import { CategoryGenerator } from './category.generator.js';
import { OrderingGenerator } from './ordering.generator.js';

@Injectable()
export class GeneratorRegistry {
  private readonly logger = new Logger(GeneratorRegistry.name);
  private generators: QuizGenerator[];

  constructor(
    private choiceGenerator: ChoiceGenerator,
    private imageGuessGenerator: ImageGuessGenerator,
    private trueFalseGenerator: TrueFalseGenerator,
    private categoryGenerator: CategoryGenerator,
    private orderingGenerator: OrderingGenerator,
  ) {
    this.generators = [
      this.choiceGenerator,
      this.imageGuessGenerator,
      this.trueFalseGenerator,
      this.categoryGenerator,
      this.orderingGenerator,
    ];
  }

  /**
   * Run all 5 generators for a topic.
   * Always produces 5 quizzes, even with fallback questions if needed.
   */
  async generateAll(
    context: GeneratorContext,
    otherTopics: any[],
  ): Promise<GeneratorResult[]> {
    const results: GeneratorResult[] = [];

    for (const generator of this.generators) {
      try {
        this.logger.log(`Running generator: ${generator.name}`);

        if (!generator.canRun(context)) {
          this.logger.warn(`Generator ${generator.name} cannot run, creating fallback`);
          results.push(this.createFallbackQuiz(generator, context));
          continue;
        }

        const result = await generator.generate(context, otherTopics);

        // If generator produced fewer than 5 questions, mark as needs_review
        if (result.questions.length < 5) {
          this.logger.warn(
            `Generator ${generator.name} produced only ${result.questions.length} questions`,
          );
          result.warnings = result.warnings || [];
          result.warnings.push(`Only ${result.questions.length} questions generated`);
        }

        results.push(result);
      } catch (error) {
        this.logger.error(`Generator ${generator.name} failed: ${error}`);
        results.push(this.createFallbackQuiz(generator, context));
      }
    }

    return results;
  }

  private createFallbackQuiz(generator: QuizGenerator, context: GeneratorContext): GeneratorResult {
    return {
      quizTitle: `${generator.name} (Fallback)`,
      mechanic: generator.mechanic,
      questions: [
        {
          type: 'fallback',
          text: `Недостаточно данных для создания вопросов о теме "${context.topicTitle}"`,
          options: ['Понятно'],
          correctAnswer: 0,
          difficulty: 1,
          sourceIds: [],
          factIds: [],
          explanation: 'Это временный вопрос. Добавьте больше фактов или попробуйте другую тему.',
        },
      ],
      warnings: ['Fallback quiz created due to insufficient data'],
    };
  }
}
