import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { parseArgs } from '../scripts/lib/args.mjs';
import { trustedCertificates } from '../scripts/lib/certificates.mjs';
import { createHttpClient } from '../scripts/lib/http.mjs';
import { saveVerified } from '../scripts/lib/save-file.mjs';
import { XXH64 } from '../scripts/lib/xxh64.mjs';

const xxh = (...parts) => parts.reduce((h, p) => h.update(Buffer.from(p)), new XXH64()).digestHex();

test('XXH64 совпадает с эталонными значениями', () => {
  assert.equal(xxh(''), 'ef46db3751d8e999');
  assert.equal(xxh('abc'), '44bc2cf5ad770999');
  assert.equal(xxh('Nobody inspects the spammish repetition'), 'fbcea83c8a378bf1');
  assert.equal(xxh('Nobody inspects', ' the spammish repetition'), 'fbcea83c8a378bf1');
});

test('аргументы разбираются и проверяются', () => {
  const args = parseArgs(['download', '--package', 'a.b', '--splits', '--no-download']);
  assert.equal(args.packageName, 'a.b');
  assert.ok(args.splits && args.noDownload);
  assert.throws(() => parseArgs(['search']), /--query/);
  assert.throws(() => parseArgs(['search', '--query', 'x', '--limit', '0']), /--limit/);
  assert.throws(() => parseArgs(['search', '--query', 'x', '--insecure']), /Неверные аргументы/);
});

test('в доверенных есть корень Минцифры', () => {
  const names = trustedCertificates().map((pem) => new crypto.X509Certificate(pem).subject);
  assert.ok(names.some((subject) => subject.includes('Russian Trusted Root CA')));
});

test('http отклоняется', async () => {
  const http = createHttpClient();
  await assert.rejects(http.open('http://example.com/'), /только https/);
  http.close();
});

test('файл сохраняется только после проверки', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rustore-apk-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const dest = path.join(dir, 'a.apk');
  const source = () => Readable.from([Buffer.from('abc')]);

  await assert.rejects(saveVerified(source(), dest, { size: 3, hash: '0' }), /XXH64/);
  await assert.rejects(saveVerified(source(), dest, { size: 4, hash: '0' }), /Размер/);
  assert.deepEqual(fs.readdirSync(dir), []);

  const result = await saveVerified(source(), dest, { size: 3, hash: '44bc2cf5ad770999' });
  assert.equal(result.bytes, 3);
  assert.equal(fs.readFileSync(dest, 'utf8'), 'abc');
});
