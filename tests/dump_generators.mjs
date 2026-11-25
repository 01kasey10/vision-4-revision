// Dumps generator params + computed answers for many seeds so Python can recompute them independently.
// Usage: node tests/dump_generators.mjs [seedsPerGenerator=200] > tests/out/generator_dump.json
import { GENERATORS, scenarioDump } from '../js/generators/index.js';

const N = Number(process.argv[2] || 200);
const out = [];
for (const g of GENERATORS) {
  for (let i = 0; i < N; i++) {
    const seed = (Math.imul(i + 1, 2654435761) >>> 0) ^ 0x5bd1e995; // spread seeds deterministically
    out.push(scenarioDump(g, seed >>> 0));
  }
}
process.stdout.write(JSON.stringify(out));
