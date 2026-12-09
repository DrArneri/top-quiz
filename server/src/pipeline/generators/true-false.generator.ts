import { Injectable, Logger } from '@nestjs/common';
import { QuizGenerator, GeneratorContext, GeneratorResult, QuestionData } from './generator.types.js';

@Injectable()
export class TrueFalseGenerator implements QuizGenerator {
  private readonly logger = new Logger(TrueFalseGenerator.name);
  name = 'Правда или ложь';
  mechanic = 'true_false';

  canRun(context: GeneratorContext): boolean {
    // Need description or years to create true/false statements
    return context.facts.some((f) => f.key === 'description' || f.key === 'years');
  }

  async generate(context: GeneratorContext, otherTopics: any[]): Promise<GeneratorResult> {
    const questions: QuestionData[] = [];

    // Create true statements from description
    const descriptionFact = context.facts.find((f) => f.key === 'description');
    if (descriptionFact) {
      const text = descriptionFact.value.substring(0, 150);
      questions.push({
        type: 'true_false',
        text: `${text}...`,
        options: ['Правда', 'Ложь'],
        correctAnswer: 0,
        difficulty: 1,
        sourceIds: descriptionFact.sourceIds,
        factIds: [descriptionFact.id],
        explanation: 'Это правдивое утверждение из описания темы.',
      });
    }

    // Create false statements by shifting years
    const yearsFact = context.facts.find((f) => f.key === 'years');
    if (yearsFact && Array.isArray(yearsFact.value)) {
      const years = yearsFact.value.slice(0, 2);

      for (const year of years) {
        if (questions.length >= 5) break;

        const shiftedYear = String(parseInt(year) + (Math.random() > 0.5 ? 10 : -10));
        const isTrueStatement = Math.random() > 0.5;

        questions.push({
          type: 'true_false',
          text: `Тема "${context.topicTitle}" связана с ${isTrueStatement ? year : shiftedYear} годом`,
          options: ['Правда', 'Ложь'],
          correctAnswer: isTrueStatement ? 0 : 1,
          difficulty: 2,
          sourceIds: yearsFact.sourceIds,
          factIds: [yearsFact.id],
          explanation: isTrueStatement
            ? `Да, ${year} год связан с этой темой.`
            : `Нет, правильный год - ${year}, а не ${shiftedYear}.`,
        });
      }
    }

    // Create false statements by swapping related links
    const relatedLinksFact = context.facts.find((f) => f.key === 'relatedLinks');
    if (relatedLinksFact && Array.isArray(relatedLinksFact.value) && questions.length < 5) {
      const links = relatedLinksFact.value.slice(0, 3);

      for (const link of links) {
        if (questions.length >= 5) break;

        const isTrueStatement = Math.random() > 0.5;
        const wrongLink = relatedLinksFact.value.find((l) => l !== link) || 'неизвестное понятие';

        questions.push({
          type: 'true_false',
          text: `Тема "${context.topicTitle}" связана с понятием "${isTrueStatement ? link : wrongLink}"`,
          options: ['Правда', 'Ложь'],
          correctAnswer: isTrueStatement ? 0 : 1,
          difficulty: 2,
          sourceIds: relatedLinksFact.sourceIds,
          factIds: [relatedLinksFact.id],
          explanation: isTrueStatement
            ? `Да, "${link}" связано с этой темой.`
            : `Нет, "${wrongLink}" не связано напрямую с этой темой.`,
        });
      }
    }

    // Fill with generic true/false questions if needed
    while (questions.length < 5) {
      questions.push({
        type: 'true_false',
        text: `Тема "${context.topicTitle}" является популярной темой`,
        options: ['Правда', 'Ложь'],
        correctAnswer: 0,
        difficulty: 1,
        sourceIds: [],
        factIds: [],
        explanation: 'Эта тема была выбрана из популярных тем.',
      });
    }

    return {
      quizTitle: this.name,
      mechanic: this.mechanic,
      questions: questions.slice(0, 5),
    };
  }
}
