import {fraction, fixed, num, dim} from '../shared/core.js';
/** Fewest balusters that keep every gap at or under max. */
export function layout(L, w, max) { const n = Math.max(0, Math.ceil((L - max) / (w + max) - 1e-9)), gap = (L - n * w) / (n + 1); return {n, gap, left: Array.from({length: n}, (_, i) => gap + i * (gap + w))}; }
/** Adds balusters until every gap measured from the rounded marks, by left edge or by centre, is within max. Returns null if balusters would touch or overlap a neighbour or post. */
export function marked(L, w, max, edge, mid) {
  const to = (x, s) => Math.round(x / s) * s, base = layout(L, w, max).n;
  for (let n = base; n <= 200; n++) {
    const gap = (L - n * w) / (n + 1); if (gap < 0) break;
    const left = Array.from({length: n}, (_, i) => gap + i * (gap + w)), edges = left.map(x => to(x, edge)), centres = left.map(x => to(x + w / 2, mid));
    const gaps = p => [...p, L].map((x, i) => x - (i ? p[i - 1] + w : 0)), all = [...gaps(edges), ...gaps(centres.map(x => x - w / 2))], worst = Math.max(...all);
    const least = Math.min(...all); if (least < -1e-9) break; // More balusters only make this tighter.
    if (worst <= max + 1e-9) return {n, gap, left, edges, centres, worst, least, added: n - base};
  }
  return null;
}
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
    if (layout(v.L, v.w, v.max).n > 200) return {error:'This needs more than 200 balusters. Split the run into shorter sections and work out each one.'};
    const inch = v.u === 'in', r = marked(v.L, v.w, v.max, inch ? 1 / 16 : 1, inch ? 1 / 32 : .5), f = x => inch ? fraction(x, 32) + ' in' : num(x, 1) + ' mm';
    if (!r) return {error:'No layout works with these sizes: once the marks are rounded to your tape, balusters would overlap or a gap would pass your limit. Check the opening, baluster width and gap.'};
    const H = v.L * .3, p = v.L * .06, fs = v.L / 34, warn = [];
    if (v.u === 'mm' && v.L < 300) warn.push('That’s a very short opening in millimetres. Check the units.');
    if (v.u === 'in' && v.max >= 4) warn.push('A gap of exactly 4 in may let a 4 in ball through. Many builders aim for 3¾ to 3⅞ in.');
    if (r.added) warn.push(`This uses ${r.added} more than the exact sum needs. With fewer, rounding the marks to your tape would push a gap over your limit.`);
    return {big: `${r.n} baluster${r.n === 1 ? '' : 's'}, about ${inch ? fraction(r.gap) + ' in' : fixed(r.gap, 0) + ' mm'} apart`, say: `with every gap within your limit. Mark each one from the left post using the list below.`, warn,
      svg:`<svg viewBox="${-p} ${-H * .45} ${v.L + 2 * p} ${H * 1.55}" role="img" aria-label="Railing with ${r.n} evenly spaced balusters"><rect class="s-solid" x="${-p * .8}" y="${-H * .08}" width="${p * .8}" height="${H * 1.16}"/><rect class="s-solid" x="${v.L}" y="${-H * .08}" width="${p * .8}" height="${H * 1.16}"/><rect class="s-fill" x="0" y="0" width="${v.L}" height="${H * .07}"/><rect class="s-fill" x="0" y="${H * .9}" width="${v.L}" height="${H * .07}"/>${r.left.map(x => `<rect class="s-solid" opacity=".75" x="${x}" y="${H * .07}" width="${v.w}" height="${H * .83}"/>`).join('')}${dim(0, -H * .16, v.L, -H * .16, f(v.L), fs)}</svg>`,
      caption:`Drawn to scale. The gaps next to the posts match the rest.`,
      facts:[['Exact gap', v.u === 'in' ? fixed(r.gap, 3) + ' in' : fixed(r.gap, 1) + ' mm'],['Largest gap using these marks', inch ? fixed(r.worst, 3) + ' in' : fixed(r.worst, 1) + ' mm'],['Centre to centre', f(r.gap + v.w)],['With one fewer', r.n > 1 ? f((v.L - (r.n - 1) * v.w) / r.n) + ' gaps' : 'Over your limit']],
      tables:[{title:'Marks, measured from the left post',head:['Baluster','Left edge','Centre'],rows:r.edges.map((x, i) => [i + 1, f(x), f(r.centres[i])])}]};
  },
  files:{},
  prose:`<h2>How it’s worked out</h2><p>With <em>n</em> balusters there are <em>n</em> + 1 gaps. The calculator finds the smallest <em>n</em> that keeps gaps within your limit, then shares the leftover space equally. It checks the gaps again using the rounded marks, and adds a baluster if rounding would push one over your limit.</p>
<p>The example opening is 70½ in with 1½ in balusters and a 3⅞ in limit. Thirteen balusters fill 19½ in, leaving 51 in for 14 gaps: about 3⅝ in each.</p>
<h2>Marking without drift</h2><ul><li>Hook your tape on the left post once and mark every position from there. Measuring from one baluster to the next adds up small errors.</li><li>Left edges are rounded to the nearest 1/16 in and centres to 1/32 in, or 1 mm and 0.5 mm. Use one column or the other, not a mix. Rounding never builds up, because each mark comes from the exact figure.</li><li>Cut a spacer block to your largest allowed gap. It should never slip through loosely once a baluster is fastened.</li><li>Measure the opening at the top and bottom rail. If they differ, the posts aren’t plumb.</li></ul>
<h2>Check your local code</h2><p>Many US areas follow model codes that stop a 4 in ball passing through a level guard, with slightly different limits on stairs. Your area may be stricter. This page works out spacing. It doesn’t confirm that a railing is safe or meets code.</p>
<p>On stairs, measure along the slope and convert the gap, or lay out horizontally with a level.</p>`,
  related:['picture-hanging','rent-split']
};
