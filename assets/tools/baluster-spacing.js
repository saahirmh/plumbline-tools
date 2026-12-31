import {fraction, fixed, dim} from '../shared/core.js';
/** Fewest balusters that keep every gap at or under max. */
export function layout(L, w, max) { const n = Math.max(0, Math.ceil((L - max) / (w + max) - 1e-9)), gap = (L - n * w) / (n + 1); return {n, gap, left: Array.from({length: n}, (_, i) => gap + i * (gap + w))}; }
export default {
  slug:'baluster-spacing', accent:'#8f3d1f', dark:'#eba488', tint:'#faeae4',
  title:'Baluster spacing calculator with tape-measure marks', h1:'Baluster spacing, with every mark on your tape',
  short:'How many balusters, the exact gap, and a printable list of tape-measure marks.',
  lede:'Enter the opening between two posts. You get the fewest balusters that keep every gap under your limit, and the exact place to mark each one.',
  fields:[
    {id:'u',label:'Units',type:'select',options:[['in','Inches'],['mm','Millimetres']],value:'in'},
    {id:'L',label:'Opening between posts',unit:v=>v.u,type:'number',min:4,max:20000,value:70.5,hint:'Measure at the rail, from post face to post face.'},
    {id:'w',label:'Baluster width',unit:v=>v.u,type:'number',min:.25,max:300,value:1.5},
    {id:'max',label:'Largest gap allowed',unit:v=>v.u,type:'number',min:.5,max:400,value:3.875,hint:'US codes commonly require that a 4 in ball can’t pass through. Aim a little under. Check your local rule.'}],
  compute(v) {
    if (v.L <= v.max) return {error:'The opening is already smaller than your largest gap, so no balusters are needed.'};
    const r = layout(v.L, v.w, v.max), f = x => v.u === 'in' ? fraction(x) + ' in' : fixed(x, 0) + ' mm';
    if (r.n > 200 || r.gap < 0) return {error:'These sizes don’t work together. Check the opening, baluster width and gap.'};
    const H = v.L * .3, p = v.L * .06, fs = v.L / 34, warn = [];
    if (v.u === 'mm' && v.L < 300) warn.push('That’s a very short opening in millimetres. Check the units.');
    if (v.u === 'in' && v.max >= 4) warn.push('A gap of exactly 4 in may let a 4 in ball through. Many builders aim for 3¾ to 3⅞ in.');
    return {big: `${r.n} balusters, ${f(r.gap)} gaps`, say: `between them. Mark each one from the left post using the list below.`, warn,
      svg:`<svg viewBox="${-p} ${-H * .45} ${v.L + 2 * p} ${H * 1.55}" role="img" aria-label="Railing with ${r.n} evenly spaced balusters"><rect class="s-solid" x="${-p * .8}" y="${-H * .08}" width="${p * .8}" height="${H * 1.16}"/><rect class="s-solid" x="${v.L}" y="${-H * .08}" width="${p * .8}" height="${H * 1.16}"/><rect class="s-fill" x="0" y="0" width="${v.L}" height="${H * .07}"/><rect class="s-fill" x="0" y="${H * .9}" width="${v.L}" height="${H * .07}"/>${r.left.map(x => `<rect class="s-solid" opacity=".75" x="${x}" y="${H * .07}" width="${v.w}" height="${H * .83}"/>`).join('')}${dim(0, -H * .16, v.L, -H * .16, f(v.L), fs)}</svg>`,
      caption:`Drawn to scale. Every gap is ${f(r.gap)}, including the two next to the posts.`,
      facts:[['Exact gap', v.u === 'in' ? fixed(r.gap, 3) + ' in' : fixed(r.gap, 1) + ' mm'],['Centre to centre', f(r.gap + v.w)],['With one fewer', r.n > 1 ? f((v.L - (r.n - 1) * v.w) / r.n) + ' gaps' : 'Over your limit']],
      tables:[{title:'Marks, measured from the left post',head:['Baluster','Left edge','Centre'],rows:r.left.map((x, i) => [i + 1, f(x), f(x + v.w / 2)])}]};
  },
  files:{},
  prose:`<h2>How it’s worked out</h2><p>With <em>n</em> balusters there are <em>n</em> + 1 gaps. The calculator finds the smallest <em>n</em> that keeps gaps within your limit, then shares the leftover space equally.</p>
<p>The example opening is 70½ in with 1½ in balusters and a 3⅞ in limit. Thirteen balusters fill 19½ in, leaving 51 in for 14 gaps: about 3⅝ in each.</p>
<h2>Marking without drift</h2><ul><li>Hook your tape on the left post once and mark every position from there. Measuring from one baluster to the next adds up small errors.</li><li>Marks are rounded to the nearest 1/16 in, always from the exact figure, so rounding never builds up.</li><li>Cut a spacer block to the gap and use it to check as you fasten.</li><li>Measure the opening at the top and bottom rail. If they differ, the posts aren’t plumb.</li></ul>
<h2>Check your local code</h2><p>Many US areas follow model codes that stop a 4 in ball passing through a level guard, with slightly different limits on stairs. Your area may be stricter. This page works out spacing. It doesn’t confirm that a railing is safe or meets code.</p>
<p>On stairs, measure along the slope and convert the gap, or lay out horizontally with a level.</p>`,
  related:['picture-hanging','rent-split']
};
