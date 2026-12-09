import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FetchStage } from './stages/fetch.stage.js';
import { FactsStage } from './stages/facts.stage.js';
import { GenerateStage } from './stages/generate.stage.js';
import {
  PipelineCheckpoint,
  PipelineOptions,
  StageStatus,
  StageResult,
} from './pipeline.types.js';

@Injectable()
export class PipelineService {
  private readonly logger = new Logger(PipelineService.name);
  private readonly stages = ['fetch', 'facts', 'generate', 'media', 'validate', 'save'];

  constructor(
    private prisma: PrismaService,
    private fetchStage: FetchStage,
    private factsStage: FactsStage,
    private generateStage: GenerateStage,
  ) {}

  /**
   * Run the full generation pipeline for a topic.
   */
  async runPipeline(jobId: string, topicId: string, options: PipelineOptions = {}) {
    const job = await this.prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    // Parse checkpoint if resuming
    let checkpoint: PipelineCheckpoint | null = null;
    if (job.checkpoint) {
      try {
        checkpoint = JSON.parse(job.checkpoint);
      } catch (error) {
        this.logger.error(`Failed to parse checkpoint: ${error}`);
      }
    }

    // Initialize stage statuses
    const stageStatuses: StageStatus[] = this.stages.map((name) => ({
      name,
      status: checkpoint?.completedStages.includes(name) ? 'done' : 'pending',
    }));

    await this.updateJob(jobId, {
      status: 'running',
      stages: JSON.stringify(stageStatuses),
    });

    const context: Record<string, any> = checkpoint?.stageData || {};
    const startFromStage = checkpoint?.lastStage
      ? this.stages.indexOf(checkpoint.lastStage)
      : 0;

    // Run each stage
    for (let i = startFromStage; i < this.stages.length; i++) {
      const stageName = this.stages[i];

      // Check for simulated failure
      if (options.simulateFailure === stageName) {
        await this.failStage(jobId, stageName, stageStatuses, 'Simulated failure for demo');
        return;
      }

      // Mark stage as running
      stageStatuses[i].status = 'running';
      stageStatuses[i].startedAt = new Date();
      await this.updateJob(jobId, {
        currentStage: stageName,
        stages: JSON.stringify(stageStatuses),
      });

      try {
        let result: StageResult;

        switch (stageName) {
          case 'fetch':
            result = await this.fetchStage.execute(topicId, context);
            break;
          case 'facts':
            result = await this.factsStage.execute(topicId, context, options.useLlm || false);
            break;
          case 'generate':
            result = await this.generateStage.execute(topicId, context);
            break;
          case 'media':
            result = { status: 'success', data: { message: 'Media stage placeholder' } };
            break;
          case 'validate':
            result = { status: 'success', data: { message: 'Validate stage placeholder' } };
            break;
          case 'save':
            result = { status: 'success', data: { message: 'Save stage placeholder' } };
            break;
          default:
            result = { status: 'failed', error: `Unknown stage: ${stageName}` };
        }

        if (result.status === 'failed') {
          await this.failStage(jobId, stageName, stageStatuses, result.error || 'Unknown error');
          return;
        }

        // Stage succeeded
        context[stageName] = result.data;
        stageStatuses[i].status = 'done';
        stageStatuses[i].completedAt = new Date();

        // Save checkpoint
        const newCheckpoint: PipelineCheckpoint = {
          completedStages: stageStatuses.filter((s) => s.status === 'done').map((s) => s.name),
          stageData: context,
          lastStage: stageName,
        };

        await this.updateJob(jobId, {
          stages: JSON.stringify(stageStatuses),
          checkpoint: JSON.stringify(newCheckpoint),
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        await this.failStage(jobId, stageName, stageStatuses, errorMessage);
        return;
      }
    }

    // All stages completed
    await this.updateJob(jobId, {
      status: 'done',
      currentStage: null,
      stages: JSON.stringify(stageStatuses),
    });
  }

  /**
   * Retry a failed job from the last failed stage.
   */
  async retryJob(jobId: string) {
    const job = await this.prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    if (job.status !== 'failed') {
      throw new Error('Can only retry failed jobs');
    }

    // Parse options
    const options: PipelineOptions = JSON.parse(job.options);

    // Run pipeline (it will resume from checkpoint)
    await this.runPipeline(jobId, job.topicId, options);
  }

  private async failStage(
    jobId: string,
    stageName: string,
    stageStatuses: StageStatus[],
    error: string,
  ) {
    const stageIndex = this.stages.indexOf(stageName);
    stageStatuses[stageIndex].status = 'failed';
    stageStatuses[stageIndex].error = error;
    stageStatuses[stageIndex].completedAt = new Date();

    await this.updateJob(jobId, {
      status: 'failed',
      currentStage: stageName,
      stages: JSON.stringify(stageStatuses),
    });
  }

  private async updateJob(jobId: string, data: any) {
    await this.prisma.generationJob.update({
      where: { id: jobId },
      data,
    });
  }
}
