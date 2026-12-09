// Service page filters
export const SERVICE_PREFIXES = [
  'служебная',
  'special',
  'википедия',
  'wikipedia',
  'файл',
  'file',
  'категория',
  'category',
  'шаблон',
  'template',
  'портал',
  'portal',
  'участник',
  'user',
  'справка',
  'help',
  'обсуждение',
];

// Exact names to filter
export const BANNED_EXACT_NAMES = ['Заглавная_страница', 'Main_Page', '-'];

// Service category patterns
export const SERVICE_CATEGORY_PREFIXES = ['Википедия:', 'Шаблон:', 'Портал:'];

export const SERVICE_CATEGORY_PATTERNS = [
  /^Статьи/,
  /^Страницы/,
  /^Незавершённые статьи/,
  /^Википедия/,
  /^Все статьи/,
  /^Избранные статьи/,
  /^Хорошие статьи/,
  /шаблон/i,
];

// Get ban words from env
export function getBanWords(): string[] {
  const banWords = process.env.BAN_WORDS || '';
  return banWords.split(',').map((w) => w.trim()).filter(Boolean);
}
