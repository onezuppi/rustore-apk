// Потоковый XXH64: RuStore отдает этот хеш как контрольную сумму файла.
const MASK = (1n << 64n) - 1n;
const P1 = 11400714785074694791n;
const P2 = 14029467366897019727n;
const P3 = 1609587929392839161n;
const P4 = 9650029242287828579n;
const P5 = 2870177450012600261n;
const STRIPE = 32;

const rotl = (x, r) => ((x << r) | (x >> (64n - r))) & MASK;
const round = (acc, input) => (rotl((acc + input * P2) & MASK, 31n) * P1) & MASK;
const mergeRound = (acc, value) => ((acc ^ round(0n, value)) * P1 + P4) & MASK;

export class XXH64 {
  #seed;
  #lanes;
  #total = 0n;
  #tail = Buffer.alloc(0);

  constructor(seed = 0n) {
    this.#seed = seed & MASK;
    this.#lanes = [seed + P1 + P2, seed + P2, seed, seed - P1].map((v) => v & MASK);
  }

  update(chunk) {
    this.#total += BigInt(chunk.length);
    const data = this.#tail.length ? Buffer.concat([this.#tail, chunk]) : chunk;
    let offset = 0;
    for (; offset + STRIPE <= data.length; offset += STRIPE) {
      for (let lane = 0; lane < 4; lane++) {
        this.#lanes[lane] = round(this.#lanes[lane], data.readBigUInt64LE(offset + lane * 8));
      }
    }
    this.#tail = Buffer.from(data.subarray(offset));
    return this;
  }

  digestHex() {
    let h = (this.#seed + P5) & MASK;
    if (this.#total >= BigInt(STRIPE)) {
      const [v1, v2, v3, v4] = this.#lanes;
      h = (rotl(v1, 1n) + rotl(v2, 7n) + rotl(v3, 12n) + rotl(v4, 18n)) & MASK;
      h = this.#lanes.reduce(mergeRound, h);
    }
    h = this.#mixTail((h + this.#total) & MASK);
    h = ((h ^ (h >> 33n)) * P2) & MASK;
    h = ((h ^ (h >> 29n)) * P3) & MASK;
    h ^= h >> 32n;
    return h.toString(16).padStart(16, '0');
  }

  #mixTail(h) {
    const data = this.#tail;
    let offset = 0;
    for (; offset + 8 <= data.length; offset += 8) {
      h = (rotl(h ^ round(0n, data.readBigUInt64LE(offset)), 27n) * P1 + P4) & MASK;
    }
    if (offset + 4 <= data.length) {
      const word = (BigInt(data.readUInt32LE(offset)) * P1) & MASK;
      h = (rotl(h ^ word, 23n) * P2 + P3) & MASK;
      offset += 4;
    }
    for (; offset < data.length; offset++) {
      h = (rotl(h ^ ((BigInt(data[offset]) * P5) & MASK), 11n) * P1) & MASK;
    }
    return h;
  }
}
