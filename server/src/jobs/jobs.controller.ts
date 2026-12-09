import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { JobsService } from './jobs.service.js';
import { CreateJobDtoSchema } from './dto/jobs.dto.js';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  async createJob(@Body() body: any) {
    const validated = CreateJobDtoSchema.parse(body);
    return this.jobsService.createJob(validated.topicId, {
      useLlm: validated.useLlm,
      simulateFailure: validated.simulateFailure,
    });
  }

  @Get(':id')
  async getJob(@Param('id') id: string) {
    return this.jobsService.getJob(id);
  }

  @Post(':id/retry')
  async retryJob(@Param('id') id: string) {
    return this.jobsService.retryJob(id);
  }
}
