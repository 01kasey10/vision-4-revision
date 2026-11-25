// MATH1013/1014 Linear Algebra generators. Verified by tests/py/verify_linalg.py (sympy).
import { L, fmt, u, deg, rad } from './util.js';

const Q = (label, value, unit, rest) => ({ label, value, unit, kind: 'numeric', ...rest });

// ---- exact rational arithmetic for worked solutions
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
class Fr {
  constructor(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; this.n = n / g; this.d = d / g; }
  static of(x) { return x instanceof Fr ? x : new Fr(x, 1); }
  add(o) { o = Fr.of(o); return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Fr.of(o); return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Fr.of(o); return new Fr(this.n * o.n, this.d * o.d); }
  div(o) { o = Fr.of(o); return new Fr(this.n * o.d, this.d * o.n); }
  isZero() { return this.n === 0; }
  val() { return this.n / this.d; }
  tex() { return this.d === 1 ? `${this.n}` : `${this.n < 0 ? '-' : ''}\\tfrac{${Math.abs(this.n)}}{${this.d}}`; }
}
const bmat = (M, aug = -1) => {
  const cols = M[0].length;
  const spec = aug > 0 ? `{${'c'.repeat(aug)}|${'c'.repeat(cols - aug)}}` : '';
  const env = aug > 0 ? `\\left[\\begin{array}${spec}` : '\\begin{bmatrix}';
  const end = aug > 0 ? '\\end{array}\\right]' : '\\end{bmatrix}';
  return `${env}${M.map((r) => r.map((x) => (x instanceof Fr ? x.tex() : x)).join(' & ')).join(' \\\\ ')}${end}`;
};

/** Gauss–Jordan elimination with steps. Returns {steps, R} (R = RREF as Fr). */
export function gaussJordan(M0, aug) {
  const M = M0.map((r) => r.map((x) => Fr.of(x)));
  const rows = M.length, cols = M[0].length, steps = [];
  let r = 0;
  for (let c = 0; c < aug && r < rows; c++) {
    let p = r; while (p < rows && M[p][c].isZero()) p++;
    if (p === rows) continue;
    if (p !== r) { [M[p], M[r]] = [M[r], M[p]]; steps.push(`$R_${r + 1} \\leftrightarrow R_${p + 1}$`); }
    const piv = M[r][c];
    if (!(piv.n === 1 && piv.d === 1)) { M[r] = M[r].map((x) => x.div(piv)); steps.push(`$R_${r + 1} \\to R_${r + 1} / (${piv.tex()})$`); }
    for (let i = 0; i < rows; i++) {
      if (i === r || M[i][c].isZero()) continue;
      const f = M[i][c];
      M[i] = M[i].map((x, j) => x.sub(f.mul(M[r][j])));
      steps.push(`$R_${i + 1} \\to R_${i + 1} - (${f.tex()})R_${r + 1}$`);
    }
    r++;
  }
  return { steps, R: M };
}

function randInvertible3(rng, maxDet = 40) {
  for (;;) {
    const A = [0, 1, 2].map(() => [0, 1, 2].map(() => rng.int(-3, 4)));
    const d = det3(A);
    if (d !== 0 && Math.abs(d) <= maxDet) return A;
  }
}
const det3 = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));

