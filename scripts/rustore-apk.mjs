#!/usr/bin/env node
// Поиск и скачивание APK из RuStore через API мобильного клиента RuStore.
// Только встроенные модули Node.js 22.2+.
import process from 'node:process';
import { HELP, parseArgs } from './lib/args.mjs';
import { runDownload } from './lib/download.mjs';
import { createHttpClient } from './lib/http.mjs';
import { createRustoreApi } from './lib/rustore-api.mjs';
import { runSearch } from './lib/search.mjs';

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP);
    return;
  }
  const http = createHttpClient();
  const api = createRustoreApi(http);
  try {
    if (args.command === 'search') await runSearch(api, args);
    else await runDownload(api, http, args);
  } finally {
    http.close();
  }
}

main().catch((err) => {
  console.error(`Ошибка: ${err.message}`);
  process.exitCode = 1;
});
