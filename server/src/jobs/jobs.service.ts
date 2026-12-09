import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PipelineService } from '../pipeline/pipeline.service.js';
import { PipelineOptions } from '../pipeline/pipeline.types.js';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private prisma: PrismaService,
    private pipelineService: PipelineService,
  ) {}

  /**
   * Create and start a generation job for a topic.
   */
  async createJob(topicId: string, options: PipelineOptions = {}) {
    // Verify topic exists
    const topic = await this.prisma.topic.findUnique({ where: { id: topicId } });
    if (!topic) {
      throw new NotFoundException(`Topic ${topicId} not found`);
    }

    // Create job record
    const job = await this.prisma.generationJob.create({
      data: {
        topicId,
        status: 'running',
        stages: JSON.stringify([]),
        options: JSON.stringify(options),
      },
    });

    // Start pipeline asynchronously (don't await)
    this.pipelineService.runPipeline(job.id, topicId, options).catch((error) => {
      this.logger.error(`Pipeline failed for job ${job.id}: ${error}`);
    });

    return { jobId: job.id };
  }

  /**
   * Get job status and details.
   */
  async getJob(jobId: string) {
    const job = await this.prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException(`Job ${jobId} not found`);
    }

    return {
      id: job.id,
      topicId: job.topicId,
      status: job.status,
      currentStage: job.currentStage,
      stages: job.stages ? JSON.parse(job.stages) : [],
      options: job.options ? JSON.parse(job.options) : {},
      warnings: job.warnings ? JSON.parse(job.warnings) : [],
      createdAt: job.createdAt,
    };
  }

  /**
   * Retry a failed job from the last failed stage.
   */
  async retryJob(jobId: string) {
    const job = await this.prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException(`Job ${jobId} not found`);
    }

    if (job.status !== 'failed') {
      throw new Error('Can only retry failed jobs');
    }

    // Start retry asynchronously
    this.pipelineService.retryJob(jobId).catch((error) => {
      this.logger.error(`Retry failed for job ${jobId}: ${error}`);
    });

    return { message: 'Job retry started', jobId };
  }
}