// ---------------------------------------------------------------- Linear systems
const systems = {
  id: 'linalg.systems.gauss-3x3', course: 'linalg', topic: 'systems', title: 'Solving a 3×3 system by Gaussian elimination',
  scenario(rng) {
    const A = randInvertible3(rng), x = [rng.int(-4, 4), rng.int(-4, 4), rng.int(-4, 4)];
    const b = A.map((r) => r[0] * x[0] + r[1] * x[1] + r[2] * x[2]);
    const term = (c, v, first) => (c === 0 ? '' : `${c < 0 ? (first ? '-' : '- ') : first ? '' : '+ '}${Math.abs(c) === 1 ? '' : Math.abs(c)}${v} `);
    const eqs = A.map((r, i) => {
      const s = term(r[0], 'x', true) + term(r[1], 'y', !r[0]) + term(r[2], 'z', !r[0] && !r[1]);
      return `${s.trim() || '0'} &= ${b[i]}`;
    });
    const sys = `\\begin{aligned} ${eqs.join(' \\\\ ')} \\end{aligned}`;
    const aug = A.map((r, i) => [...r, b[i]]);
    const { steps } = gaussJordan(aug, 3);
    const elim = [`Augmented matrix: $${bmat(aug, 3)}$`, ...steps.slice(0, 12), `RREF: $${bmat([[1, 0, 0, x[0]], [0, 1, 0, x[1]], [0, 0, 1, x[2]]], 3)}$`];
    const d = det3(A);
    const mk = (i, nm) => Q(`$${nm}$`, x[i], '', {
      absTol: 1e-9, method: 'Form the augmented matrix and row-reduce to (reduced) row-echelon form, then back-substitute.',
      working: `Augmented matrix $${bmat(aug, 3)}$; first operations: ${steps.slice(0, 3).join(', ')}`,
      steps: [...elim, `So $(x, y, z) = (${x.join(', ')})$.`], distractors: [-x[i] || 1, x[i] + 1, x[(i + 1) % 3] === x[i] ? x[i] - 2 : x[(i + 1) % 3], x[i] - 1],
    });
    return {
      params: { A, b },
      intro: `Solve the linear system $$${sys}$$`,
      concept: 'Gaussian elimination: use elementary row operations (swap, scale, add a multiple of another row) on the augmented matrix [A | b] to reach row-echelon form; a pivot in every variable column means a unique solution.',
      quantities: { x: mk(0, 'x'), y: mk(1, 'y'), z: mk(2, 'z'),
        det: Q('$\\det A$ for the coefficient matrix', d, '', { absTol: 1e-9, method: 'Cofactor expansion along the first row.', working: 'det A = a₁₁(a₂₂a₃₃ − a₂₃a₃₂) − a₁₂(…) + a₁₃(…)', steps: [`$\\det${bmat(A)} = ${d}$`], distractors: [-d, d * 2, d + 1] }) },
      ask: { mcq: 'What is the value of $x$?', short: 'Find $y$.' },
      mcq: 'x', short: 'y', long: ['x', 'y', 'z'],
      written: { prompt: 'Explain how you know the system has exactly one solution, and how your row-echelon form shows this.', model: L`The coefficient matrix has a pivot in every one of its 3 columns (equivalently $\det A = ${d} \neq 0$), so there are no free variables and no inconsistent row of the form $[0\ 0\ 0 \mid c]$ with $c\neq0$: the solution exists and is unique.`, rubric: ['Pivot in every column / det A ≠ 0', 'No free variables', 'No inconsistent row ⇒ a solution exists'] },
    };
  },
};

