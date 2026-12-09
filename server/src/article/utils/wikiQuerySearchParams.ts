import { ConfigService } from "@nestjs/config";


export function getSearchUrl(configService: ConfigService, title: string){
    const searchParams = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    titles: title,
    prop: 'categories',
    cllimit: 'max',
    clshow: '!hidden',
    redirects: '1'
    });

    const baseUrl = configService.getOrThrow<string>('WIKI_API_URL');
    
    return `${baseUrl}?${searchParams.toString()}`
}