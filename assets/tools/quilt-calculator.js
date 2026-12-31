import {num, fixed, fraction, ceilTo, dim} from '../shared/core.js';
const yd = x => fraction(ceilTo(x, .125), 8) + ' yd';
/** Panels across a dimension. Each seam uses 1/2 in from both edges. */
export function backing(w, l, over, wof) {
  const W = w + 2 * over, L = l + 2 * over;
  const lay = (across, along, name) => { let n = 1; while (n * wof - (n - 1) * 1 < across - 1e-9) n++; return {n, along, yards: n * along / 36, name}; };
  const a = lay(W, L, 'vertical'), b = lay(L, W, 'horizontal');
  return {W, L, best: b.yards < a.yards - 1e-9 ? b : a};
}
export function binding(w, l, strip, wof) { const length = 2 * (w + l) + 10, strips = Math.ceil(length / (wof - strip) - 1e-9); return {length, strips, yards: strips * strip / 36}; }
export function hst(size, count, wof) { const cut = size + .875, sq = Math.ceil(count / 2), per = Math.floor(wof / cut + 1e-9); return {cut, sq, yards: per ? Math.ceil(sq / per) * cut / 36 : NaN, big: 2 * cut, bigSq: Math.ceil(count / 8)}; }
export default {
  slug:'quilt-calculator', accent:'#a3254f', dark:'#f09ab6', tint:'#fae8ee',
  title:'Quilt calculator: binding, backing and half-square triangles together', h1:'Binding, backing and triangles for one quilt',
  short:'Yardage and cutting for binding, backing and half-square triangles, from one set of measurements.',
  lede:'Enter your quilt once. You get the binding strips, the backing layout with fewest yards, and the square size to cut for half-square triangles.',
  fields:[
    {id:'w',label:'Quilt width',unit:'in',type:'number',min:6,max:140,value:60},
    {id:'l',label:'Quilt length',unit:'in',type:'number',min:6,max:140,value:72},
    {id:'wof',label:'Binding and triangle fabric width',unit:'in',type:'number',min:18,max:120,value:42,hint:'Quilting cotton is usually 42 in after you trim the selvages.'},
    {id:'bwof',label:'Backing fabric width',unit:'in',type:'number',min:18,max:120,value:42,hint:'Wide backing is often 108 in.'},
    {id:'strip',label:'Binding strip width',unit:'in',type:'number',min:1,max:6,value:2.5},
    {id:'over',label:'Extra backing on each side',unit:'in',type:'number',min:0,max:12,value:4},
    {id:'hs',label:'Finished triangle square',unit:'in',type:'number',min:.5,max:20,value:4},
    {id:'hn',label:'How many triangle squares',type:'number',min:0,max:2000,whole:true,value:48}],
  compute(v) {
    const b = binding(v.w, v.l, v.strip, v.wof), k = backing(v.w, v.l, v.over, v.bwof), h = hst(v.hs, v.hn, v.wof), p = Math.max(k.W, k.L) * .13, f = Math.max(k.W, k.L) / 22, vert = k.best.name === 'vertical';
    const seams = Array.from({length: k.best.n - 1}, (_, i) => { const q = (vert ? k.W : k.L) * (i + 1) / k.best.n; return vert ? `M${q} 0V${k.L}` : `M0 ${q}H${k.W}`; }).join('');
    return {big: `${yd(k.best.yards)} backing, ${yd(b.yards)} binding`, say: 'rounded up to the next eighth of a yard. Buy a little extra if your fabric may shrink.',
      svg:`<svg viewBox="${-p} ${-p} ${k.W + p * 1.2} ${k.L + p * 1.2}" role="img" aria-label="Quilt laid on its backing, with ${k.best.n - 1} ${k.best.name} seam${k.best.n === 2 ? '' : 's'}"><rect class="s-fill" width="${k.W}" height="${k.L}"/><rect x="${v.over}" y="${v.over}" width="${v.w}" height="${v.l}" class="s-line" style="fill:var(--card)"/>${seams ? `<path class="s-dash" d="${seams}"/>` : ''}${dim(v.over, -p * .3, v.over + v.w, -p * .3, num(v.w) + ' in', f)}${dim(-p * .3, v.over, -p * .3, v.over + v.l, num(v.l) + ' in', f)}</svg>`,
      caption: k.best.n === 1 ? 'The backing fits in one width of fabric, with no seam.' : `Backing needs ${k.best.n} widths joined with ${k.best.name} seams (dashed).`,
      facts:[['Binding strips', `${b.strips}, cut ${fraction(v.strip)} in wide`],['Binding length', num(b.length) + ' in'],['Backing size', `${num(k.W)} × ${num(k.L)} in`],['Backing pieces', `${k.best.n}, each ${num(k.best.along)} in long`]],
      tables: v.hn ? [{title:`${num(v.hn, 0)} half-square triangles finishing at ${fraction(v.hs)} in`,head:['Method','Cut squares','From each fabric'],rows:[['Two at a time', fraction(h.cut) + ' in', h.sq + ' squares'],['Eight at a time', fraction(h.big) + ' in', h.bigSq + ' squares']]}] : [],
      warn: v.hn && !Number.isFinite(h.yards) ? ['These triangle squares are wider than your fabric.'] : v.hn ? [`Triangles, two at a time: allow ${yd(h.yards)} of each fabric.`] : []};
  },
  files:{},
  prose:`<h2>How it’s worked out</h2><h3>Binding</h3><p>Measure around the quilt and add 10 in for corners and joining the ends. Strips are joined on the diagonal, and each join uses up one strip width, so a 42 in strip gives 39½ in of 2½ in binding.</p>
<h3>Backing</h3><p>The calculator adds your extra on every side, then tries seams running both ways and keeps the layout using less fabric. Each seam takes ½ in from both pieces. If your fabric has a direction, check that the chosen layout suits it.</p>
<h3>Half-square triangles</h3><p>Two at a time: cut squares ⅞ in larger than the finished size, draw a diagonal, sew ¼ in either side and cut along the line. Eight at a time: cut squares twice that size. Many quilters cut slightly larger and trim down.</p>
<h2>Before you cut</h2><ul><li>Measure the finished quilt top, not the pattern. Tops often come out slightly different.</li><li>Long-arm quilters often ask for a set amount of extra backing. Ask yours first.</li><li>Yardage assumes no fussy cutting and no matching of prints across a seam.</li></ul>`,
  related:['cross-stitch-fabric','kdp-cover-size']
};