// ---------------------------------------------------------------- Matrix algebra
const matrixAlgebra = {
  id: 'linalg.matrix.product-inverse', course: 'linalg', topic: 'matrix-algebra', title: 'Matrix products and 2×2 inverses',
  scenario(rng) {
    let A, dA;
    do { A = [[rng.int(-4, 5), rng.int(-4, 5)], [rng.int(-4, 5), rng.int(-4, 5)]]; dA = A[0][0] * A[1][1] - A[0][1] * A[1][0]; } while (dA === 0 || Math.abs(dA) > 12);
    const B = [[rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4)], [rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4)]];
    const AB = mul(A, B), i = rng.int(0, 1), j = rng.int(0, 2);
    const inv = [[new Fr(A[1][1], dA), new Fr(-A[0][1], dA)], [new Fr(-A[1][0], dA), new Fr(A[0][0], dA)]];
    const p = rng.int(0, 1), q = rng.int(0, 1);
    const A2 = mul(A, A), tr2 = A2[0][0] + A2[1][1];
    return {
      params: { A, B, i, j, p, q },
      intro: `Let $A = ${bmat(A)}$ and $B = ${bmat(B)}$.`,
      concept: '(AB)ᵢⱼ is the dot product of row i of A with column j of B; AB is defined when the inner dimensions match. For a 2×2 matrix, A⁻¹ = (1/det A)[d −b; −c a].',
      quantities: {
        ab: Q(`the entry $(AB)_{${i + 1}${j + 1}}$`, AB[i][j], '', { absTol: 1e-9, method: `Dot row ${i + 1} of A with column ${j + 1} of B.`, working: `$(${A[i].join(', ')})\\cdot(${B[0][j]}, ${B[1][j]})$`, steps: [`$(AB)_{${i + 1}${j + 1}} = (${A[i][0]})(${B[0][j]}) + (${A[i][1]})(${B[1][j]}) = ${AB[i][j]}$`, `$AB = ${bmat(AB)}$`], distractors: [A[i][0] * B[0][j] - A[i][1] * B[1][j], A[0][i] * B[0][j] + A[1][i] * B[1][j], AB[i][j] + 2, -AB[i][j] || 3] }),
        det: Q('$\\det A$', dA, '', { absTol: 1e-9, method: '$\\det\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix} = ad - bc$.', working: `$(${A[0][0]})(${A[1][1]}) - (${A[0][1]})(${A[1][0]})$`, steps: [`$\\det A = (${A[0][0]})(${A[1][1]}) - (${A[0][1]})(${A[1][0]}) = ${dA}$`], distractors: [A[0][0] * A[1][1] + A[0][1] * A[1][0], -dA, A[0][0] + A[1][1]] }),
        inv: Q(`the entry $(A^{-1})_{${p + 1}${q + 1}}$`, inv[p][q].val(), '', { absTol: 1e-9, method: 'Swap the diagonal entries, negate the off-diagonal ones, divide by det A.', working: `$A^{-1} = \\dfrac{1}{${dA}}${bmat([[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]])}$`, steps: [`$\\det A = ${dA}$`, `$A^{-1} = \\dfrac{1}{${dA}}${bmat([[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]])} = ${bmat(inv)}$`, `$(A^{-1})_{${p + 1}${q + 1}} = ${inv[p][q].tex()} \\approx ${fmt(inv[p][q].val(), 4)}$`], distractors: [A[p][q] / dA, -inv[p][q].val() || 0.5, inv[q][p].val() === inv[p][q].val() ? inv[p][q].val() * dA : inv[q][p].val(), A[1 - p][1 - q]] }),
        tr2: Q('the trace of $A^2$', tr2, '', { absTol: 1e-9, method: 'Compute A² = AA and add its diagonal entries.', working: `$A^2 = ${bmat(A2)}$`, steps: [`$A^2 = ${bmat(A2)}$`, `$\\mathrm{tr}(A^2) = ${A2[0][0]} + ${A2[1][1]} = ${tr2}$`], distractors: [(A[0][0] + A[1][1]) ** 2, A[0][0] ** 2 + A[1][1] ** 2, tr2 + 2 * dA] }),
      },
      mcq: 'ab', short: 'inv', long: ['ab', 'det', 'inv', 'tr2'],
      written: { prompt: 'Is BA defined? Is AB = BA possible here? Explain using dimensions.', model: 'A is 2×2 and B is 2×3. AB is 2×3 (inner dimensions 2 = 2). BA would need B\'s column count (3) to equal A\'s row count (2), so BA is not defined — the question of AB = BA does not even arise. Matrix multiplication is not commutative in general.', rubric: ['AB is 2×3 because inner dimensions match', 'BA is not defined: 3 ≠ 2', 'Notes multiplication is not commutative in general'] },
    };
  },
};

