import { WikiArticle } from "../interfaces/WikiArticle.interface.js";

const BAN_WORDS = new Set(['Заглавная_страница', 'Main_Page', '-', 'Порнография'])

const BAN_NAMESPACES = new Set(
  ['служебная', 'special', 'википедия', 'wikipedia', 'файл', 'file', 'категория', 'category',
   'шаблон', 'template', 'портал', 'portal', 'участник', 'user', 'справка', 'help', 'обсуждение']
);

export function articlesCleaner({article}: WikiArticle){
    if(BAN_WORDS.has(article)) return false

    const colonIndex = article.indexOf(':')

    if (colonIndex > 0 && BAN_NAMESPACES.has(article.slice(0, colonIndex).toLowerCase())){
        return false
    }

    return true
}   