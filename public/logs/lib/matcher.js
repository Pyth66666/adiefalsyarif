// Aho-Corasick keyword prefilter. One pass over a line tells us which rules could
// possibly match, so the (slow) regexes only run on the few lines that deserve it.

const ALPHABET = 128;

function code(ch) {
  if (ch > 127) return 0;
  if (ch >= 65 && ch <= 90) return ch + 32;
  return ch;
}

export function buildMatcher(rules) {
  const rows = [new Int32Array(ALPHABET).fill(-1)];
  const outs = [null];
  const always = [];

  rules.forEach((rule, r) => {
    const kws = (rule.keywords || []).filter((k) => k && k.length > 0);
    if (kws.length === 0) {
      always.push(r);
      return;
    }
    for (const kw of kws) {
      let s = 0;
      for (let i = 0; i < kw.length; i++) {
        const c = code(kw.charCodeAt(i));
        if (rows[s][c] === -1) {
          rows.push(new Int32Array(ALPHABET).fill(-1));
          outs.push(null);
          rows[s][c] = rows.length - 1;
        }
        s = rows[s][c];
      }
      (outs[s] ||= new Set()).add(r);
    }
  });

  const n = rows.length;
  const fail = new Int32Array(n);
  const queue = [];
  for (let c = 0; c < ALPHABET; c++) {
    const t = rows[0][c];
    if (t === -1) rows[0][c] = 0;
    else queue.push(t);
  }
  for (let q = 0; q < queue.length; q++) {
    const s = queue[q];
    for (let c = 0; c < ALPHABET; c++) {
      const t = rows[s][c];
      if (t === -1) {
        rows[s][c] = rows[fail[s]][c];
      } else {
        fail[t] = rows[fail[s]][c];
        const inherited = outs[fail[t]];
        if (inherited) {
          outs[t] ||= new Set();
          for (const r of inherited) outs[t].add(r);
        }
        queue.push(t);
      }
    }
  }

  const table = new Int32Array(n * ALPHABET);
  for (let s = 0; s < n; s++) table.set(rows[s], s * ALPHABET);
  const hasOut = new Uint8Array(n);
  const outList = new Array(n).fill(null);
  for (let s = 0; s < n; s++) {
    if (outs[s]) {
      hasOut[s] = 1;
      outList[s] = Int32Array.from(outs[s]);
    }
  }

  const stamp = new Uint32Array(rules.length);
  let gen = 0;

  // Fills `found` with the indexes of rules whose keywords appear in `text`.
  function candidates(text, found) {
    found.length = 0;
    gen++;
    if (gen === 0xffffffff) {
      stamp.fill(0);
      gen = 1;
    }
    for (let k = 0; k < always.length; k++) {
      stamp[always[k]] = gen;
      found.push(always[k]);
    }
    let s = 0;
    for (let i = 0, len = text.length; i < len; i++) {
      let c = text.charCodeAt(i);
      if (c > 127) c = 0;
      else if (c >= 65 && c <= 90) c += 32;
      s = table[s * ALPHABET + c];
      if (hasOut[s] === 1) {
        const o = outList[s];
        for (let k = 0; k < o.length; k++) {
          const r = o[k];
          if (stamp[r] !== gen) {
            stamp[r] = gen;
            found.push(r);
          }
        }
      }
    }
    return found;
  }

  return { candidates, states: n };
}
