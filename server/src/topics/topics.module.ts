import { Module } from '@nestjs/common';
import { TopicsController } from './topics.controller.js';
import { TopicsService } from './topics.service.js';
import { WikipediaClient } from '../sources/wikipedia.client.js';
import { TMDBClient } from '../sources/tmdb.client.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { JobsModule } from '../jobs/jobs.module.js';

@Module({
  imports: [JobsModule],
  controllers: [TopicsController],
  providers: [TopicsService, WikipediaClient, TMDBClient, PopularityService],
  exports: [TopicsService],
})
export class TopicsModule {}
