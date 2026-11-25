// ENGN2219 Computer Architecture generators. Verified by tests/py/verify_arch.py.
import { L, fmt, u } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });
const T = (label, canonical, extra, rest) => ({ label, kind: 'text', accepted: [canonical, ...extra], value: canonical, ...rest });
const bin = (v, bits) => (v >>> 0).toString(2).padStart(bits, '0').slice(-bits);
const hex = (v, digits) => (v >>> 0).toString(16).toUpperCase().padStart(digits, '0').slice(-digits);
const nib = (b) => b.replace(/(.{4})(?=.)/g, '$1 ');

// ---------------------------------------------------------------- Number systems
const numberSystems = {
  id: 'arch.number-systems.conversions', course: 'arch', topic: 'number-systems', title: 'Binary, hexadecimal and two\'s complement',
  scenario(rng) {
    const N = rng.int(20, 250), m = rng.int(5, 120), pat = rng.int(128, 255);
    const b = bin(N, 8), h = hex(N, 2), tc = hex(256 - m, 2), patVal = pat - 256;
    const divs = []; let x = N; while (x > 0) { divs.push(`${x} ÷ 2 = ${Math.floor(x / 2)} r ${x % 2}`); x = Math.floor(x / 2); }
    return {
      params: { N, m, pat },
      intro: 'Work with 8-bit values. Answer binary as 8 bits and hexadecimal as 2 digits (prefixes such as 0x are optional).',
      concept: 'Binary place values are powers of 2; each hex digit is exactly 4 bits. In n-bit two\'s complement the MSB has weight −2ⁿ⁻¹; to negate, invert all bits and add 1 (equivalently 2ⁿ − m).',
      quantities: {
        bin: T(`the 8-bit binary representation of ${N}`, b, [nib(b), `0b${b}`], { prompt: `convert ${N} (decimal) to 8-bit binary`, method: 'Repeated division by 2 (remainders give bits from LSB up), or subtract powers of 2.', working: divs.slice(0, 3).join('; '), steps: [divs.join('<br>'), `Reading remainders bottom-up: $${b}_2$`] }),
        hex: T(`the hexadecimal representation of ${N}`, h, [`0x${h}`, `${h}h`], { prompt: `convert ${N} (decimal) to hexadecimal`, method: 'Group the binary into 4-bit nibbles, or divide by 16.', working: `${N} = 16 × ${Math.floor(N / 16)} + ${N % 16}`, steps: [`$${N} = 16\\times${Math.floor(N / 16)} + ${N % 16}$`, `Digits: ${hex(Math.floor(N / 16), 1)} and ${hex(N % 16, 1)} → $\\mathrm{${h}}_{16}$ (binary ${nib(b)})`] }),
        tc: T(`the 8-bit two's complement of −${m}, in hexadecimal`, tc, [`0x${tc}`, `${tc}h`], { prompt: `give the 8-bit two's-complement representation of −${m} in hexadecimal`, method: `Write ${m} in binary, invert every bit, add 1 (or compute 256 − ${m}).`, working: `${m} = ${nib(bin(m, 8))}`, steps: [`$${m} = ${nib(bin(m, 8))}_2$`, `Invert: ${nib(bin(~m, 8))}; add 1: ${nib(bin(256 - m, 8))}`, `= $\\mathrm{${tc}}_{16}$ (= 256 − ${m} = ${256 - m})`] }),
        pat: Q(`the decimal value of the 8-bit two's complement pattern ${nib(bin(pat, 8))}`, patVal, '', { absTol: 1e-9, prompt: `find the signed decimal value of the 8-bit two's-complement pattern ${nib(bin(pat, 8))}`, method: 'MSB is 1 so the value is negative: value = unsigned − 256 (MSB weight −128).', working: `unsigned value = ${pat}`, steps: [`Unsigned: ${pat}`, `Signed: $-128 + ${pat - 128} = ${patVal}$`], distractors: [pat, -(pat - 128), -(255 - pat), patVal - 1] }),
      },
      mcq: 'pat', short: 'hex', long: ['bin', 'hex', 'tc', 'pat'],
    };
  },
};

