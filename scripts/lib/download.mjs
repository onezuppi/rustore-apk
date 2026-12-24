import fs from 'node:fs';
import path from 'node:path';
import { readBody } from './http.mjs';
import { storePageUrl } from './rustore-api.mjs';
import { saveVerified } from './save-file.mjs';

const formatBytes = (n) => `${(n / 1024 / 1024).toFixed(2)} МБ`;

async function resolveRelease(api, { packageName, splits }) {
  const app = await api.appDetails(packageName);
  const links = await api.downloadLinks(app.id, { splits });
  const files = (links?.downloads ?? []).map((item) => item?.fileInfo).filter(Boolean);
  if (!files.length) throw new Error('RuStore не вернул ссылок на APK');
  if (files.some((f) => !f.url || typeof f.size !== 'number' || typeof f.hash !== 'string')) {
    throw new Error('RuStore вернул неполные данные файла');
  }
  return {
    packageName: app.packageName ?? packageName,
    appId: app.id,
    appName: app.name ?? null,
    versionCode: links.versionCode ?? app.versionCode ?? null,
    versionId: links.versionId ?? app.versionId ?? null,
    files,
  };
}

function printRelease(release) {
  console.log(`RuStore: ${release.appName ?? release.packageName} (${release.packageName})`);
  console.log(
    `appId=${release.appId} versionCode=${release.versionCode ?? '?'} versionId=${release.versionId ?? '?'}`,
  );
  console.log(`Страница: ${storePageUrl(release.packageName)}`);
  release.files.forEach((file, i) => {
    console.log(`  ${i + 1}. ${formatBytes(file.size)} | xxh64=${file.hash} | ${file.url}`);
  });
}

async function downloadFile(http, file, dest) {
  const { res, status } = await http.open(file.url, { headers: { Accept: '*/*' } });
  if (status !== 200) {
    throw new Error(`Скачивание ${file.url}: HTTP ${status} ${(await readBody(res)).slice(0, 200)}`);
  }
  return saveVerified(res, dest, file);
}

export async function runDownload(api, http, args) {
  const release = await resolveRelease(api, args);
  printRelease(release);
  if (args.noDownload) {
    console.log('--no-download: файлы не скачиваются.');
    return;
  }

  fs.mkdirSync(args.out, { recursive: true });
  const safeName = release.packageName.replace(/[^A-Za-z0-9._-]/g, '_');
  const universal = !args.splits && release.files.length === 1;
  const saved = [];

  for (const [i, file] of release.files.entries()) {
    const suffix = universal ? '' : `-${i + 1}`;
    const fileName = `${safeName}-${release.versionCode}${suffix}.apk`;
    console.log(`Скачивание ${i + 1}/${release.files.length}: ${fileName}, ${formatBytes(file.size)}`);
    const result = await downloadFile(http, file, path.join(args.out, fileName));
    console.log(`[OK] ${fileName}: sha256=${result.sha256}`);
    saved.push({ path: fileName, role: universal ? 'base' : 'unknown', url: file.url, ...result });
  }

  const report = {
    version: 1,
    source: 'rustore',
    store_url: storePageUrl(release.packageName),
    package: release.packageName,
    app_id: release.appId,
    app_name: release.appName,
    version_code: release.versionCode,
    version_id: release.versionId,
    fetched_at: new Date().toISOString(),
    without_splits: !args.splits,
    files: saved,
  };
  const reportPath = path.join(args.out, 'rustore-result.json');
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Результат: ${reportPath}`);
}
