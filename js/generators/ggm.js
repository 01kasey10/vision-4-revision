// MATH2301 Games, Graphs & Machines generators. Verified by tests/py/verify_ggm.py
// (networkx graph algorithms, brute-force game-tree search, independent DFA simulation).

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });

// ---------------------------------------------------------------- Graph theory
const graphDegrees = {
  id: 'ggm.graph-theory.degrees-euler', course: 'ggm', topic: 'graph-theory', title: 'Degrees, Euler trails and spanning trees',
  scenario(rng) {
    const n = rng.int(5, 7);
    let E;
    for (;;) {
      // random spanning tree (guarantees connectivity) plus extra edges
      const set = new Set();
      for (let v = 1; v < n; v++) { const w = rng.int(0, v - 1); set.add(`${w}-${v}`); }
      const extra = rng.int(1, 4);
      for (let i = 0; i < extra; i++) { const a = rng.int(0, n - 1), b = rng.int(0, n - 1); if (a !== b) set.add(`${Math.min(a, b)}-${Math.max(a, b)}`); }
      E = [...set].map((s) => s.split('-').map(Number));
      if (E.length >= n) break;
    }
    const deg = Array(n).fill(0); for (const [a, b] of E) { deg[a]++; deg[b]++; }
    const odd = deg.filter((d) => d % 2).length;
    const names = 'ABCDEFG';
    const edgeTxt = E.map(([a, b]) => `${names[a]}${names[b]}`).join(', ');
    const cls = odd === 0 ? 0 : odd === 2 ? 1 : 2;
    const opts = ['An Euler circuit (closed trail using every edge once)', 'An Euler trail but no Euler circuit', 'Neither an Euler circuit nor an Euler trail', 'Cannot be determined from the degrees'];
    const degTxt = deg.map((d, i) => `${names[i]}:${d}`).join(', ');
    return {
      params: { n, E },
      intro: `A simple connected graph has vertices ${names.slice(0, n).split('').join(', ')} and edges ${edgeTxt}.`,
      concept: 'Handshake lemma: Σ deg(v) = 2|E|, so the number of odd-degree vertices is even. A connected graph has an Euler circuit iff every degree is even, and an Euler trail (not closed) iff exactly two vertices have odd degree. A spanning tree of a connected graph on n vertices has n − 1 edges.',
      quantities: {
        euler: { kind: 'choice', label: 'which statement is true', question: 'Which statement about the graph is true?', options: opts, correct: cls, method: 'Compute every degree and count the odd ones (the graph is connected).', working: `Degrees: ${degTxt}`, steps: [`Degrees: ${degTxt}`, `${odd} vertices of odd degree ⇒ ${opts[cls].toLowerCase()}.`] },
        sum: Q('the sum of the vertex degrees', 2 * E.length, '', { absTol: 1e-9, method: 'Handshake lemma: twice the number of edges.', working: `|E| = ${E.length}`, steps: [`$\\sum\\deg = 2|E| = 2(${E.length}) = ${2 * E.length}$`, `Check: ${degTxt}`], distractors: [E.length, 2 * E.length + 2, n * 2] }),
        odd: Q('the number of vertices of odd degree', odd, '', { absTol: 1e-9, method: 'List all degrees.', working: `Degrees: ${degTxt}`, steps: [`Degrees: ${degTxt}`, `Odd-degree vertices: ${odd}`], distractors: [n - odd, odd + 1, odd + 2] }),
        cut: Q('the number of edges that must be deleted to leave a spanning tree', E.length - (n - 1), '', { absTol: 1e-9, method: 'A spanning tree on n vertices has n − 1 edges.', working: `|E| − (n − 1)`, steps: [`$${E.length} - (${n} - 1) = ${E.length - n + 1}$`], distractors: [E.length - n, n - 1, E.length - n + 2] }),
      },
      mcq: 'euler', short: 'odd', long: ['sum', 'odd', 'cut'],
      written: { prompt: 'Explain why every graph has an even number of odd-degree vertices.', model: 'Each edge contributes 2 to the degree sum, so Σdeg(v) = 2|E| is even. The even-degree vertices contribute an even amount, so the odd-degree vertices must also sum to an even number, which requires an even number of them.', rubric: ['Each edge adds 2 to the degree sum (handshake lemma)', 'Even total minus even-degree contributions is even', 'A sum of odd numbers is even only if there is an even count of them'] },
    };
  },
};

