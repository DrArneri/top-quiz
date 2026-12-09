import { Injectable, Logger } from '@nestjs/common';
import { QuizGenerator, GeneratorContext, GeneratorResult, QuestionData } from './generator.types.js';

@Injectable()
export class CategoryGenerator implements QuizGenerator {
  private readonly logger = new Logger(CategoryGenerator.name);
  name = 'Что относится к теме';
  mechanic = 'choice';

  canRun(context: GeneratorContext): boolean {
    // Need categories or related links
    return context.facts.some((f) => f.key === 'categories' || f.key === 'relatedLinks');
  }

  async generate(context: GeneratorContext, otherTopics: any[]): Promise<GeneratorResult> {
    const questions: QuestionData[] = [];

    // Questions about categories
    const categoriesFact = context.facts.find((f) => f.key === 'categories');
    if (categoriesFact && Array.isArray(categoriesFact.value)) {
      const categories = categoriesFact.value.slice(0, 3);

      for (const category of categories) {
        if (questions.length >= 5) break;

        const distractors = this.generateCategoryDistractors(category, categoriesFact.value, otherTopics);
        const options = this.shuffleArray([category, ...distractors]);
        const correctIndex = options.indexOf(category);

        questions.push({
          type: 'choice',
          text: `Какая из категорий относится к теме "${context.topicTitle}"?`,
          options,
          correctAnswer: correctIndex,
          difficulty: 2,
          sourceIds: categoriesFact.sourceIds,
          factIds: [categoriesFact.id],
          explanation: `Категория "${category}" относится к этой теме.`,
        });
      }
    }

    // Questions about related links
    const relatedLinksFact = context.facts.find((f) => f.key === 'relatedLinks');
    if (relatedLinksFact && Array.isArray(relatedLinksFact.value) && questions.length < 5) {
      const links = relatedLinksFact.value.slice(0, 5 - questions.length);

      for (const link of links) {
        if (questions.length >= 5) break;

        const distractors = this.generateLinkDistractors(link, relatedLinksFact.value, otherTopics);
        const options = this.shuffleArray([link, ...distractors]);
        const correctIndex = options.indexOf(link);

        questions.push({
          type: 'choice',
          text: `Какое понятие связано с темой "${context.topicTitle}"?`,
          options,
          correctAnswer: correctIndex,
          difficulty: 2,
          sourceIds: relatedLinksFact.sourceIds,
          factIds: [relatedLinksFact.id],
          explanation: `"${link}" связано с этой темой.`,
        });
      }
    }

    return {
      quizTitle: this.name,
      mechanic: this.mechanic,
      questions: questions.slice(0, 5),
    };
  }

  private generateCategoryDistractors(
    correctCategory: string,
    allCategories: string[],
    otherTopics: any[],
  ): string[] {
    const distractors: string[] = [];

    // Try to use other categories from same topic
    const otherCategories = allCategories.filter((c) => c !== correctCategory);
    if (otherCategories.length > 0) {
      distractors.push(...this.shuffleArray(otherCategories).slice(0, 2));
    }

    // Generic category distractors
    const genericCategories = [
      'Персоналии',
      'История',
      'География',
      'Культура',
      'Наука',
      'Технологии',
      'Спорт',
      'Искусство',
    ];

    while (distractors.length < 3) {
      const generic = genericCategories[Math.floor(Math.random() * genericCategories.length)];
      if (!distractors.includes(generic) && generic !== correctCategory) {
        distractors.push(generic);
      }
    }

    return distractors.slice(0, 3);
  }

  private generateLinkDistractors(
    correctLink: string,
    allLinks: string[],
    otherTopics: any[],
  ): string[] {
    const distractors: string[] = [];

    // Use other links from same fact
    const otherLinks = allLinks.filter((l) => l !== correctLink);
    if (otherLinks.length > 0) {
      distractors.push(...this.shuffleArray(otherLinks).slice(0, 2));
    }

    // Use titles from other topics
    if (otherTopics && otherTopics.length > 0 && distractors.length < 3) {
      const shuffled = this.shuffleArray(otherTopics);
      for (const topic of shuffled) {
        if (distractors.length >= 3) break;
        if (!distractors.includes(topic.title) && topic.title !== correctLink) {
          distractors.push(topic.title);
        }
      }
    }

    // Generic distractors
    const genericLinks = ['Другое понятие', 'Несвязанная тема', 'Альтернатива'];
    while (distractors.length < 3) {
      const generic = genericLinks[distractors.length % genericLinks.length];
      if (!distractors.includes(generic)) {
        distractors.push(generic);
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