// ---------------------------------------------------------------- Boolean logic
function randExpr(rng, depth) {
  if (depth === 0 || rng.chance(0.25)) {
    const v = rng.pick(['A', 'B', 'C']);
    return rng.chance(0.35) ? { op: 'not', a: { op: 'var', v } } : { op: 'var', v };
  }
  return { op: rng.pick(['and', 'or']), a: randExpr(rng, depth - 1), b: randExpr(rng, depth - 1) };
}
const evalE = (e, env) => (e.op === 'var' ? env[e.v] : e.op === 'not' ? !evalE(e.a, env) : e.op === 'and' ? evalE(e.a, env) && evalE(e.b, env) : evalE(e.a, env) || evalE(e.b, env));
function texE(e, parent = '') {
  if (e.op === 'var') return e.v;
  if (e.op === 'not') return `\\overline{${texE(e.a)}}`;
  if (e.op === 'and') return `${texE(e.a, 'and')}\\cdot ${texE(e.b, 'and')}`;
  const s = `${texE(e.a, 'or')} + ${texE(e.b, 'or')}`;
  return parent === 'and' ? `(${s})` : s;
}
function pyE(e) {
  if (e.op === 'var') return e.v;
  if (e.op === 'not') return `(not ${pyE(e.a)})`;
  return `(${pyE(e.a)} ${e.op} ${pyE(e.b)})`;
}
const boolean = {
  id: 'arch.boolean.truth-table', course: 'arch', topic: 'boolean', title: 'Truth tables and minterms of a Boolean expression',
  scenario(rng) {
    let e, ms;
    do {
      e = randExpr(rng, 2);
      ms = [];
      for (let i = 0; i < 8; i++) if (evalE(e, { A: !!(i & 4), B: !!(i & 2), C: !!(i & 1) })) ms.push(i);
    } while (ms.length < 2 || ms.length > 6 || !/A/.test(pyE(e)) || !/B/.test(pyE(e)) || !/C/.test(pyE(e)));
    const fmtM = (list) => `$F = \\sum m(${list.join(',')})$`;
    const wrong = [];
    const flip = (k) => { const s = new Set(ms); if (s.has(k)) s.delete(k); else s.add(k); return [...s].sort((a, b) => a - b); };
    for (const k of rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7])) { if (wrong.length >= 2) break; const w = flip(k); if (w.length) wrong.push(w); }
    wrong.push([0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !ms.includes(i)));
    const opts = [fmtM(ms), ...wrong.map(fmtM)];
    const tbl = [...Array(8).keys()].map((i) => `${(i >> 2) & 1}${(i >> 1) & 1}${i & 1} → ${evalE(e, { A: !!(i & 4), B: !!(i & 2), C: !!(i & 1) }) ? 1 : 0}`).join(', ');
    const pt = rng.int(0, 7), val = evalE(e, { A: !!(pt & 4), B: !!(pt & 2), C: !!(pt & 1) }) ? 1 : 0;
    const Ftex = texE(e);
    return {
      params: { expr: pyE(e), pt },
      intro: `Consider $F(A, B, C) = ${Ftex}$, where minterm $m_i$ has $ABC$ equal to $i$ in binary (A is the MSB).`,
      concept: 'Evaluate F for all 2³ input combinations; the rows where F = 1 are its minterms (sum-of-products canonical form). Precedence: NOT, then AND (·), then OR (+).',
      quantities: {
        mins: { kind: 'choice', label: 'the canonical sum-of-minterms form of F', options: opts, correct: 0, method: 'Build the full truth table and list the rows where F = 1.', working: `Truth table (ABC → F): ${tbl.split(', ').slice(0, 4).join(', ')}, …`, steps: [`Truth table (ABC → F): ${tbl}`, `${fmtM(ms)}`] },
        count: Q('the number of input combinations for which F = 1', ms.length, '', { absTol: 1e-9, method: 'Build the truth table and count the 1s.', working: `Truth table (ABC → F): ${tbl.split(', ').slice(0, 4).join(', ')}, …`, steps: [`Truth table (ABC → F): ${tbl}`, `${ms.length} ones: ${fmtM(ms)}`], distractors: [8 - ms.length, ms.length + 1, ms.length - 1 || 7] }),
        val: Q(`the value of F when ABC = ${(pt >> 2) & 1}${(pt >> 1) & 1}${pt & 1}`, val, '', { absTol: 1e-9, method: 'Substitute and evaluate (NOT, then AND, then OR).', working: `A = ${(pt >> 2) & 1}, B = ${(pt >> 1) & 1}, C = ${pt & 1}`, steps: [`With A = ${(pt >> 2) & 1}, B = ${(pt >> 1) & 1}, C = ${pt & 1}: F = ${val}`], distractors: [1 - val] }),
      },
      mcq: 'mins', short: 'count', long: ['count', 'val'],
      written: { prompt: 'Write F as a minimal sum-of-products expression (e.g. using a K-map) and explain how you grouped the minterms.', model: `Minterms ${fmtM(ms)}. Place them on a 3-variable K-map (Gray-code order), group adjacent 1s in the largest possible power-of-two rectangles (wrapping at the edges), and write one product term per group, keeping only the variables that are constant within the group. Any correct minimal SOP equivalent to F is acceptable (check it reproduces exactly these minterms).`, rubric: ['Correct minterm placement on a K-map (or algebraic simplification)', 'Groups are maximal powers of two, using wrap-around adjacency', 'Final SOP is equivalent to F and minimal'] },
    };
  },
};

