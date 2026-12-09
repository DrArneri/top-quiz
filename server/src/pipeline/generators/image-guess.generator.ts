import { Injectable, Logger } from '@nestjs/common';
import { QuizGenerator, GeneratorContext, GeneratorResult, QuestionData } from './generator.types.js';

@Injectable()
export class ImageGuessGenerator implements QuizGenerator {
  private readonly logger = new Logger(ImageGuessGenerator.name);
  name = 'Угадай по картинке';
  mechanic = 'image_guess';

  canRun(context: GeneratorContext): boolean {
    // Need at least one image material
    return context.sources.some((s) => s.materials.some((m) => m.kind === 'image' && m.imageUrl));
  }

  async generate(context: GeneratorContext, otherTopics: any[]): Promise<GeneratorResult> {
    const questions: QuestionData[] = [];

    // Collect all images from sources
    const images: Array<{ url: string; sourceId: string }> = [];
    for (const source of context.sources) {
      for (const material of source.materials) {
        if (material.kind === 'image' && material.imageUrl) {
          images.push({ url: material.imageUrl, sourceId: source.id });
        }
      }
    }

    // Create questions using images
    for (const image of images.slice(0, 5)) {
      const distractors = this.generateTitleDistractors(context.topicTitle, otherTopics);
      const options = this.shuffleArray([context.topicTitle, ...distractors]);
      const correctIndex = options.indexOf(context.topicTitle);

      questions.push({
        type: 'image_guess',
        text: 'Что изображено на картинке?',
        mediaUrl: image.url,
        options,
        correctAnswer: correctIndex,
        difficulty: 2,
        sourceIds: [image.sourceId],
        factIds: [],
        explanation: `Это изображение связано с темой "${context.topicTitle}"`,
      });

      if (questions.length >= 5) break;
    }

    // If not enough images, create text-based variant
    while (questions.length < 5) {
      const relatedLinksFact = context.facts.find((f) => f.key === 'relatedLinks');
      if (relatedLinksFact && Array.isArray(relatedLinksFact.value)) {
        const correctLink = relatedLinksFact.value[questions.length % relatedLinksFact.value.length];
        const distractors = this.shuffleArray(relatedLinksFact.value.filter((l) => l !== correctLink)).slice(0, 3);
        const options = this.shuffleArray([correctLink, ...distractors]);
        const correctIndex = options.indexOf(correctLink);

        questions.push({
          type: 'image_guess',
          text: `Какое понятие связано с темой "${context.topicTitle}"?`,
          options,
          correctAnswer: correctIndex,
          difficulty: 2,
          sourceIds: relatedLinksFact.sourceIds,
          factIds: [relatedLinksFact.id],
          explanation: `"${correctLink}" связано с темой "${context.topicTitle}"`,
        });
      } else {
        break;
      }
    }

    return {
      quizTitle: this.name,
      mechanic: this.mechanic,
      questions: questions.slice(0, 5),
    };
  }

  private generateTitleDistractors(correctTitle: string, otherTopics: any[]): string[] {
    const distractors: string[] = [];

    // Use titles from other topics
    if (otherTopics && otherTopics.length > 0) {
      const shuffled = this.shuffleArray(otherTopics.filter((t) => t.title !== correctTitle));
      for (const topic of shuffled) {
        if (distractors.length >= 3) break;
        distractors.push(topic.title);
      }
    }

    // Fill with generic distractors if needed
    const genericDistractors = [
      'Неизвестный объект',
      'Другая тема',
      'Похожее понятие',
      'Альтернативный вариант',
    ];

    while (distractors.length < 3) {
      const generic = genericDistractors[distractors.length % genericDistractors.length];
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
