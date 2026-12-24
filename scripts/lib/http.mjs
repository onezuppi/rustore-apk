import https from 'node:https';
import { trustedCertificates } from './certificates.mjs';

const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 5;
const TIMEOUT_MS = 60_000;

export async function readBody(res) {
  const chunks = [];
  for await (const chunk of res) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

/** HTTPS-клиент с проверкой TLS. Переход на http запрещен, в том числе по редиректу. */
export function createHttpClient() {
  const agent = new https.Agent({ keepAlive: true, ca: trustedCertificates() });

  function open(url, options = {}, redirects = MAX_REDIRECTS) {
    const target = new URL(url);
    if (target.protocol !== 'https:') {
      return Promise.reject(new Error(`Разрешен только https: ${target}`));
    }
    const { method = 'GET', headers = {}, body } = options;
    return new Promise((resolve, reject) => {
      const req = https.request(target, { method, headers, agent }, (res) => {
        const status = res.statusCode ?? 0;
        if (!REDIRECTS.has(status) || !res.headers.location) {
          resolve({ res, status, url: target.toString() });
          return;
        }
        res.resume();
        if (redirects <= 0) {
          reject(new Error('Слишком много редиректов'));
          return;
        }
        const nextOptions = status === 303 ? { headers } : options;
        open(new URL(res.headers.location, target), nextOptions, redirects - 1).then(resolve, reject);
      });
      req.setTimeout(TIMEOUT_MS, () => req.destroy(new Error('Таймаут запроса')));
      req.on('error', reject);
      req.end(body);
    });
  }

  return { open, close: () => agent.destroy() };
}