// ---------------------------------------------------------------- Combinational: two's complement adder & overflow
const adder = {
  id: 'arch.combinational.adder-overflow', course: 'arch', topic: 'combinational', title: 'Binary addition, carry-out and overflow',
  scenario(rng) {
    const n = rng.pick([4, 8]), lo = -(2 ** (n - 1)), hi = 2 ** (n - 1) - 1;
    const a = rng.int(lo, hi), b = rng.int(lo, hi);
    const mask = 2 ** n - 1, ua = a & mask, ub = b & mask, sum = ua + ub, res = sum & mask, cout = sum > mask ? 1 : 0;
    const signed = res >= 2 ** (n - 1) ? res - 2 ** n : res, ovf = a + b > hi || a + b < lo;
    const tdel = rng.pick([1, 2]), nbits = rng.pick([8, 16, 32]);
    return {
      params: { n, a, b, tdel, nbits },
      intro: L`A ${n}-bit ripple-carry adder adds $A = ${a}$ and $B = ${b}$, both in ${n}-bit two's complement ($A = ${nib(bin(ua, n))}$, $B = ${nib(bin(ub, n))}$).`,
      concept: "Two's-complement addition uses the same unsigned adder; discard the carry-out. Signed overflow occurs when both operands have the same sign but the result's sign differs (equivalently carry into MSB ≠ carry out of MSB).",
      quantities: {
        res: T(`the ${n}-bit result pattern`, bin(res, n), [nib(bin(res, n))], { prompt: `give the ${n}-bit sum produced by the adder (binary)`, method: 'Add column by column with carries; keep only the low n bits.', working: `${nib(bin(ua, n))} + ${nib(bin(ub, n))}`, steps: [`${nib(bin(ua, n))} + ${nib(bin(ub, n))} = ${cout ? '1 ' : ''}${nib(bin(res, n))}`, `Keep ${n} bits: ${nib(bin(res, n))}`] }),
        signed: Q('the signed value represented by the result', signed, '', { absTol: 1e-9, method: "Interpret the n-bit result in two's complement.", working: `Result ${nib(bin(res, n))}`, steps: [`Result ${nib(bin(res, n))} = ${signed}${ovf ? ` (≠ ${a + b}: overflow)` : ` = ${a} + ${b} ✓`}`], distractors: [a + b === signed ? signed + 2 ** n : a + b, res === signed ? res + 1 : res, -signed || 3] }),
        ovf: { kind: 'choice', label: 'whether signed overflow occurred', question: 'Did signed overflow occur?', options: ['No overflow', 'Overflow occurred', 'Overflow occurs whenever there is a carry out', 'Cannot tell without the carry into the MSB'], correct: ovf ? 1 : 0, method: 'Compare the signs of A, B and the result (or check if the true sum is outside the representable range).', working: `Range: ${lo} to ${hi}; true sum ${a + b}`, steps: [`True sum ${a + b} is ${ovf ? 'outside' : 'inside'} [${lo}, ${hi}] ⇒ ${ovf ? 'overflow' : 'no overflow'} (carry-out = ${cout}, which is irrelevant for signed overflow).`] },
        delay: Q(L`the worst-case delay of a ${nbits}-bit ripple-carry adder if each full adder's carry-out takes $${tdel * 2}$ gate delays of $${tdel === 1 ? 50 : 30}\,\mathrm{ps}$`, nbits * tdel * 2 * (tdel === 1 ? 50 : 30) / 1000, 'ns', { method: 'The carry ripples through every stage.', working: `${nbits} stages × ${tdel * 2} gate delays`, steps: [L`$t = ${nbits}\times${tdel * 2}\times${tdel === 1 ? 50 : 30}\,\mathrm{ps} = ${fmt(nbits * tdel * 2 * (tdel === 1 ? 50 : 30), 4)}\,\mathrm{ps}$`], distractors: [(tdel * 2 * (tdel === 1 ? 50 : 30)) / 1000, (Math.log2(nbits) * tdel * 2 * (tdel === 1 ? 50 : 30)) / 1000, (nbits * (tdel === 1 ? 50 : 30)) / 1000] }),
      },
      mcq: 'ovf', short: 'signed', long: ['res', 'signed', 'delay'],
    };
  },
};

