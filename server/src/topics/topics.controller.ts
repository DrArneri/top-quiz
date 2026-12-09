import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { TopicsService } from './topics.service.js';
import { JobsService } from '../jobs/jobs.service.js';
import {
  CreateCustomTopicDtoSchema,
  GetTopicsQueryDtoSchema,
  SearchTopicsQueryDtoSchema,
} from './dto/topics.dto.js';

@Controller('topics')
export class TopicsController {
  constructor(
    private readonly topicsService: TopicsService,
    private readonly jobsService: JobsService,
  ) {}

  @Post('refresh')
  async refreshTopics() {
    return this.topicsService.refreshTopics();
  }

  @Get()
  async getTopics(@Query() query: any) {
    const validated = GetTopicsQueryDtoSchema.parse(query);
    return this.topicsService.getTopics(validated.kind);
  }

  @Get('search')
  async searchTopics(@Query() query: any) {
    const validated = SearchTopicsQueryDtoSchema.parse(query);
    return this.topicsService.searchTopics(validated.q);
  }

  @Post('custom')
  async createCustomTopic(@Body() body: any) {
    const validated = CreateCustomTopicDtoSchema.parse(body);
    return this.topicsService.createCustomTopic(validated.query, validated.externalId);
  }

  @Get(':id')
  async getTopicById(@Param('id') id: string) {
    return this.topicsService.getTopicById(id);
  }

  @Post(':id/generate')
  async generateQuizzes(@Param('id') id: string, @Body() body: any) {
    return this.jobsService.createJob(id, {
      useLlm: body.useLlm || false,
      simulateFailure: body.simulateFailure,
    });
  }
}
