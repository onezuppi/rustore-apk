import fs from 'node:fs';
import tls from 'node:tls';

const MINCIFRY_ROOT = new URL('../../certs/russian_trusted_root_ca.crt', import.meta.url);

/**
 * Обычные доверенные корни Node плюс корень Минцифры.
 * Действует только внутри этого скрипта, системное хранилище не меняется.
 */
export function trustedCertificates() {
  const defaults = tls.getCACertificates?.('default') ?? tls.rootCertificates;
  return [...defaults, fs.readFileSync(MINCIFRY_ROOT, 'utf8')];
}