// ---------------------------------------------------------------- Determinants
const determinants = {
  id: 'linalg.determinants.properties', course: 'linalg', topic: 'determinants', title: 'Determinants and their properties',
  scenario(rng) {
    const A = randInvertible3(rng, 30), d = det3(A), k = rng.pick([2, 3, -2]);
    const m = (i, j) => { const r = [0, 1, 2].filter((x) => x !== i), c = [0, 1, 2].filter((x) => x !== j); return A[r[0]][c[0]] * A[r[1]][c[1]] - A[r[0]][c[1]] * A[r[1]][c[0]]; };
    const cof = L`\det A = ${A[0][0]}(${m(0, 0)}) - (${A[0][1]})(${m(0, 1)}) + (${A[0][2]})(${m(0, 2)}) = ${d}`;
    return {
      params: { A, k },
      intro: `Let $A = ${bmat(A)}$.`,
      concept: 'det of a 3×3 by cofactor expansion. Properties: det(kA) = kⁿ det A for n×n; det(Aᵀ) = det A; det(A⁻¹) = 1/det A; swapping two rows changes the sign; adding a multiple of one row to another leaves det unchanged.',
      quantities: {
        d: Q('$\\det A$', d, '', { absTol: 1e-9, method: 'Cofactor expansion along row 1 (or row-reduce to triangular form, tracking swaps).', working: `Minors of row 1: $M_{11} = ${m(0, 0)}$, $M_{12} = ${m(0, 1)}$, $M_{13} = ${m(0, 2)}$`, steps: [`$${cof}$`], distractors: [-d, A[0][0] * m(0, 0) + A[0][1] * m(0, 1) + A[0][2] * m(0, 2), d + 2] }),
        dk: Q(`$\\det(${k}A)$`, k ** 3 * d, '', { absTol: 1e-9, method: 'Each of the 3 rows is multiplied by k.', working: `$\\det(kA) = k^3\\det A$`, steps: [`$${cof}$`, `$\\det(${k}A) = (${k})^3(${d}) = ${k ** 3 * d}$`], distractors: [k * d, k * k * d, -(k ** 3) * d] }),
        dinv: Q('$\\det(A^{-1})$', 1 / d, '', { absTol: 1e-9, method: '$\\det(A^{-1}) = 1/\\det A$.', working: `$${cof}$`, steps: [`$${cof}$`, `$\\det(A^{-1}) = 1/${d} \\approx ${fmt(1 / d, 4)}$`], distractors: [-d, -1 / d, d] }),
        dswap: Q('the determinant of the matrix obtained by swapping rows 1 and 3 of A and then adding twice row 1 to row 2', -d, '', { absTol: 1e-9, prompt: 'find the determinant after swapping rows 1 and 3 of A and then adding 2 × (new row 1) to row 2', method: 'A row swap negates det; a row-addition leaves it unchanged.', working: 'Swap: −det A; row addition: no change.', steps: [`$${cof}$`, `Swap ⇒ $-${d < 0 ? `(${d})` : d}$; adding a multiple of a row ⇒ unchanged: $${-d}$`], distractors: [d, 2 * d, -2 * d] }),
      },
      mcq: 'dk', short: 'd', long: ['d', 'dk', 'dinv', 'dswap'],
    };
  },
};

