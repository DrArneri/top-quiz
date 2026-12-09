import { Module } from '@nestjs/common';
import { JobsController } from './jobs.controller.js';
import { JobsService } from './jobs.service.js';
import { PipelineService } from '../pipeline/pipeline.service.js';
import { FetchStage } from '../pipeline/stages/fetch.stage.js';
import { FactsStage } from '../pipeline/stages/facts.stage.js';
import { GenerateStage } from '../pipeline/stages/generate.stage.js';
import { WikipediaClient } from '../sources/wikipedia.client.js';
import { TMDBClient } from '../sources/tmdb.client.js';
import { GeneratorRegistry } from '../pipeline/generators/registry.js';
import { ChoiceGenerator } from '../pipeline/generators/choice.generator.js';
import { ImageGuessGenerator } from '../pipeline/generators/image-guess.generator.js';
import { TrueFalseGenerator } from '../pipeline/generators/true-false.generator.js';
import { CategoryGenerator } from '../pipeline/generators/category.generator.js';
import { OrderingGenerator } from '../pipeline/generators/ordering.generator.js';

@Module({
  controllers: [JobsController],
  providers: [
    JobsService,
    PipelineService,
    FetchStage,
    FactsStage,
    GenerateStage,
    WikipediaClient,
    TMDBClient,
    GeneratorRegistry,
    ChoiceGenerator,
    ImageGuessGenerator,
    TrueFalseGenerator,
    CategoryGenerator,
    OrderingGenerator,
  ],
  exports: [JobsService],
})
export class JobsModule {}
