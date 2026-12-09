import { BadGatewayException, BadRequestException, HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WikiArticle } from './interfaces/WikiArticle.interface.js';
import { articlesCleaner } from './utils/articlesCleaner.js';
import { getSearchUrl } from './utils/wikiQuerySearchParams.js';

@Injectable()
export class ArticleService {
    WIKIMEDIA_URL: string
    USER_AGENT: string
    constructor(
        private readonly configService: ConfigService
    ){
        this.WIKIMEDIA_URL=configService.getOrThrow<string>('WIKIMEDIA_URL')
        this.USER_AGENT=configService.getOrThrow<string>('USER_AGENT')
    }

     async getPopularArticlesList(): Promise<WikiArticle[]> {
        const year = new Date().getFullYear()
        const month = new Date().getMonth()

        let articleArr

        try {
            const res = await fetch(`${this.WIKIMEDIA_URL}${year}/${month}/all-days`, {
                headers: {
                    'User-Agent': this.USER_AGENT
                }
            })
            
            if(!res.ok){
                throw new BadGatewayException(`Wikimedia ответила статусом ${res.status}`);
            }

            if(res.status === 429){
                throw new HttpException('Слишком большое количество запросов на сервис Википедии. Подождите минуту, пожалуйста', 429)
            }

            articleArr = await res.json()
        } catch(e){
            throw new BadRequestException('Что-то пошло не так при сборе статистики, попытайтесь сделать запрос снова!')
        }

        const preArr = await articleArr?.items[0]?.articles.slice(0, 100)

        const clearArr = await preArr.filter(articlesCleaner)

        return clearArr
    }
    //[{"article":"Grand_Theft_Auto_VI","views":443194,"rank":3},{"article":"Список_умерших_в_2026_году","views":423872,"rank":4}

    async getPopularArticlesCategories(title: string){
        const res = await fetch(getSearchUrl(this.configService, title), {
            headers: {
                'User-Agent' : this.USER_AGENT
            }
        })

        const data = await res.json()

        return await data
    }
}
