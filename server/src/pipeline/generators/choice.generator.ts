import { Injectable, Logger } from '@nestjs/common';
import { QuizGenerator, GeneratorContext, GeneratorResult, QuestionData } from './generator.types.js';

@Injectable()
export class ChoiceGenerator implements QuizGenerator {
  private readonly logger = new Logger(ChoiceGenerator.name);
  name = 'Выбор ответа';
  mechanic = 'choice';

  canRun(context: GeneratorContext): boolean {
    // Need at least some facts with numbers or years
    const numbersFact = context.facts.find((f) => f.key === 'numbers' || f.key === 'years');
    return numbersFact !== undefined;
  }

  async generate(context: GeneratorContext, otherTopics: any[]): Promise<GeneratorResult> {
    const questions: QuestionData[] = [];

    // Find facts with numbers or years
    const numbersFact = context.facts.find((f) => f.key === 'numbers');
    const yearsFact = context.facts.find((f) => f.key === 'years');
    const descriptionFact = context.facts.find((f) => f.key === 'description');

    // Generate questions from years
    if (yearsFact && Array.isArray(yearsFact.value)) {
      const years = yearsFact.value.slice(0, 3);

      for (const year of years) {
        const distractors = this.generateYearDistractors(year, yearsFact.value);
        const options = this.shuffleArray([year, ...distractors]);
        const correctIndex = options.indexOf(year);

        questions.push({
          type: 'choice',
          text: `В каком году связано событие с темой "${context.topicTitle}"?`,
          options,
          correctAnswer: correctIndex,
          difficulty: 2,
          sourceIds: yearsFact.sourceIds,
          factIds: [yearsFact.id],
          explanation: `Правильный ответ: ${year}`,
        });
      }
    }

    // Generate questions from numbers
    if (numbersFact && Array.isArray(numbersFact.value) && questions.length < 5) {
      const numbers = numbersFact.value.slice(0, 3);

      for (const number of numbers) {
        if (questions.length >= 5) break;

        const distractors = this.generateNumberDistractors(number, numbersFact.value);
        const options = this.shuffleArray([number, ...distractors]);
        const correctIndex = options.indexOf(number);

        questions.push({
          type: 'choice',
          text: `Какое число связано с темой "${context.topicTitle}"?`,
          options,
          correctAnswer: correctIndex,
          difficulty: 2,
          sourceIds: numbersFact.sourceIds,
          factIds: [numbersFact.id],
          explanation: `Правильный ответ: ${number}`,
        });
      }
    }

    // If still not enough, use description-based questions
    if (questions.length < 5 && descriptionFact) {
      const text = descriptionFact.value.substring(0, 200);
      questions.push({
        type: 'choice',
        text: `Что из этого правда о теме "${context.topicTitle}"?`,
        options: [
          text.substring(0, 50) + '...',
          'Это вымышленный персонаж',
          'Это событие 19 века',
          'Это географический объект',
        ],
        correctAnswer: 0,
        difficulty: 1,
        sourceIds: descriptionFact.sourceIds,
        factIds: [descriptionFact.id],
        explanation: 'Первый вариант содержит правильную информацию из описания.',
      });
    }

    return {
      quizTitle: this.name,
      mechanic: this.mechanic,
      questions: questions.slice(0, 5),
    };
  }

  private generateYearDistractors(correctYear: string, allYears: string[]): string[] {
    const year = parseInt(correctYear);
    const distractors: string[] = [];

    // Try to use other years from the same fact
    const otherYears = allYears.filter((y) => y !== correctYear);
    if (otherYears.length > 0) {
      distractors.push(...otherYears.slice(0, 2));
    }

    // Add nearby years
    while (distractors.length < 3) {
      const offset = (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 10 + 1);
      const distractor = String(year + offset);
      if (!distractors.includes(distractor) && distractor !== correctYear) {
        distractors.push(distractor);
      }
    }

    return distractors.slice(0, 3);
  }

  private generateNumberDistractors(correctNumber: string, allNumbers: string[]): string[] {
    const num = parseInt(correctNumber);
    const distractors: string[] = [];

    // Try other numbers from same fact
    const otherNumbers = allNumbers.filter((n) => n !== correctNumber);
    if (otherNumbers.length > 0) {
      distractors.push(...otherNumbers.slice(0, 2));
    }

    // Add nearby numbers
    while (distractors.length < 3) {
      const offset = Math.floor(Math.random() * 20) - 10;
      const distractor = String(num + offset);
      if (!distractors.includes(distractor) && distractor !== correctNumber && parseInt(distractor) > 0) {
        distractors.push(distractor);
      }
    }

    return distractors.slice(0, 3);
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
