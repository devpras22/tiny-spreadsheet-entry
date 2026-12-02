// Tiny spreadsheet evaluator (v1, readable). Formulas compile to closures that return a value or throw an error code.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const fail = (e) => { throw e; };
const isErr = (v) => Array.isArray(v);
const chk = (v) => (isErr(v) ? fail(v[0]) : v);
const fin = (x) => (Number.isFinite(x) ? x : fail('#NUM!'));
const trunc = (v) => Math.trunc(num(v));

function num(v) {
  if (typeof v === 'string') {
    const m = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/.exec(v);
    if (!m) fail('#VALUE!');
    return m[2] ? m[1] / 100 : +m[1];
  }
  return +v; // number, boolean, blank (null)
}
const txt = (v) =>
  typeof v === 'string' ? v : v === null ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(+v.toPrecision(15));
function bool(v) {
  if (typeof v !== 'string') return !!v;
  const u = v.toUpperCase();
  return u === 'TRUE' ? true : u === 'FALSE' ? false : fail('#VALUE!');
}
const rank = (v) => ['number', 'string', 'boolean'].indexOf(typeof v);
function order(a, b) {
  if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
  if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
  const d = rank(a) - rank(b);
  if (d) return Math.sign(d);
  if (typeof a === 'string') (a = a.toLowerCase()), (b = b.toLowerCase());
  return a < b ? -1 : a > b ? 1 : 0;
}
// 0-based position the lookup finds (type 0, 1 or -1), -1 when none
function lookup(v, list, t) {
  let found = -1;
  for (let k = 0; k < list.length; k++) {
    const x = list[k];
    if (x === null || isErr(x) || rank(x) !== rank(v)) continue;
    const o = order(x, v);
    if (t === 0) { if (o === 0) return k; }
    else if (t === 1 ? o <= 0 : o >= 0) found = k;
    else break;
  }
  return found;
}
const EPOCH = 25569; // serial of 1970-01-01
const date = (n) => {
  n = Math.floor(num(n));
  if (n < 61 || n > 2958465) fail('#NUM!');
  return new Date((n - EPOCH) * 864e5);
};

