import {fixed, num} from '../shared/core.js';
// [currency, 60% threshold, regular{fixed24-110, base, per}, large{...}, premium regular/large {fixed24-40, base, per}, standard regular/large per]
// Read from KDP printing cost and royalty pages, 31 December 2026.
export const M = {
  US:{n:'Amazon.com',c:'$',t:9.99,base:1,black:[[2.30,.012],[2.84,.017]],premium:[[3.60,.065],[4.20,.08]],standard:[.0255,.0402]},
  UK:{n:'Amazon.co.uk',c:'£',t:7.99,base:.85,black:[[1.93,.010],[2.15,.012]],premium:[[2.59,.0435],[3.24,.0598]],standard:[.020,.027]},
  EU:{n:'Amazon.de, .fr, .it, .es, .nl',c:'€',t:9.99,base:.75,black:[[2.05,.012],[2.48,.016]],premium:[[2.85,.0525],[3.61,.0715]],standard:[.024,.035]},
  CA:{n:'Amazon.ca',c:'C$',t:13.99,base:1.26,black:[[2.99,.016],[3.53,.021]],premium:[[4.66,.085],[5.26,.10]],standard:[.037,.052]},
  AU:{n:'Amazon.com.au',c:'A$',t:13.99,base:2.42,black:[[4.74,.022],[5.28,.027]],premium:[[5.82,.085],[6.42,.10]],standard:null}
};
export function printCost(m, ink, large, pages) {
  const k = M[m], i = large ? 1 : 0;
  if (ink === 'standard') return k.standard && pages >= 72 && pages <= 600 ? k.base + pages * k.standard[i] : null;
  const cut = ink === 'premium' ? 40 : (m === 'AU' ? 108 : 110), [flat, per] = k[ink][i];
  return pages <= cut ? flat : k.base + pages * per;
}
export const rate = (m, price) => price >= M[m].t - 1e-9 ? .6 : .5;
export function minPrice(m, cost) { const a = Math.ceil(cost / .5 * 100 - 1e-6) / 100; return a < M[m].t ? a : Math.max(M[m].t, Math.ceil(cost / .6 * 100 - 1e-6) / 100); }
export default {
  slug:'kdp-royalty', accent:'#6b3fa0', dark:'#c3a4ea', tint:'#f0e9f8',
  title:'KDP paperback royalty calculator: royalty, print cost and ad break-even', h1:'KDP paperback royalty and break-even ad spend',
  short:'What each paperback sale pays after printing, and how much ad spend it can carry.',
  lede:'See what one sale pays after printing, what changes at the 60% price threshold, and the most you can spend on ads before a sale costs you money.',
  fields:[
    {id:'m',label:'Marketplace',type:'select',options:Object.entries(M).map(([k,x])=>[k,x.n]),value:'US'},
    {id:'price',label:'List price',unit:v=>`${M[v.m]?.c||'$'}, before sales tax or VAT`,type:'number',money:true,min:.5,max:350,value:9.99},
    {id:'pages',label:'Page count',type:'number',min:24,max:828,whole:true,value:84},
    {id:'ink',label:'Interior',type:'select',options:[['black','Black ink'],['standard','Standard colour'],['premium','Premium colour']],value:'black'},
    {id:'large',label:'Trim size',type:'select',options:[['1','Large: over 6.12 in wide or 9 in tall'],['0','Regular: 6 × 9 in and smaller']],value:'1'},
    {id:'tax',label:'Tax withheld from royalties',unit:'%',type:'number',min:0,max:100,value:0,hint:'Up to 30% US tax can apply to authors outside the US. It depends on your country’s treaty.'}],
  compute(v) {
    const pages = v.pages + v.pages % 2, k = M[v.m], large = v.large === '1', cost = printCost(v.m, v.ink, large, pages), c = x => (x < 0 ? '−' : '') + k.c + fixed(Math.abs(x));
    if (cost === null) return {error: k.standard ? 'Standard colour needs 72 to 600 pages.' : 'KDP’s page didn’t list a standard colour cost for Australia. Choose black or premium colour.'};
    const roy = p => rate(v.m, p) * p - cost, r = roy(v.price), net = r * (1 - v.tax / 100), min = minPrice(v.m, cost), warn = [];
    if (v.price < min) warn.push(`KDP won’t accept this price. The lowest allowed for this book is ${c(min)}.`);
    if (v.price < k.t && v.price >= min) { const same = (.5 * k.t); warn.push(`At ${c(k.t)} the rate goes from 50% to 60%. The same book would pay ${c(roy(k.t))} instead of ${c(r)}.`); }
    const top = Math.max(k.t * 2, v.price * 1.4), W = 640, H = 300, L = 54, Bt = 38, ymax = Math.max(roy(top), .1), ymin = Math.min(0, roy(0)), X = p => L + p / top * (W - L - 12), Y = y => 12 + (ymax - y) / (ymax - ymin) * (H - Bt - 12), e = k.t - .01;
    const prices = [...new Set([min, k.t, v.price, k.t + 3, k.t + 5].map(x => +x.toFixed(2)))].filter(p => p >= min).sort((a, b) => a - b);
    return {big: c(net), say: `per sale on ${k.n.split(',')[0]}${v.tax ? `, after ${num(v.tax)}% tax` : ''}.`, warn,
      svg:`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Royalty per sale against list price. It jumps at ${c(k.t)}, where the rate becomes 60%."><path class="s-thin" d="M${L} 12V${H - Bt}M${L} ${Y(0)}H${W - 12}"/><path class="s-line" d="M${X(0)} ${Y(roy(0))}L${X(e)} ${Y(roy(e))}M${X(k.t)} ${Y(roy(k.t))}L${X(top)} ${Y(roy(top))}"/><path class="s-dash" d="M${X(k.t)} ${Y(roy(e))}V${Y(roy(k.t))}"/><circle class="s-solid" cx="${X(v.price)}" cy="${Y(r)}" r="7"/><g class="dimt" font-size="15"><text x="${L - 6}" y="${Y(0) + 5}" text-anchor="end">0</text><text x="${L - 6}" y="22" text-anchor="end">${c(ymax)}</text><text x="${X(k.t)}" y="${H - 14}" text-anchor="middle">${c(k.t)}</text><text x="${W - 12}" y="${H - 14}" text-anchor="end">${c(top)} list price</text><text x="${X(v.price) + (v.price > top * .6 ? -12 : 12)}" y="${Y(r) + 22}" text-anchor="${v.price > top * .6 ? 'end' : 'start'}">your price</text></g></svg>`,
      caption:`Royalty per sale at each list price. The step is the move from 50% to 60% at ${c(k.t)}.`,
      facts:[['Royalty before tax', c(r)],['Printing cost', c(cost)],['Royalty rate', rate(v.m, v.price) * 100 + '%'],[v.tax ? 'Break-even ACOS, after tax' : 'Break-even ACOS', net > 0 ? fixed(net / v.price * 100, 1) + '%' : 'None: no margin'],['Lowest allowed price', c(min)],['Expanded Distribution', c(.4 * v.price - cost)]],
      tables:[{title:'Same book at other prices',head:['List price','Rate','Royalty','Sales for ' + k.c + '100'],rows:prices.map(p => [c(p), rate(v.m, p) * 100 + '%', c(roy(p)), roy(p) > .004 ? num(Math.ceil(100 / roy(p)), 0) : '–'])}]};
  },
  files:{},
  prose:`<h2>How the royalty is worked out</h2><p><strong>Royalty = rate × list price − printing cost.</strong> The rate is 60% at or above a threshold and 50% below it. The threshold is $9.99 in the US, £7.99 in the UK, €9.99 in the eurozone, and 13.99 in Canada and Australia.</p>
<p>An 84-page, 8.5 × 11 in black-ink book at $9.99 costs $2.84 to print. The royalty is 0.60 × 9.99 − 2.84 = <strong>$3.15</strong>. Price it one cent lower and it pays 0.50 × 9.98 − 2.84 = $2.15.</p>
<h2>Using break-even ACOS</h2><p>ACOS is ad spend divided by ad sales. Break-even ACOS is what you keep per sale, after any tax withheld, divided by your list price. Spend above it and each advertised sale loses money, before counting any later organic sales.</p>
<h2>What this leaves out</h2><ul><li>Black ink is a flat cost up to 110 pages, then a base plus a per-page cost.</li><li>Prices on European stores include VAT for the shopper. Enter the price without it.</li><li>Returns, author copies and currency conversion aren’t included.</li></ul>
<h2>Where the numbers come from</h2><p>KDP’s <a href="https://kdp.amazon.com/en_US/help/topic/G201834340">printing cost</a> and <a href="https://kdp.amazon.com/en_US/help/topic/G201834330">royalty</a> pages, read on 31 December 2026. This site isn’t connected to Amazon, and rates change. Check KDP’s pricing page before you publish.</p>`,
  related:['kdp-cover-size','islamic-pattern-maker']
};
