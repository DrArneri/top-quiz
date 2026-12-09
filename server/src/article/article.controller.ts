import { Body, Controller, Get } from '@nestjs/common';
import { ArticleService } from './article.service.js';

@Controller('article')
export class ArticleController {
  constructor(private readonly articleService: ArticleService) {}

  @Get('get-articles')
  async get(){
    return await this.articleService.getPopularArticlesList()
  }

  @Get('get-categories')
  async getCategories(@Body('title') title: string){
    return await this.articleService.getPopularArticlesCategories(title)
  }
}