// ---------------------------------------------------------------- Combinatorial games: Nim
const nim = {
  id: 'ggm.games.nim', course: 'ggm', topic: 'games', title: 'Nim positions and winning moves',
  scenario(rng) {
    const h = [rng.int(1, 7), rng.int(1, 7), rng.int(1, 7)];
    const x = h[0] ^ h[1] ^ h[2];
    const wins = h.filter((v) => (v ^ x) < v).length; // heaps from which a winning move exists (one per such heap)
    const bin = (v) => v.toString(2).padStart(3, '0');
    return {
      params: { h },
      intro: `In normal-play Nim (the player taking the last counter wins) there are three heaps of sizes ${h.join(', ')}. On a turn a player removes any positive number of counters from one heap.`,
      concept: 'Bouton\'s theorem: a Nim position is a loss for the player to move (P-position) iff the nim-sum (bitwise XOR of heap sizes) is 0. From a position with nim-sum x ≠ 0, a winning move reduces a heap h to h ⊕ x, possible exactly when h ⊕ x < h.',
      quantities: {
        x: Q('the nim-sum of the position', x, '', { absTol: 1e-9, method: 'XOR the heap sizes in binary (add columns without carry, mod 2).', working: h.map(bin).join(' ⊕ '), steps: [`${h.map(bin).join(' ⊕ ')} = ${bin(x)}`, `Nim-sum = ${x}`], distractors: [h[0] + h[1] + h[2], (h[0] + h[1] + h[2]) % 2, h[0] & h[1] & h[2]] }),
        first: { kind: 'choice', label: 'who wins with perfect play', question: 'Who wins with perfect play?', options: ['The player to move', 'The other player', 'Neither — it is a draw', 'It depends on who moved last'], correct: x === 0 ? 1 : 0, method: 'Compute the nim-sum.', working: `nim-sum = ${x}`, steps: [`Nim-sum ${x} ${x === 0 ? '= 0 ⇒ P-position: the player to move loses.' : '≠ 0 ⇒ N-position: the player to move wins.'}`] },
        wins: Q('the number of winning moves available to the player to move', wins, '', { absTol: 1e-9, method: 'For each heap h, check whether h ⊕ x < h; each such heap gives exactly one winning move.', working: `x = ${x}`, steps: [x === 0 ? 'Nim-sum is 0, so there are no winning moves.' : h.map((v) => `heap ${v}: ${v} ⊕ ${x} = ${v ^ x} ${(v ^ x) < v ? `< ${v} ✓ (reduce to ${v ^ x})` : `≥ ${v} ✗`}`).join('<br>'), `Winning moves: ${wins}`], distractors: [3 - wins, wins + 1, x] }),
      },
      mcq: 'first', short: 'x', long: ['x', 'wins'],
      written: { prompt: 'Explain why every move from a position with nim-sum 0 leads to a position with non-zero nim-sum.', model: 'A move changes exactly one heap from h to h′ ≠ h. The new nim-sum is 0 ⊕ h ⊕ h′ = h ⊕ h′, which is non-zero because h ≠ h′. So from a P-position every move goes to an N-position, and the opponent can always restore nim-sum 0.', rubric: ['A move changes exactly one heap', 'New nim-sum = h ⊕ h′', 'h ≠ h′ ⇒ h ⊕ h′ ≠ 0'] },
    };
  },
};

