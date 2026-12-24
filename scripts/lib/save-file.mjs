import crypto from 'node:crypto';
import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { XXH64 } from './xxh64.mjs';

/**
 * Пишет поток во временный файл и переименовывает его только после проверки
 * размера и XXH64. При ошибке временный файл удаляется.
 */
export async function saveVerified(source, dest, expected) {
  const part = `${dest}.part`;
  const xxh = new XXH64();
  const sha = crypto.createHash('sha256');
  let bytes = 0;

  async function* measure(chunks) {
    for await (const chunk of chunks) {
      bytes += chunk.length;
      xxh.update(chunk);
      sha.update(chunk);
      yield chunk;
    }
  }

  try {
    await pipeline(source, measure, fs.createWriteStream(part));
    if (bytes !== expected.size) {
      throw new Error(`Размер файла не совпал: ожидалось ${expected.size}, получено ${bytes}`);
    }
    const xxh64 = xxh.digestHex();
    if (xxh64 !== expected.hash) {
      throw new Error(`XXH64 не совпал: ожидалось ${expected.hash}, получено ${xxh64}`);
    }
    fs.renameSync(part, dest);
    return { bytes, xxh64, sha256: sha.digest('hex') };
  } catch (err) {
    fs.rmSync(part, { force: true });
    throw err;
  }
}
