// Pure helpers and HTML renderers. Used in the browser and at build time, so no DOM here.
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const num = (x, d = 2) => Number(x).toLocaleString('en-US', {maximumFractionDigits: d, minimumFractionDigits: 0});
export const fixed = (x, d = 2) => Number(x).toLocaleString('en-US', {maximumFractionDigits: d, minimumFractionDigits: d});
export const ceilTo = (x, step) => Math.ceil(x / step - 1e-9) * step;

/** 12.3125 -> 12 5/16 (nearest 1/den) */
export function fraction(x, den = 16) {
  let n = Math.round(Math.abs(x) * den), whole = Math.floor(n / den); n -= whole * den;
  let d = den; while (n && n % 2 === 0) { n /= 2; d /= 2; }
  return (x < 0 && (whole || n) ? '-' : '') + (n ? (whole ? whole + ' ' : '') + n + '/' + d : String(whole));
}

/** Split an integer amount by weights so the parts always add up exactly (largest remainder). */
export function splitExact(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return weights.map(() => 0);
  const raw = weights.map(w => total * w / sum), out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, left).forEach(([, i]) => out[i]++);
  return out;
}

export function defaults(fields) {
  const v = {}; for (const f of fields) v[f.id] = f.type === 'rows' ? f.value.map(r => ({...r})) : f.value; return v;
}

export const MAX_ROWS = 40;
const FRACTION = /^(-?)(?:(\d+)[ -]+)?(\d+)\/(\d+)$/;
const typed = x => {
  const s = String(x ?? '').trim().replace(/^\u2212/, '-');
  if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(s)) return s.replace(/,/g, '');
  return /^-?\d*,\d+$/.test(s) ? s.replace(',', '.') : s;
};
/** Whole cents in a typed amount, worked out from its digits. NaN if any part of a cent is left over, however small. */
export function cents(x) {
  const s = typed(x), f = s.match(FRACTION), d = s.match(/^(-?)(\d*)\.?(\d*)$/);
  if (f) { const n = (BigInt(f[2] || 0) * BigInt(f[4]) + BigInt(f[3])) * 100n, q = BigInt(f[4]); return q && n % q === 0n ? Number(n / q) * (f[1] ? -1 : 1) : NaN; }
  if (!d || !(d[2] + d[3])) return NaN;
  return /[1-9]/.test(d[3].slice(2)) ? NaN : Number(d[2] + d[3].slice(0, 2).padEnd(2, '0')) * (d[1] ? -1 : 1);
}
/** Reads what people type: 2400, 2,400.50, 12,5, 3/4, 3 7/8. Anything else is NaN, never a partial guess. */
export function number(x) {
  if (typeof x === 'number') return x;
  const s = typed(x), f = s.match(FRACTION);
  if (f) return +f[4] ? (f[1] ? -1 : 1) * (+(f[2] || 0) + f[3] / f[4]) : NaN;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
}