// ---------------------------------------------------------------- Pipelining
const pipelining = {
  id: 'arch.pipelining.timing', course: 'arch', topic: 'pipelining', title: 'Pipeline clock period, latency and speedup',
  scenario(rng) {
    const k = rng.pick([4, 5]), d = [...Array(k)].map(() => rng.pick([150, 200, 250, 300, 350, 400])), r = rng.pick([20, 30, 50]), N = rng.pick([100, 1000, 1e6]);
    const tot = d.reduce((a, b) => a + b, 0), Tc = Math.max(...d) + r, lat = k * Tc;
    const tPipe = (k + N - 1) * Tc, tSeq = N * tot, speed = tSeq / tPipe;
    return {
      params: { d, r, N },
      intro: L`A single-cycle datapath is split into a ${k}-stage pipeline with stage logic delays ${d.map((x) => `$${x}\\,\\mathrm{ps}$`).join(', ')}. Each pipeline register adds $${r}\,\mathrm{ps}$. Assume no hazards or stalls. (The unpipelined design has no registers in its path.)`,
      concept: 'Pipeline clock period = slowest stage + register overhead. Latency of one instruction = k × T_c. Time for N instructions = (k + N − 1)T_c; ideal throughput approaches one instruction per cycle.',
      quantities: {
        Tc: Q('the pipelined clock period', Tc, 'ps', { method: 'Slowest stage plus register overhead.', working: L`$\max = ${Math.max(...d)}$`, steps: [L`$T_c = ${Math.max(...d)} + ${r} = ${Tc}\,\mathrm{ps}$`], distractors: [Math.max(...d), tot / k + r, tot + r] }),
        lat: Q('the latency of a single instruction in the pipeline', lat, 'ps', { method: 'Every instruction spends one clock period in each stage.', working: `$k\\times T_c$`, steps: [L`$${k}\times${Tc} = ${lat}\,\mathrm{ps}$`, L`(The unpipelined latency is $${tot}\,\mathrm{ps}$ — pipelining increases latency.)`], distractors: [tot, tot + k * r, Tc] }),
        speed: Q(L`the speedup over the single-cycle design for $${fmt(N)}$ instructions`, speed, '×', { method: 'Compare N × (single-cycle period) with (k + N − 1) × T_c.', working: L`$t_{seq} = N\times${tot}\,\mathrm{ps}$`, steps: [L`$t_{seq} = ${fmt(N)}\times${tot}$ ps`, L`$t_{pipe} = (${k} + ${fmt(N)} - 1)\times${Tc}$ ps`, L`Speedup $= ${fmt(speed, 4)}$`], distractors: [k, tot / Math.max(...d), (N * tot) / (N * Tc) * 1.2] }),
        tput: Q('the steady-state throughput', 1000 / Tc, 'instructions/ns', { method: 'One instruction completes per clock period once the pipeline is full.', working: `1/T_c`, steps: [L`$1/${Tc}\,\mathrm{ps} = ${fmt(1000 / Tc, 4)}$ instructions/ns`], distractors: [1000 / tot, 1000 / lat, k / Tc] }),
      },
      mcq: 'Tc', short: 'speed', long: ['Tc', 'lat', 'speed', 'tput'],
      written: { prompt: 'Why is the speedup less than the number of stages, even with no hazards?', model: 'Because the stages are unbalanced (the clock must accommodate the slowest stage, so faster stages idle) and each pipeline register adds overhead to every cycle; also filling/draining the pipeline costs k − 1 cycles (negligible for large N).', rubric: ['Unbalanced stages: clock set by the slowest stage', 'Pipeline register overhead per stage', 'Fill/drain cycles (k − 1) for finite N'] },
    };
  },
};

