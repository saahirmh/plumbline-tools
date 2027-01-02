import {num, fixed, dim} from '../shared/core.js';
const TRIMS = [['8.5x11','8.5 × 11 in'],['8.5x8.5','8.5 × 8.5 in'],['8x10','8 × 10 in'],['7x10','7 × 10 in'],['6x9','6 × 9 in'],['5.5x8.5','5.5 × 8.5 in'],['5x8','5 × 8 in'],['custom','Another size']];
// Inches per page, from KDP's paperback cover page, read 31 December 2026.
export const PAPER = {white:.002252, cream:.0025, premium:.002347, standard:.002252};
const B = .125;
// Most pages per paperback size on KDP's Amazon.com list, read 2 January 2027: black on white, black on cream, standard colour, premium colour. 0 means not offered.
export const MOST = Object.fromEntries([
  ...['5x8', '5.06x7.81', '5.25x8', '5.5x8.5', '6x9', '6.14x9.21', '6.69x9.61', '7x10', '7.44x9.69', '7.5x9.25', '8x10'].map(k => [k, [828, 776, 600, 828]]),
  ...['8.25x6', '8.25x8.25'].map(k => [k, [800, 750, 600, 800]]), ...['8.5x8.5', '8.5x11'].map(k => [k, [590, 550, 600, 590]]), ['8.27x11.69', [780, 730, 0, 590]]]);