/** One quoted CSV cell. Control characters go, and anything a spreadsheet could run as a formula is marked as text. */
export function csvCell(x) {
  const s = String(x ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ');
  return '"' + (/^[\s\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069]*[=+\-@|%\uff1d\uff0b\uff0d\uff20]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"';
}

/** True only for a date that exists. Date.parse alone turns 30 February into 2 March. */
export function realDate(x) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(x + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === x;
}

const CRC = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** Returns the PNG with its print resolution recorded, replacing any resolution already there. */
export function pngDpi(png, dpi) {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength), chunk = new Uint8Array(21), w = new DataView(chunk.buffer), parts = [png.subarray(0, 33)];
  if (png.length < 45 || view.getUint32(0) !== 0x89504e47 || view.getUint32(12) !== 0x49484452) throw new Error('Not a PNG');
  w.setUint32(0, 9); w.setUint32(4, 0x70485973); w.setUint32(8, Math.round(dpi / .0254)); w.setUint32(12, Math.round(dpi / .0254)); chunk[16] = 1; w.setUint32(17, crc32(chunk.subarray(4, 17)));
  parts.push(chunk);
  for (let at = 33; at + 12 <= png.length;) { const end = at + 12 + view.getUint32(at); if (view.getUint32(at + 4) !== 0x70485973) parts.push(png.subarray(at, end)); at = end; }
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** The values to put in a copied link. Columns marked private are blanked unless the user ticks the box. */
export function forLink(fields, v, withPrivate) {
  const o = {...v};
  if (!withPrivate) for (const f of fields) if (f.type === 'rows') o[f.id] = v[f.id].map(r => { const q = {...r}; for (const c of f.columns) if (c.private) q[c.id] = c.type === 'number' ? 0 : ''; return q; });
  return o;
}

/** Reads a copied link. Returns {values, note}. Too many rows or a damaged link gives the example and says so. */
export function fromLink(fields, text) {
  const example = note => ({values: defaults(fields), note});
  if (!text) return example('');
  if (text.length > 60000) return example('That link holds too much, so this is the example.');
  let raw; try { raw = JSON.parse(decodeURIComponent(text)); } catch { return example('That link is damaged, so this is the example.'); }
  if (!raw || typeof raw !== 'object') return example('That link is damaged, so this is the example.');
  const {values} = example('');
  for (const f of fields) {
    if (!Object.hasOwn(raw, f.id)) continue;
    const x = raw[f.id];
    if (f.type !== 'rows') { if (typeof x !== 'object') values[f.id] = x; continue; }
    if (!Array.isArray(x) || !x.every(r => r && typeof r === 'object')) continue;
    if (x.length > MAX_ROWS) return example(`That link has more than ${MAX_ROWS} rows, so this is the example.`);
    values[f.id] = x.map(r => Object.fromEntries(f.columns.map(c => [c.id, ['string', 'number'].includes(typeof r[c.id]) ? r[c.id] : ''])));
  }
  return {values, note: ''};
}

/** Coerce and validate. Returns {values, errors:{id:msg}}. */
export function clean(fields, raw) {
  const values = {}, errors = {};
  const one = (f, x, where) => {
    if (f.type === 'number') {
      const n = number(x);
      const label = where + f.label;
      if (!Number.isFinite(n)) return [NaN, `${label}: enter a number, such as 12.5 or 3 7/8.`];
      if (f.min !== undefined && n < f.min) return [n, `${label}: must be at least ${f.min}.`];
      if (f.max !== undefined && n > f.max) return [n, `${label}: must be ${f.max} or less.`];
      if (f.whole && !Number.isInteger(n)) return [n, `${label}: enter a whole number.`];
      if (f.money) { const c = cents(x); return Number.isNaN(c) ? [n, `${label}: use whole cents, with no more than two decimal places.`] : [c / 100]; }
      return [n];
    }
    if (f.type === 'select') return f.options.some(o => o[0] === String(x)) ? [String(x)] : [f.value];
    if (f.type === 'date') return realDate(x) ? [x] : [x, `${where}${f.label}: enter a real date, such as 2027-01-31.`];
    return [String(x ?? '').slice(0, f.max || 60)];
  };
  for (const f of fields) {
    if (f.when && !f.when(values)) { values[f.id] = raw[f.id] ?? f.value; continue; }
    if (f.type === 'rows') {
      values[f.id] = (raw[f.id] || []).slice(0, MAX_ROWS).map((r, i) => {
        const o = {}; for (const c of f.columns) { const [v, e] = one(c, r[c.id], `Row ${i + 1}, `); o[c.id] = v; if (e && !errors[f.id]) errors[f.id] = e; } return o;
      });
      if ((raw[f.id] || []).length > MAX_ROWS) errors[f.id] = `${f.label}: use ${MAX_ROWS} rows or fewer.`;
      if (!values[f.id].length) errors[f.id] = `${f.label}: add at least one row.`;
    } else { const [v, e] = one(f, raw[f.id], ''); values[f.id] = v; if (e) errors[f.id] = e; }
  }
  return {values, errors};
}

const input = (f, v, id, extra = '') => {
  const a = `id="${id}" data-f="${f.id}" ${extra}`;
  if (f.type === 'select') return `<select ${a}>${f.options.map(([k, t]) => `<option value="${esc(k)}"${String(v) === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  if (f.type === 'number') return `<input ${a} type="text" inputmode="decimal" autocomplete="off" value="${esc(v)}">`;
  return `<input ${a} type="${f.type === 'date' ? 'date' : 'text'}" autocomplete="off" maxlength="${f.max || 60}" value="${esc(v)}">`;
};

export function renderFields(fields, v) {
  return fields.map(f => {
    const hide = f.when && !f.when(v) ? ' hidden' : '';
    if (f.type === 'rows') return `<fieldset class="rows" data-rows="${f.id}"><legend>${esc(f.label)}</legend>
<table><thead><tr>${f.columns.map(c => `<th scope="col">${esc(c.label)}</th>`).join('')}<th><span class="sr">Remove</span></th></tr></thead><tbody>
${v[f.id].map((r, i) => `<tr data-row="${i}">${f.columns.map(c => `<td>${input(c, r[c.id], `${f.id}-${i}-${c.id}`, `aria-label="${esc(c.label)}, row ${i + 1}"`)}</td>`).join('')}<td><button type="button" class="x" data-del="${i}" aria-label="Remove row ${i + 1}">×</button></td></tr>`).join('\n')}
</tbody></table><button type="button" class="ghost" data-add="${f.id}"${v[f.id].length >= MAX_ROWS ? ' disabled' : ''}>${esc(f.add || 'Add row')}</button></fieldset>`;
    return `<div class="field"${hide} data-wrap="${f.id}"><label for="f-${f.id}">${esc(f.label)}${f.unit ? ` <span class="unit">${esc(typeof f.unit === 'function' ? f.unit(v) : f.unit)}</span>` : ''}</label>${input(f, v[f.id], 'f-' + f.id, f.hint ? `aria-describedby="h-${f.id}"` : '')}${f.hint ? `<p class="hint" id="h-${f.id}">${esc(f.hint)}</p>` : ''}</div>`;
  }).join('\n');
}

export function renderResult(r) {
  if (r.error) return `<p class="err" role="alert">${esc(r.error)}</p>`;
  return `<p class="answer"><span class="big">${esc(r.big)}</span> <span class="say">${esc(r.say)}</span></p>
${(r.warn || []).map(w => `<p class="warn">${esc(w)}</p>`).join('')}
${r.svg ? `<figure class="draw">${r.svg}${r.caption ? `<figcaption>${esc(r.caption)}</figcaption>` : ''}</figure>` : ''}
${r.facts ? `<dl class="facts">${r.facts.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>` : ''}
${(r.tables || []).map(t => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(t.title)}"><table class="out"><caption>${esc(t.title)}</caption><thead><tr>${t.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(x => `<tr>${x.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}
${r.html || ''}`;
}

/** Dimension line with ticks and a centred label. */
export function dim(x1, y1, x2, y2, label, size) {
  const v = Math.abs(x2 - x1) < Math.abs(y2 - y1), t = size * .45, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const tick = (x, y) => v ? `M${x - t} ${y}H${x + t}` : `M${x} ${y - t}V${y + t}`;
  return `<path class="dim" d="M${x1} ${y1}L${x2} ${y2}${tick(x1, y1)}${tick(x2, y2)}"/><text class="dimt" font-size="${size}" text-anchor="middle" ${v ? `transform="translate(${mx - size * .6} ${my}) rotate(-90)"` : `x="${mx}" y="${my - size * .5}"`}>${esc(label)}</text>`;
}
