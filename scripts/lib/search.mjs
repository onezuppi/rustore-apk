import { storePageUrl } from './rustore-api.mjs';

function toResult(app) {
  return {
    packageName: app.packageName,
    appName: app.appName ?? null,
    versionCode: app.versionCode ?? null,
    appId: app.appId ?? null,
    storeSource: app.storeSource ?? null,
    storeUrl: app.packageName ? storePageUrl(app.packageName) : null,
  };
}

export async function runSearch(api, { query, limit, json }) {
  const page = await api.search(query);
  const apps = page.content.slice(0, limit).map(toResult);

  if (json) {
    console.log(JSON.stringify(apps, null, 2));
    return;
  }
  if (!apps.length) {
    console.log(`Ничего не найдено по запросу "${query}".`);
    return;
  }
  console.log(`Показано: ${apps.length} из ${page.content.length} (страниц: ${page.totalPages ?? '?'})`);
  apps.forEach((app, i) => {
    console.log(
      `${i + 1}. ${app.packageName} | ${app.appName ?? ''} | versionCode=${app.versionCode ?? '?'} | ${app.storeUrl}`,
    );
  });
}