// ---------------------------------------------------------------- Caches
const caches = {
  id: 'arch.caches.address-amat', course: 'arch', topic: 'caches', title: 'Cache address breakdown and AMAT',
  scenario(rng) {
    const C = rng.pick([4, 8, 16, 32, 64]) * 1024, B = rng.pick([16, 32, 64]), a = rng.pick([1, 2, 4]);
    const sets = C / (B * a), off = Math.log2(B), idx = Math.log2(sets), tag = 32 - idx - off;
    const addr = (rng.int(0, 0xffff) * 0x10000 + rng.int(0, 0xffff)) >>> 0;
    const setOf = Math.floor(addr / B) % sets;
    const hit = rng.pick([1, 2]), mr = rng.pick([0.02, 0.05, 0.08, 0.1]), pen = rng.pick([50, 100, 200]);
    const amat = hit + mr * pen;
    const kind = a === 1 ? 'direct-mapped' : `${a}-way set-associative`;
    return {
      params: { C, B, a, addr, hit, mr, pen },
      intro: L`A ${kind} cache holds $${C / 1024}\,\mathrm{KiB}$ of data in $${B}$-byte blocks, with 32-bit byte addresses.`,
      concept: 'Offset bits = log₂(block size); number of sets = cache size ÷ (block size × associativity); index bits = log₂(sets); tag = remaining bits. AMAT = hit time + miss rate × miss penalty.',
      quantities: {
        off: Q('the number of block-offset bits', off, 'bits', { absTol: 1e-9, method: 'log₂(block size in bytes).', working: L`$\log_2 ${B}$`, steps: [L`offset $= \log_2 ${B} = ${off}$`], distractors: [B, off + 2, Math.log2(C)] }),
        idx: Q('the number of index bits', idx, 'bits', { absTol: 1e-9, method: 'Sets = C/(B × a); index = log₂(sets).', working: L`sets $= ${C}/(${B}\times${a})$`, steps: [L`sets $= \dfrac{${C}}{${B}\times${a}} = ${sets}$`, L`index $= \log_2 ${sets} = ${idx}$`], distractors: [Math.log2(C / B), idx + Math.log2(a) + 1, idx + 2] }),
        tag: Q('the number of tag bits', tag, 'bits', { absTol: 1e-9, method: 'tag = 32 − index − offset.', working: L`$32 - ${idx} - ${off}$`, steps: [L`offset $${off}$, sets $${sets}$ ⇒ index $${idx}$`, L`tag $= 32 - ${idx} - ${off} = ${tag}$`], distractors: [32 - idx, 32 - off, tag + Math.log2(a) + 1] }),
        set: Q(`the set index for byte address 0x${hex(addr, 8)}`, setOf, '', { absTol: 1e-9, prompt: `find the set index that byte address 0x${hex(addr, 8)} maps to (in decimal)`, method: 'Drop the offset bits, then take the next index bits: ⌊addr / B⌋ mod sets.', working: L`$\lfloor \mathrm{addr}/${B}\rfloor \bmod ${sets}$`, steps: [`Address = ${addr}`, L`$\lfloor ${addr}/${B}\rfloor \bmod ${sets} = ${setOf}$`], distractors: [addr % sets, Math.floor(addr / sets) % sets, (setOf + 1) % sets] }),
        amat: Q(L`the AMAT given a hit time of $${hit}$ cycle${hit > 1 ? 's' : ''}, miss rate $${mr}$ and miss penalty $${pen}$ cycles`, amat, 'cycles', { method: 'AMAT = hit time + miss rate × miss penalty.', working: L`$${hit} + ${mr}\times${pen}$`, steps: [L`$AMAT = ${hit} + ${mr}\times${pen} = ${fmt(amat, 4)}$ cycles`], distractors: [mr * pen, hit + (1 - mr) * pen, (1 - mr) * hit + mr * pen] }),
      },
      mcq: 'idx', short: 'tag', long: ['off', 'idx', 'tag', 'set', 'amat'],
    };
  },
};

export const ARCH_GENERATORS = [numberSystems, boolean, adder, pipelining, caches];