// ---------------------------------------------------------------- Span / basis / dimension
const rank = {
  id: 'linalg.span-basis.rank-nullity', course: 'linalg', topic: 'span-basis', title: 'Rank, nullity and bases',
  scenario(rng) {
    const r = rng.pick([2, 3]);
    let M;
    do {
      const base = [0, 1, 2].slice(0, r).map(() => [0, 1, 2, 3].map(() => rng.int(-3, 3)));
      M = base.slice();
      while (M.length < 3) { const a = rng.nz(-2, 2), b = rng.int(-2, 2); M.push(base[0].map((x, j) => a * x + b * base[1][j])); }
      M = rng.shuffle(M);
    } while (rankOf(M) !== r || M.some((row) => row.every((x) => x === 0)));
    const { steps, R } = gaussJordan(M, 4);
    return {
      params: { M, r },
      intro: `Let $A = ${bmat(M)}$, viewed as a linear map $\\mathbb{R}^4 \\to \\mathbb{R}^3$.`,
      concept: 'rank A = number of pivots in its row-echelon form = dim(column space) = dim(row space). Rank–nullity: rank A + nullity A = number of columns.',
      quantities: {
        rank: Q('the rank of A', r, '', { absTol: 1e-9, method: 'Row-reduce and count the pivots.', working: steps.slice(0, 3).join(', '), steps: [...steps.slice(0, 10), `RREF: $${bmat(R)}$`, `${r} pivots ⇒ rank ${r}.`], distractors: [3 === r ? 2 : 3, 4, 1] }),
        nullity: Q('the nullity of A (dimension of its null space)', 4 - r, '', { absTol: 1e-9, method: 'Rank–nullity theorem with 4 columns.', working: 'nullity = 4 − rank', steps: [`rank $= ${r}$ (count pivots after row reduction)`, `nullity $= 4 - ${r} = ${4 - r}$`], distractors: [3 - r, r, 4] }),
        colspace: Q('the dimension of the column space of A', r, '', { absTol: 1e-9, method: 'dim Col A = rank A.', working: 'Count pivot columns.', steps: [`dim Col A = rank A = ${r}`], distractors: [4, 3 - r + 1, 4 - r] }),
        onto: { kind: 'choice', label: 'which statement is true', options: r === 3 ? ['A maps ℝ⁴ onto ℝ³ but is not one-to-one', 'A is one-to-one but not onto', 'A is both one-to-one and onto', 'A is neither one-to-one nor onto'] : ['A maps ℝ⁴ onto ℝ³ but is not one-to-one', 'A is one-to-one but not onto', 'A is both one-to-one and onto', 'A is neither one-to-one nor onto'], correct: r === 3 ? 0 : 3, question: 'Which statement about A is true?',
          method: 'Onto ℝ³ ⇔ rank 3 (pivot in every row); one-to-one ⇔ nullity 0 (pivot in every column).', working: `rank $= ${r}$, nullity $= ${4 - r}$.`,
          steps: [`rank $= ${r}$ ${r === 3 ? '= 3 ⇒ onto' : '< 3 ⇒ not onto'}; nullity $= ${4 - r} > 0$ ⇒ not one-to-one.`] },
      },
      mcq: 'onto', short: 'nullity', long: ['rank', 'nullity', 'colspace'],
      written: { prompt: 'Describe how to obtain a basis for the column space of A from your row reduction.', model: 'Identify the pivot columns in the row-echelon form; the corresponding columns of the ORIGINAL matrix A form a basis for Col A (row operations preserve linear dependence relations among columns, but change the column space itself).', rubric: ['Use the pivot column positions from the echelon form', 'Take those columns from the original A (not the reduced matrix)', 'Justifies: row operations preserve column dependence relations'] },
    };
  },
};
function rankOf(M) { const { R } = gaussJordan(M, M[0].length); return R.filter((row) => row.some((x) => !x.isZero())).length; }