// ---------------------------------------------------------------- Finite automata
const dfa = {
  id: 'ggm.automata.dfa-run', course: 'ggm', topic: 'automata', title: 'Running a DFA',
  scenario(rng) {
    let delta, acc, count;
    const n = 3, len = rng.pick([3, 4]);
    for (;;) {
      delta = [...Array(n)].map(() => [rng.int(0, n - 1), rng.int(0, n - 1)]);
      acc = [...Array(n)].map(() => rng.chance(0.4));
      if (!acc.some(Boolean) || acc.every(Boolean)) continue;
      count = 0;
      for (let w = 0; w < 2 ** len; w++) { let s = 0; for (let i = len - 1; i >= 0; i--) s = delta[s][(w >> i) & 1]; if (acc[s]) count++; }
      if (count > 0 && count < 2 ** len) break;
    }
    const word = [...Array(rng.int(5, 7))].map(() => rng.int(0, 1)).join('');
    const trace = [0]; for (const ch of word) trace.push(delta[trace[trace.length - 1]][+ch]);
    const final = trace[trace.length - 1];
    const name = (s) => `q${s}`;
    const table = `<table class="small" style="width:auto"><thead><tr><th>state</th><th>on 0</th><th>on 1</th><th>accepting?</th></tr></thead><tbody>${delta.map((r, s) => `<tr><td>${s === 0 ? '→ ' : ''}${name(s)}</td><td>${name(r[0])}</td><td>${name(r[1])}</td><td>${acc[s] ? 'yes' : 'no'}</td></tr>`).join('')}</tbody></table>`;
    return {
      params: { delta, acc, word, len },
      intro: `A DFA over the alphabet {0, 1} has start state q0 and the transition table below.${table}`,
      concept: 'A DFA reads the input one symbol at a time, following exactly one transition per symbol from the start state; the string is accepted iff the state reached after the last symbol is accepting.',
      quantities: {
        final: Q(`the index k of the state q<sub>k</sub> reached after reading ${word}`, final, '', { absTol: 1e-9, prompt: `find the index k of the state q<sub>k</sub> the DFA is in after reading ${word}`, method: 'Trace the transitions symbol by symbol from q0.', working: `Start q0, read ${word[0]} → ${name(trace[1])}, …`, steps: [`Trace: ${trace.map(name).join(' → ')}`], distractors: [(final + 1) % 3, (final + 2) % 3, trace[trace.length - 2]] }),
        accept: { kind: 'choice', label: `whether ${word} is accepted`, question: `Is the string ${word} accepted?`, options: ['Accepted', 'Rejected'].concat(['Accepted only if read right-to-left', 'Undefined: the DFA gets stuck']), correct: acc[final] ? 0 : 1, method: 'Trace the input and check the final state.', working: `Trace: ${trace.slice(0, 3).map(name).join(' → ')} …`, steps: [`Trace: ${trace.map(name).join(' → ')}`, `${name(final)} is ${acc[final] ? '' : 'not '}accepting ⇒ ${acc[final] ? 'accepted' : 'rejected'}.`] },
        count: Q(`the number of binary strings of length ${len} accepted by the DFA`, count, '', { absTol: 1e-9, method: `Count, for each state, how many length-k strings lead from it to acceptance (dynamic programming over k = 0…${len}), or enumerate all ${2 ** len} strings.`, working: 'N_k(q) = N_{k−1}(δ(q,0)) + N_{k−1}(δ(q,1)), N_0(q) = [q accepting]', steps: [`Using $N_k(q) = N_{k-1}(\\delta(q,0)) + N_{k-1}(\\delta(q,1))$ with $N_0(q) = 1$ if q is accepting: $N_{${len}}(q_0) = ${count}$`], distractors: [2 ** len - count, count + 1, 2 ** (len - 1)] }),
      },
      mcq: 'accept', short: 'final', long: ['final', 'count'],
    };
  },
};

export const GGM_GENERATORS = [graphDegrees, nim, dfa];
