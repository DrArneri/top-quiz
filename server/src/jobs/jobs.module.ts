import { Module } from '@nestjs/common';
import { JobsController } from './jobs.controller.js';
import { JobsService } from './jobs.service.js';
import { PipelineService } from '../pipeline/pipeline.service.js';
import { FetchStage } from '../pipeline/stages/fetch.stage.js';
import { FactsStage } from '../pipeline/stages/facts.stage.js';
import { WikipediaClient } from '../sources/wikipedia.client.js';
import { TMDBClient } from '../sources/tmdb.client.js';

@Module({
  controllers: [JobsController],
  providers: [JobsService, PipelineService, FetchStage, FactsStage, WikipediaClient, TMDBClient],
  exports: [JobsService],
})
export class JobsModule {}
