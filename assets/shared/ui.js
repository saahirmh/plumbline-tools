import {defaults, clean, renderFields, renderResult} from './core.js';
export function mount(tool) {
  const form = document.getElementById('form'), out = document.getElementById('out'), F = tool.fields;
  let v = defaults(F), last = null, timer;
  try { // Shared links keep their numbers after the #, which browsers never send to a server.
    if (location.hash.length > 1) Object.entries(JSON.parse(decodeURIComponent(location.hash.slice(1)))).forEach(([k, x]) => {
      const f = F.find(f => f.id === k); if (f && (f.type === 'rows' ? Array.isArray(x) && x.every(r => r && typeof r === 'object') : typeof x !== 'object')) v[k] = x; });
  } catch { /* A damaged link falls back to the example. */ }
  const draw = () => { form.querySelector('#fields').innerHTML = renderFields(F, v); };
  const run = () => {
    const {values, errors} = clean(F, v);
    F.forEach(f => {
      const w = form.querySelector(`[data-wrap="${f.id}"]`); if (!w) return;
      if (f.when) w.hidden = !f.when(values);
      if (typeof f.unit === 'function') w.querySelector('.unit').textContent = f.unit(values);
      w.querySelector('[data-f]').setAttribute('aria-invalid', errors[f.id] ? 'true' : 'false');
    });
    const e = Object.values(errors)[0];
    last = e ? {error: e} : tool.compute(values);
    out.innerHTML = renderResult(last);
    document.querySelectorAll('[data-act]').forEach(b => { b.disabled = !!last.error && b.dataset.act !== 'reset'; });
  };
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    const el = e.target, k = el.dataset.f; if (!k) return;
    const fs = el.closest('[data-rows]');
    if (fs) v[fs.dataset.rows][+el.closest('[data-row]').dataset.row][k] = el.value; else v[k] = el.value;
    clearTimeout(timer); timer = setTimeout(run, 120);
  });
  form.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const fs = b.closest('[data-rows]'); if (!fs) return;
    const id = fs.dataset.rows, f = F.find(f => f.id === id);
    if (b.dataset.add) { v[id].push({...f.value[f.value.length - 1], ...(f.blank || {})}); draw(); run();
      form.querySelector(`#${id}-${v[id].length - 1}-${f.columns[0].id}`).focus(); }
    if (b.dataset.del !== undefined) { v[id].splice(+b.dataset.del, 1); draw(); run(); form.querySelector(`[data-add="${id}"]`).focus(); }
  });
  const save = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const say = t => { document.getElementById('said').textContent = t; };
  document.getElementById('acts').addEventListener('click', async e => {
    const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
    clearTimeout(timer); if (a !== 'reset') { run(); if (last.error) return say('Nothing was saved. Fix the problem shown above first.'); } // Never act on the result from before the last keystroke.
    if (a === 'print') return print();
    if (a === 'reset') { v = defaults(F); history.replaceState(null, '', location.pathname); draw(); run(); return say('Back to the example.'); }
    if (a === 'link') {
      history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify(v)));
      try { await navigator.clipboard.writeText(location.href); say('Link copied. It contains your numbers.'); } catch { say('Copy the link from the address bar. It contains your numbers.'); }
      return;
    }
    const file = tool.files[a].make(clean(F, v).values);
    if (file.png) {
      const img = new Image(), url = URL.createObjectURL(new Blob([file.svg], {type: 'image/svg+xml'}));
      img.onload = () => { const c = document.createElement('canvas'); c.width = file.png[0]; c.height = file.png[1]; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => { URL.revokeObjectURL(url); if (b) { save(file.name, b); say(`Saved ${file.name}.`); } else say('This browser could not make an image that large. Use the SVG instead.'); }); };
      img.onerror = () => say('The image could not be made. Use the SVG instead.');
      img.src = url;
    } else { save(file.name, new Blob([file.text], {type: file.type})); say(`Saved ${file.name}.`); }
  });
  draw(); run();
}