/** [fewest, most] pages, or null when the size is not on KDP's list. */
export function pageLimit(v) {
  const {w, h} = size(v), row = MOST[`${w}x${h}`];
  return row ? [v.paper === 'standard' ? 72 : 24, row[['white', 'cream', 'standard', 'premium'].indexOf(v.paper)]] : null;
}
export function size(v) {
  const [w, h] = v.trim === 'custom' ? [v.w, v.h] : v.trim.split('x').map(Number);
  const spine = v.pages * PAPER[v.paper];
  return {w, h, spine, W: 2 * B + 2 * w + spine, H: 2 * B + h, spineText: v.pages >= 79};
}
function drawing(s, print) {
  const {w, h, spine, W, H} = s, x1 = B + w, x2 = x1 + spine, fs = H / 30, safe = .125;
  const box = (x, y, a, b, c) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" ${c}/>`;
  const st = print ? {bleed:'fill="#ffd9d4"', trim:'fill="#fff" stroke="#c0392b" stroke-width=".01"', spine:'fill="#dceaf7"', safe:'fill="none" stroke="#2471a3" stroke-width=".01" stroke-dasharray=".08 .05"'} : {bleed:'class="s-fill"', trim:'class="s-line" style="fill:var(--card)"', spine:'class="s-fill"', safe:'class="s-dash"'};
  const t = (x, y, a, r = '') => `<text ${print ? 'fill="#333" font-family="sans-serif"' : 'class="dimt"'} font-size="${fs}" text-anchor="middle" x="${x}" y="${y}" ${r}>${a}</text>`;
  const gap = Math.min(.0625, spine / 4);
  return `${box(0, 0, W, H, st.bleed)}${box(B, B, W - 2 * B, h, st.trim)}${box(x1, B, spine, h, st.spine)}
${box(B + safe, B + safe, w - 2 * safe, h - 2 * safe, st.safe)}${box(x2 + safe, B + safe, w - 2 * safe, h - 2 * safe, st.safe)}
${s.spineText ? box(x1 + gap, B + .125, spine - 2 * gap, h - .25, st.safe) : ''}
${t(B + w / 2, H / 2, 'Back')}${t(x2 + w / 2, H / 2, 'Front')}`;
}
export default {
  slug:'kdp-cover-size', accent:'#9a3412', dark:'#f0a07c', tint:'#fbeae2',
  title:'KDP cover size calculator with a to-scale template', h1:'KDP paperback cover size and spine width',
  short:'Full-wrap size, spine width and a to-scale template for paperback covers.',
  lede:'Enter your trim size, page count and paper. You get the exact full-wrap size, a drawing of where everything falls, and a template to put behind your artwork.',
  fields:[
    {id:'trim',label:'Trim size',type:'select',options:TRIMS,value:'8.5x11'},
    {id:'w',label:'Trim width',unit:'in',type:'number',min:4,max:8.5,value:7.5,when:v=>v.trim==='custom'},
    {id:'h',label:'Trim height',unit:'in',type:'number',min:6,max:11.69,value:9.25,when:v=>v.trim==='custom'},
    {id:'pages',label:'Page count',type:'number',min:24,max:828,whole:true,value:84,hint:'Count every page in the interior file, including blanks. KDP rounds odd counts up to even.'},
    {id:'paper',label:'Ink and paper',type:'select',options:[['white','Black ink, white paper'],['cream','Black ink, cream paper'],['standard','Standard colour, white paper'],['premium','Premium colour, white paper']],value:'white'}],
  compute(v0) {
    const v = {...v0, pages: v0.pages + v0.pages % 2}, s = size(v), warn = [];
    if (v.pages !== v0.pages) warn.push(`${v0.pages} is odd, so this uses ${v.pages} pages.`);
    const lim = pageLimit(v);
    if (lim && !lim[1]) return {error: 'KDP doesn’t list standard colour for this trim size. Choose another ink or size to get a template.'};
    if (lim && (v.pages < lim[0] || v.pages > lim[1])) return {error: `KDP lists ${lim[0]} to ${lim[1]} pages for this trim, ink and paper, and this book has ${v.pages}. Change one of them to get a template.`};
    if (!lim && v.paper === 'standard' && (v.pages < 72 || v.pages > 600)) return {error: `KDP’s limit for standard colour is 72 to 600 pages on every size it lists, and this book has ${v.pages}.`};
    const hold = lim ? '' : 'This size isn’t on KDP’s Amazon.com list of standard paperback sizes, so we can’t confirm its page limit. The measurements are shown, but saving a template is turned off.';
    if (hold) warn.push(hold);
    if (!s.spineText) warn.push('Leave the spine blank. KDP rejects spine text on books under 79 pages.');
    const p = s.H * .09, f = s.H / 26;
    return {big:`${fixed(s.W, 3)} × ${fixed(s.H, 3)} in`, say:`full cover, including bleed. The spine is ${fixed(s.spine, 3)} in wide.`, warn, hold,
      svg:`<svg viewBox="${-p} ${-p} ${s.W + 2 * p} ${s.H + 2 * p}" role="img" aria-label="Cover layout: back, spine and front, ${fixed(s.W, 3)} by ${fixed(s.H, 3)} inches">${drawing(s)}${dim(0, -p * .35, s.W, -p * .35, fixed(s.W, 3) + ' in', f)}${dim(-p * .3, 0, -p * .3, s.H, fixed(s.H, 3) + ' in', f)}</svg>`,
      caption:'Tinted edge is bleed and gets trimmed. Dashed lines mark the area where text is safe.',
      facts:[['Spine width', `${fixed(s.spine, 3)} in / ${fixed(s.spine * 25.4, 1)} mm`],['Full size', `${fixed(s.W * 25.4, 1)} × ${fixed(s.H * 25.4, 1)} mm`],['At 300 DPI', `${num(Math.ceil(s.W * 300), 0)} × ${num(Math.ceil(s.H * 300), 0)} px`],['Spine text', s.spineText ? 'Allowed' : 'Not allowed'],['Front cover starts', `${fixed(B + s.w + s.spine, 3)} in from left`]]};
  },
  files:{svg:{label:'Save SVG template',make:v=>{const s=size({...v,pages:v.pages+v.pages%2});return{name:`cover-template-${v.pages}p.svg`,type:'image/svg+xml',text:`<svg xmlns="http://www.w3.org/2000/svg" width="${s.W}in" height="${s.H}in" viewBox="0 0 ${s.W} ${s.H}">${drawing(s, true)}</svg>`};}},
    png:{label:'Save PNG at 300 DPI',make:v=>{const s=size({...v,pages:v.pages+v.pages%2}),q=[Math.ceil(s.W*300),Math.ceil(s.H*300)];return{name:`cover-template-${v.pages}p.png`,png:q,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${q[0]}" height="${q[1]}" viewBox="0 0 ${s.W} ${s.H}">${drawing(s, true)}</svg>`};}}},
  prose:`<h2>How the size is worked out</h2><p>The cover is one flat sheet: back, spine, front, with 0.125 in of bleed on every outside edge.</p>
<p><strong>Width</strong> = 0.125 + trim width + spine + trim width + 0.125<br><strong>Height</strong> = 0.125 + trim height + 0.125<br><strong>Spine</strong> = page count × paper thickness</p>
<p>KDP publishes the thickness per page: 0.002252 in for white paper and standard colour, 0.0025 in for cream, and 0.002347 in for premium colour.</p>
<h2>Before you upload</h2><ul><li>Remove or hide the template layer. Guide lines left in the artwork will print.</li><li>Finalise the page count first. Adding 20 white pages widens the spine by 0.045 in.</li><li>KDP prints its barcode on the back cover if you don’t supply one, so keep that corner of the back free of text.</li><li>Printing drifts slightly. Avoid a hard colour change exactly on the spine fold.</li></ul>
<h2>Where the numbers come from</h2><p>KDP’s own <a href="https://kdp.amazon.com/en_US/help/topic/G201953020">paperback cover page</a>, read on 31 December 2026, and its <a href="https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6">list of sizes and page limits</a> for Amazon.com, read on 2 January 2027. This site isn’t connected to Amazon. If KDP’s calculator disagrees, follow KDP.</p>`,
  related:['kdp-royalty','islamic-pattern-maker']
};
