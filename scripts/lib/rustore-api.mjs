import { readBody } from './http.mjs';

const API_BASE = 'https://backapi-m.rustore.ru/';
const USER_AGENT = 'RuStore/1.117.1.0 (Android)';

// Профиль устройства, под который RuStore подбирает APK.
const DEVICE = {
  firstInstall: true,
  mobileServices: [],
  supportedAbis: ['arm64-v8a', 'armeabi-v7a'],
  screenDensity: 420,
  supportedLocales: ['ru', 'en'],
  sdkVersion: 35,
  signatureFingerprints: [],
};

export const storePageUrl = (packageName) => `https://www.rustore.ru/catalog/app/${packageName}`;

export function createRustoreApi(http) {
  async function requestJson(route, { params = {}, json } = {}) {
    const url = new URL(route, API_BASE);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));

    const headers = { Accept: 'application/json', 'User-Agent': USER_AGENT };
    const body = json === undefined ? undefined : JSON.stringify(json);
    if (body) headers['Content-Type'] = 'application/json';

    const { res, status } = await http.open(url, { method: body ? 'POST' : 'GET', headers, body });
    const text = await readBody(res);
    if (status < 200 || status >= 300) {
      throw new Error(`HTTP ${status} ${url}: ${text.slice(0, 300).replace(/\s+/g, ' ')}`);
    }
    try {
      return text ? JSON.parse(text) : null;
    } catch {
      throw new Error(`Ответ не JSON: ${text.slice(0, 200)}`);
    }
  }

  return {
    async search(query) {
      const params = { pageNumber: 0, pageSize: 30, query, ignoreSpellchecker: false };
      const page = (await requestJson('applicationData/apps', { params }))?.body;
      if (!Array.isArray(page?.content)) {
        throw new Error('Ответ поиска RuStore не содержит body.content');
      }
      return page;
    },

    async appDetails(packageName) {
      const list = await requestJson('v2/showcase/store-app', {
        json: { packageNames: [packageName] },
      });
      const apps = Array.isArray(list) ? list : [];
      const app = apps.find((item) => item?.packageName === packageName) ?? apps[0];
      if (!app?.id) throw new Error(`Приложение ${packageName} не найдено в RuStore`);
      return app;
    },

    downloadLinks(appId, { splits }) {
      return requestJson('v5/showcase/apps/download-link', {
        json: { ...DEVICE, appId, withoutSplits: !splits },
      });
    },
  };
}
