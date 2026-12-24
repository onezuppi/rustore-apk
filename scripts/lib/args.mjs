import path from 'node:path';
import { parseArgs as parseNodeArgs } from 'node:util';

export const HELP = `Использование:
  node rustore-apk.mjs search --query "<текст>" [--limit 10] [--json]
  node rustore-apk.mjs download --package <packageName> [--out <каталог>] [--splits] [--no-download]

Команды:
  search    Найти приложения в RuStore по запросу
  download  Скачать APK и записать сведения о нем в rustore-result.json

Опции:
  --query <текст>          Поисковый запрос для search
  --package <packageName>  Пакет приложения для download
  --limit <n>              Сколько результатов search показать (по умолчанию 10)
  --json                   Вывести результаты search в JSON
  --out <каталог>          Куда сохранять файлы (по умолчанию ./downloads)
  --splits                 Скачать split-части вместо одного универсального APK
  --no-download            Только показать метаданные и ссылки
  --help, -h               Показать эту справку
`;

const OPTIONS = {
  query: { type: 'string' },
  package: { type: 'string' },
  limit: { type: 'string', default: '10' },
  out: { type: 'string', default: 'downloads' },
  json: { type: 'boolean', default: false },
  splits: { type: 'boolean', default: false },
  'no-download': { type: 'boolean', default: false },
  help: { type: 'boolean', short: 'h', default: false },
};

export function parseArgs(argv) {
  let parsed;
  try {
    parsed = parseNodeArgs({ args: argv, options: OPTIONS, allowPositionals: true });
  } catch (err) {
    throw new Error(`Неверные аргументы: ${err.message}`);
  }
  const { values, positionals } = parsed;
  if (values.help || argv.length === 0) return { help: true };

  const [command, ...extra] = positionals;
  if (extra.length) throw new Error(`Лишние аргументы: ${extra.join(' ')}`);
  if (command !== 'search' && command !== 'download') {
    throw new Error('Укажите команду: search или download (--help для справки)');
  }
  if (command === 'search' && !values.query) throw new Error('Для search нужен --query');
  if (command === 'download' && !values.package) throw new Error('Для download нужен --package');

  const limit = Number(values.limit);
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error('--limit должен быть положительным целым числом');
  }

  return {
    help: false,
    command,
    query: values.query,
    packageName: values.package,
    limit,
    out: path.resolve(values.out),
    json: values.json,
    splits: values.splits,
    noDownload: values['no-download'],
  };
}
