export interface StageResult {
  status: 'success' | 'failed';
  data?: any;
  error?: string;
}

export interface PipelineCheckpoint {
  completedStages: string[];
  stageData: Record<string, any>;
  lastStage: string;
}

export interface PipelineOptions {
  useLlm?: boolean;
  simulateFailure?: string;
}

export interface StageStatus {
  name: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  error?: string;
  startedAt?: Date;
  completedAt?: Date;
}