// ---------------------------------------------------------------- Linear transformations
const transformations = {
  id: 'linalg.transformations.rotate-scale', course: 'linalg', topic: 'transformations', title: 'Matrices of linear transformations in ℝ²',
  scenario(rng) {
    const th = rng.pick([30, 45, 60, 90, 120, 135, 150]), sx = rng.pick([2, 3, 0.5]), sy = rng.pick([1, 2, -1]);
    const c = Math.cos(rad(th)), s = Math.sin(rad(th));
    const M = [[sx * c, -sx * s], [sy * s, sy * c]], v = [rng.nz(-3, 3), rng.nz(-3, 3)];
    const Tv = [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
    const dM = sx * sy;
    const R = `\\begin{bmatrix}\\cos${th}^\\circ & -\\sin${th}^\\circ \\\\ \\sin${th}^\\circ & \\cos${th}^\\circ\\end{bmatrix}`;
    const S = `\\begin{bmatrix}${sx} & 0 \\\\ 0 & ${sy}\\end{bmatrix}`;
    const sM = `[T] = SR = ${S}${R} = ${bmat(M.map((r) => r.map((x) => fmt(x, 4))))}`;
    return {
      params: { th, sx, sy, v },
      intro: L`The linear map $T:\mathbb{R}^2\to\mathbb{R}^2$ first rotates vectors anticlockwise by $${th}^\circ$ about the origin, then scales the $x$-coordinate by $${sx}$ and the $y$-coordinate by $${sy}$. Let $\mathbf{v} = (${v[0]}, ${v[1]})$.`,
      concept: 'The standard matrix of T has columns T(e₁), T(e₂). A composition "first R then S" has matrix SR (rightmost acts first). |det| gives the area scale factor; a negative det means orientation is reversed.',
      quantities: {
        Tx: Q('the first component of $T(\\mathbf v)$', Tx(Tv), '', { absTol: 1e-6, method: 'Build the matrix as S·R (rotation acts first), then multiply by v.', working: `$${sM}$`, steps: [`$${sM}$`, `$T(\\mathbf v) = (${fmt(Tv[0], 4)}, ${fmt(Tv[1], 4)})$`], distractors: [rotFirst(v, th, sx, sy, true), Tv[1], -Tv[0]] }),
        Ty: Q('the second component of $T(\\mathbf v)$', Tv[1], '', { absTol: 1e-6, method: 'Multiply [T] = SR by v.', working: `$${sM}$`, steps: [`$${sM}$`, `$T(\\mathbf v) = (${fmt(Tv[0], 4)}, ${fmt(Tv[1], 4)})$`], distractors: [rotFirst(v, th, sx, sy, false), Tv[0], -Tv[1]] }),
        m12: Q('the entry in row 1, column 2 of the standard matrix $[T]$', M[0][1], '', { absTol: 1e-6, method: 'Column 2 of [T] is T(e₂).', working: `$${sM}$`, steps: [`$${sM}$`], distractors: [M[1][0], -M[0][1], -s] }),
        det: Q('$\\det[T]$ (the signed area scale factor)', dM, '', { absTol: 1e-9, method: 'det(SR) = det S · det R, and det R = 1 for a rotation.', working: `$\\det S = ${sx}\\times${sy}$`, steps: [`$\\det[T] = \\det S\\,\\det R = (${sx})(${sy})(1) = ${dM}$`], distractors: [Math.abs(dM) === dM ? -dM : Math.abs(dM), sx + sy, dM * c] }),
      },
      mcq: 'det', short: 'Tx', long: ['m12', 'Tx', 'Ty', 'det'],
    };
  },
};
function Tx(Tv) { return Tv[0]; }
/** Common mistake: applying scaling before rotation (RS instead of SR). */
function rotFirst(v, th, sx, sy, first) {
  const c = Math.cos(rad(th)), s = Math.sin(rad(th)), w = [sx * v[0], sy * v[1]];
  return first ? c * w[0] - s * w[1] : s * w[0] + c * w[1];
}

// ---------------------------------------------------------------- Eigenvalues
const eigen = {
  id: 'linalg.eigen.2x2', course: 'linalg', topic: 'eigen', title: 'Eigenvalues and eigenvectors of a 2×2 matrix',
  scenario(rng) {
    let l1, l2, P, A;
    do {
      l1 = rng.int(-3, 6); l2 = rng.int(-4, 5);
      const a = rng.int(-2, 2), b = rng.int(-2, 2);
      P = [[1, a], [b, a * b + 1]]; // det P = 1
      const Pi = [[a * b + 1, -a], [-b, 1]];
      A = mul(mul(P, [[l1, 0], [0, l2]]), Pi);
    } while (l1 === l2 || A.flat().some((x) => Math.abs(x) > 12) || (A[0][1] === 0 && A[1][0] === 0));
    const big = Math.max(l1, l2), small = Math.min(l1, l2), tr = A[0][0] + A[1][1], dt = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    // eigenvector for the larger eigenvalue as y/x slope (from P's columns)
    const vec = big === l1 ? [P[0][0], P[1][0]] : [P[0][1], P[1][1]];
    const char = L`\det(A - \lambda I) = \lambda^2 - ${tr}\lambda + ${dt < 0 ? `(${dt})` : dt} = (\lambda - ${l1 < 0 ? `(${l1})` : l1})(\lambda - ${l2 < 0 ? `(${l2})` : l2}) = 0`;
    const hasSlope = vec[0] !== 0;
    return {
      params: { A },
      intro: `Let $A = ${bmat(A)}$.`,
      concept: 'Eigenvalues solve det(A − λI) = 0; for 2×2 this is λ² − (tr A)λ + det A = 0. Eigenvectors span the null space of A − λI. Checks: sum of eigenvalues = trace, product = determinant.',
      quantities: {
        big: Q('the larger eigenvalue of A', big, '', { absTol: 1e-9, method: 'Solve the characteristic equation λ² − (tr A)λ + det A = 0.', working: `tr A $= ${tr}$, det A $= ${dt}$`, steps: [`$${char}$`, `Eigenvalues $${l1}$ and $${l2}$; check: sum $= ${tr}$ = trace, product $= ${dt}$ = det.`], distractors: [small, tr, dt, -big] }),
        small: Q('the smaller eigenvalue of A', small, '', { absTol: 1e-9, method: 'Characteristic equation, or use trace − (other eigenvalue).', working: `tr A $= ${tr}$, det A $= ${dt}$`, steps: [`$${char}$`], distractors: [big, -small, tr - small] }),
        slope: Q(hasSlope ? 'the ratio $y/x$ for an eigenvector $(x, y)$ belonging to the larger eigenvalue' : 'the $x$-component of a unit-$y$ eigenvector $(x, 1)$ for the larger eigenvalue', hasSlope ? vec[1] / vec[0] : vec[0] / vec[1], '', {
          absTol: 1e-9, method: 'Solve (A − λI)v = 0 for the larger λ: one equation determines the direction.', working: `$A - ${big}I = ${bmat([[A[0][0] - big, A[0][1]], [A[1][0], A[1][1] - big]])}$`,
          steps: [`$A - ${big}I = ${bmat([[A[0][0] - big, A[0][1]], [A[1][0], A[1][1] - big]])}$`, `An eigenvector is $(${vec[0]}, ${vec[1]})$ (check: $A\\mathbf v = ${big}\\mathbf v$).`, hasSlope ? `$y/x = ${new Fr(vec[1], vec[0]).tex()}$` : `$x/y = ${new Fr(vec[0], vec[1]).tex()}$`],
          distractors: hasSlope ? [vec[0] / (vec[1] || 2), -vec[1] / vec[0] || 1, (vec[1] / vec[0]) + 1] : [1, -1, 2],
        }),
        tr: Q('the sum of the eigenvalues', l1 + l2, '', { absTol: 1e-9, method: 'Sum of eigenvalues = trace.', working: 'tr A = a₁₁ + a₂₂', steps: [`$\\lambda_1 + \\lambda_2 = \\mathrm{tr}A = ${tr}$`], distractors: [dt, -tr, tr + 1] }),
      },
      mcq: 'big', short: 'small', long: ['big', 'small', 'slope'],
      written: { prompt: 'Is A diagonalisable? Justify, and write down matrices P and D with A = PDP⁻¹.', model: `Yes: A is 2×2 with two distinct eigenvalues (${l1} and ${l2}), so it has two linearly independent eigenvectors. Take P = [v₁ v₂] with eigenvectors (${P[0][0]}, ${P[1][0]}) and (${P[0][1]}, ${P[1][1]}) as columns and D = diag(${l1}, ${l2}) (columns of P in the same order as the eigenvalues in D).`, rubric: ['Distinct eigenvalues ⇒ diagonalisable (2 independent eigenvectors)', 'P has eigenvectors as columns', 'D has the matching eigenvalues in the same order'] },
    };
  },
};

export const LINALG_GENERATORS = [systems, matrixAlgebra, determinants, rank, transformations, eigen];
