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
/** Reads what people type: 2400, 2,400.50, 12,5, 3/4, 3 7/8. Anything else is NaN, never a partial guess. */
export function number(x) {
  if (typeof x === 'number') return x;
  let s = String(x ?? '').trim().replace(/^\u2212/, '-');
  const f = s.match(/^(-?)(?:(\d+)[ -]+)?(\d+)\/(\d+)$/);
  if (f) return +f[4] ? (f[1] ? -1 : 1) * (+(f[2] || 0) + f[3] / f[4]) : NaN;
  if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, '');
  else if (/^-?\d*,\d+$/.test(s)) s = s.replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
}

/** One quoted CSV cell. Control characters go, and anything a spreadsheet could run as a formula is marked as text. */
export function csvCell(x) {
  const s = String(x ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ');
  return '"' + (/^[\s\u00ad\u200b-\u200f\u2060-\u2064]*[=+\-@|%\uff1d\uff0b\uff0d\uff20]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"';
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
      if (f.money && Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) return [n, `${label}: use whole cents, with no more than two decimal places.`];
      return [n];
    }
    if (f.type === 'select') return f.options.some(o => o[0] === String(x)) ? [String(x)] : [f.value];
    if (f.type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x)) ? [x] : [x, `${where}${f.label}: enter a date.`];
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
