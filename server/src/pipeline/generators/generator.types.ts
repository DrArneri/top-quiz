export interface GeneratorContext {
  topicId: string;
  topicTitle: string;
  topicKind: string;
  facts: Array<{
    id: string;
    key: string;
    value: any;
    sourceIds: string[];
    origin: string;
  }>;
  sources: Array<{
    id: string;
    type: string;
    url: string;
    materials: Array<{
      kind: string;
      text?: string;
      imageUrl?: string;
    }>;
  }>;
  allTopics?: Array<{
    id: string;
    title: string;
    kind: string;
  }>;
}

export interface QuestionData {
  type: string;
  text: string;
  mediaUrl?: string;
  options: any;
  correctAnswer: any;
  difficulty: number;
  sourceIds: string[];
  factIds: string[];
  explanation?: string;
}

export interface GeneratorResult {
  quizTitle: string;
  mechanic: string;
  questions: QuestionData[];
  warnings?: string[];
}

export interface QuizGenerator {
  name: string;
  mechanic: string;
  canRun(context: GeneratorContext): boolean;
  generate(context: GeneratorContext, otherTopics: any[]): Promise<GeneratorResult>;
}