for (const id of readdirSync(I).sort()) {
  const lines = readFileSync(`${I}/${id}/workbook.txt`, 'utf8').split('\n').filter(Boolean);
  const F = {}; // formula closures by ref
  const V = {}; // values by ref
  const BUSY = {};
  const raw = (k) => {
    let v = V[k];
    if (v === BUSY) fail('#CIRC!');
    if (v !== undefined) return v;
    if (!F[k]) return null;
    V[k] = BUSY;
    try { v = F[k]() ?? 0; } catch (e) { v = [e]; }
    return (V[k] = v);
  };
  const cells = ([c1, r1, c2, r2]) => {
    const out = [];
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push(raw(String.fromCharCode(c) + r));
    return out;
  };
  // the cycle graph (static): every formula cell its formula names, through refs and ranges
  const deps = {};
  const numbers = (A) => {
    const xs = [];
    for (const a of A) {
      if (a.r) { for (const v of cells(a.r)) if (typeof chk(v) === 'number') xs.push(v); }
      else xs.push(num(a()));
    }
    return xs;
  };
  const side = (A, left) => {
    if (A.length < 1 || A.length > 2) fail('#VALUE!');
    const t = txt(A[0]());
    const n = A[1] ? trunc(A[1]()) : 1;
    if (n < 0) fail('#VALUE!');
    return left ? t.slice(0, n) : n ? t.slice(-n) : '';
  };
  const argc = (A, lo, hi) => (A.length < lo || A.length > hi) && fail('#VALUE!');
  const FN = {
    SUM: (A) => fin(numbers(A).reduce((s, x) => s + x, 0)),
    AVERAGE: (A) => { const xs = numbers(A); return xs.length ? fin(xs.reduce((s, x) => s + x, 0) / xs.length) : fail('#DIV/0!'); },
    MIN: (A) => { const xs = numbers(A); return xs.length ? Math.min(...xs) : 0; },
    MAX: (A) => { const xs = numbers(A); return xs.length ? Math.max(...xs) : 0; },
    COUNT: (A) => {
      let n = 0;
      for (const a of A) {
        if (a.r) { for (const v of cells(a.r)) if (typeof v === 'number') n++; continue; }
        try {
          const v = a();
          if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && (num(v), true))) n++;
        } catch {}
      }
      return n;
    },
    IF: (A) => { argc(A, 2, 3); return bool(A[0]()) ? A[1]() : A[2] ? A[2]() : false; },
    VLOOKUP: (A) => {
      argc(A, 3, 4);
      const v = A[0]();
      if (v === null) fail('#N/A');
      const q = A[1].r || fail('#VALUE!');
      const col = trunc(A[2]());
      const approx = A[3] ? bool(A[3]()) : true;
      if (col < 1) fail('#VALUE!');
      if (col > q[2] - q[0] + 1) fail('#REF!');
      const k = lookup(v, cells([q[0], q[1], q[0], q[3]]), approx ? 1 : 0);
      if (k < 0) fail('#N/A');
      return chk(raw(String.fromCharCode(q[0] + col - 1) + (q[1] + k)));
    },
    INDEX: (A) => {
      argc(A, 2, 3);
      const q = A[0].r || fail('#VALUE!');
      let row = trunc(A[1]());
      let col = 1;
      if (A[2]) col = trunc(A[2]());
      else if (q[1] === q[3] && q[2] > q[0]) (col = row), (row = 1);
      if (row < 1 || col < 1) fail('#VALUE!');
      if (row > q[3] - q[1] + 1 || col > q[2] - q[0] + 1) fail('#REF!');
      return chk(raw(String.fromCharCode(q[0] + col - 1) + (q[1] + row - 1)));
    },
    MATCH: (A) => {
      argc(A, 2, 3);
      const v = A[0]();
      if (v === null) fail('#N/A');
      const q = A[1].r || fail('#VALUE!');
      const t = A[2] ? Math.sign(trunc(A[2]())) : 1;
      if (q[1] !== q[3] && q[0] !== q[2]) fail('#N/A');
      const k = lookup(v, cells(q), t);
      return k < 0 ? fail('#N/A') : k + 1;
    },
    CONCAT: (A) => A.map((a) => (a.r ? cells(a.r).map((v) => txt(chk(v))).join('') : txt(a()))).join(''),
    LEFT: (A) => side(A, true),
    RIGHT: (A) => side(A, false),
    LEN: (A) => { argc(A, 1, 1); return txt(A[0]()).length; },
    DATE: (A) => {
      argc(A, 3, 3);
      const [y, m, d] = A.map((a) => trunc(a()));
      if (y < 1900 || y > 9999) fail('#NUM!');
      const s = Date.UTC(y, m - 1, d) / 864e5 + EPOCH;
      return s < 61 || s > 2958465 ? fail('#NUM!') : s;
    },
    YEAR: (A) => { argc(A, 1, 1); return date(A[0]()).getUTCFullYear(); },
    MONTH: (A) => { argc(A, 1, 1); return date(A[0]()).getUTCMonth() + 1; },
    DAY: (A) => { argc(A, 1, 1); return date(A[0]()).getUTCDate(); },
  };
  const LEVEL = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
  const binop = (op, a, b) => () => {
    if (LEVEL[op] < 2) {
      const x = a(), y = b();
      return op.includes('<=>'[order(x, y) + 1]);
    }
    if (op === '&') { const x = txt(a()); return x + txt(b()); }
    const x = num(a()), y = num(b());
    if (op === '/' && !y) fail('#DIV/0!');
    if (op === '^' && !x && y <= 0) fail(y ? '#DIV/0!' : '#NUM!');
    return fin(op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? x / y : Math.pow(x, y));
  };

  const compile = (src, here, refsOut) => {
    const ts = src.match(/"(?:[^"]|"")*"|\$?[A-Z]\$?\d+(?::\$?[A-Z]\$?\d+)?(?![\w.(])|\d+(?:\.\d+)?|[A-Za-z_][\w.]*|<>|<=|>=|\S/g);
    let i = 0;
    const expr = (p) => {
      let a = unary();
      while (LEVEL[ts[i]] >= p) { const op = ts[i++]; a = binop(op, a, expr(LEVEL[op] + 1)); }
      return a;
    };
    const unary = () => {
      if (ts[i] === '-' || ts[i] === '+') {
        const op = ts[i++], a = unary();
        return op === '+' ? a : () => { const x = num(a()); return x ? -x : 0; };
      }
      let a = primary();
      while (ts[i] === '%') { i++; const b = a; a = () => num(b()) / 100; }
      return a;
    };
    const primary = () => {
      const t = ts[i++];
      if (t === '(') { const e = expr(1); i++; return e; }
      if (t[0] === '"') { const s = t.slice(1, -1).replaceAll('""', '"'); return () => s; }
      if (/^\d/.test(t)) return () => +t;
      if (/^\$?[A-Z]\$?\d/.test(t)) {
        const [p, q = p] = t.replaceAll('$', '').split(':').map((s) => [s.charCodeAt(0), +s.slice(1)]);
        const r = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])];
        refsOut.push(r);
        const k = String.fromCharCode(r[0]) + r[1];
        const f = t.includes(':') ? () => fail('#VALUE!') : () => chk(raw(k));
        f.r = r;
        return f;
      }
      const w = t.toUpperCase();
      if (ts[i] === '(') {
        i++;
        const A = [];
        if (ts[i] !== ')') { A.push(expr(1)); while (ts[i] === ',') { i++; A.push(expr(1)); } }
        i++;
        const fn = Object.hasOwn(FN, w) ? FN[w] : null;
        return fn ? () => fn(A) : () => fail('#NAME?');
      }
      if (w === 'TRUE' || w === 'FALSE') { const b = w === 'TRUE'; return () => b; }
      return () => fail('#NAME?');
    };
    return expr(1);
  };

  const order_ = [];
  const refsOf = {};
  for (const line of lines) {
    const tab = line.indexOf('\t');
    const k = line.slice(0, tab), s = line.slice(tab + 1);
    if (s[0] === '=') {
      const refs = (refsOf[k] = []);
      F[k] = compile(s.slice(1), k, refs);
      order_.push(k);
    } else V[k] = s[0] === "'" ? s.slice(1) : s === 'TRUE' ? true : s === 'FALSE' ? false : /^-?\d+(\.\d+)?$/.test(s) ? +s : s;
  }
  // static cycles: a formula cell that reaches itself through the reference graph is #CIRC!
  const fcells = order_.map((k) => [k, k.charCodeAt(0), +k.slice(1)]);
  for (const [k] of fcells)
    deps[k] = fcells.filter(([, c, r]) => refsOf[k].some((q) => c >= q[0] && c <= q[2] && r >= q[1] && r <= q[3])).map(([g]) => g);
  for (const k of order_) {
    const seen = new Set(), stack = [...deps[k]];
    while (stack.length) {
      const g = stack.pop();
      if (g === k) { V[k] = ['#CIRC!']; break; }
      if (!seen.has(g)) seen.add(g), stack.push(...deps[g]);
    }
  }
  const out = order_.map((k) => {
    const v = raw(k);
    return `${k}\t${typeof v === 'string' ? JSON.stringify(v) : isErr(v) ? v[0] : v === true ? 'TRUE' : v === false ? 'FALSE' : String(v)}\n`;
  });
  mkdirSync(`${O}/${id}`, { recursive: true });
  writeFileSync(`${O}/${id}/values.txt`, out.join(''));
}
