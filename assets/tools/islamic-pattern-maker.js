import {TILINGS, pattern, path, tiles} from '../shared/girih.js';
const PAGE = {letter:[8.5,11,'US Letter'], a4:[8.268,11.693,'A4'], square:[8.5,8.5,'8.5 in square']};
export function art(v, colours) {
  const [w, h] = PAGE[v.page], m = .5, iw = w - 2 * m, ih = h - 2 * m, k = iw / v.across, d = path(pattern(v.tiling, v.across, ih / k, v.angle), k, w / 2, h / 2);
  const [ink, bg] = colours, band = v.band / 25.4, line = v.line / 72;
  // An outlined band is a thick ink stroke with a thinner paper-coloured stroke on top.
  const strokes = v.style === 'band' ? `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${band + line}"/><path d="${d}" fill="none" stroke="${bg}" stroke-width="${Math.max(.004, band - line)}"/>` : `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${line}"/>`;
  return {w, h, body:`<defs><clipPath id="page"><rect x="${m}" y="${m}" width="${iw}" height="${ih}"/></clipPath></defs><rect width="${w}" height="${h}" fill="${bg}"/><g clip-path="url(#page)" stroke-linejoin="round" stroke-linecap="round">${strokes}</g><rect x="${m}" y="${m}" width="${iw}" height="${ih}" fill="none" stroke="${ink}" stroke-width="${line * 1.5}"/>`};
}
export default {
  slug:'islamic-pattern-maker', accent:'#0b6570', dark:'#77cbd6', tint:'#e1f0f2',
  title:'Islamic geometric pattern maker: printable colouring pages, SVG and PNG', h1:'Draw an Islamic star pattern, then print it to colour',
  short:'Construct star patterns from a tiling and one angle, then print them as colouring pages.',
  lede:'Choose a tiling and turn one angle. Stars open and close as the lines meet, the way pattern makers have long constructed them. Print the result or save it as SVG or PNG.',
  fields:[
    {id:'tiling',label:'Tiling underneath',type:'select',options:TILINGS,value:'dodecagon'},
    {id:'angle',label:'Contact angle',unit:'degrees',type:'number',min:15,max:85,value:65,hint:'Between 15 and 85. Low angles give wide, flat stars. High angles give sharp ones.'},
    {id:'across',label:'Tile edges across the page',type:'number',min:3,max:16,value:8,hint:'Fewer makes bigger shapes to colour.'},
    {id:'style',label:'Line style',type:'select',options:[['band','Outlined band'],['line','Single line']],value:'band'},
    {id:'band',label:'Band width',unit:'mm',type:'number',min:1,max:12,value:3.5,when:v=>v.style==='band'},
    {id:'line',label:'Line thickness',unit:'pt',type:'number',min:.75,max:8,value:1.75},
    {id:'page',label:'Page',type:'select',options:Object.entries(PAGE).map(([k,p])=>[k,p[2]]),value:'letter'}],
  compute(v) {
    const a = art(v, ['var(--ink)', 'var(--card)']), names = Object.fromEntries(TILINGS), biggest = Math.max(...tiles(v.tiling, 4, 4).map(p => p.length));
    return {big: `${biggest}-pointed stars`, say: `from ${names[v.tiling].toLowerCase()}, at ${v.angle}°.`,
      svg:`<svg viewBox="0 0 ${a.w} ${a.h}" role="img" aria-label="Geometric star pattern built on ${names[v.tiling].toLowerCase()}">${a.body}</svg>`,
      warn: v.style === 'band' && v.band / 25.4 > (7.5 / v.across) * .45 ? ['The band is wide for tiles this small, so some shapes may close up.'] : []};
  },
  files:{svg:{label:'Save SVG',make:v=>{const a=art(v,['#000','#fff']);return{name:`star-pattern-${v.tiling}-${v.angle}.svg`,type:'image/svg+xml',text:`<svg xmlns="http://www.w3.org/2000/svg" width="${a.w}in" height="${a.h}in" viewBox="0 0 ${a.w} ${a.h}">${a.body}</svg>`};}},
    png:{label:'Save PNG at 300 DPI',make:v=>{const a=art(v,['#000','#fff']),q=[Math.round(a.w*300),Math.round(a.h*300)];return{name:`star-pattern-${v.tiling}-${v.angle}.png`,png:q,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${q[0]}" height="${q[1]}" viewBox="0 0 ${a.w} ${a.h}">${a.body}</svg>`};}}},
  prose:`<h2>How the pattern is built</h2><p>Start with a tiling of regular polygons. From the middle of every edge, send out two lines at the same angle, one each way. Each line stops where it meets the line coming from the next edge. Remove the tiling and only the stars remain.</p>
<p>This is known as the polygons-in-contact method, described by E. H. Hankin after studying Mughal buildings in India in the early twentieth century.</p>
<h2>Good starting points</h2><ul><li><strong>Octagons and squares, 67.5°</strong> gives a crisp eight-pointed star.</li><li><strong>Dodecagons and triangles, 65°</strong> gives twelve-pointed stars with small shapes between them.</li><li><strong>Hexagons, 60°</strong> gives six-pointed stars that join up in straight lines.</li><li>For children, or for thick markers, use 4 or 5 tile edges across and a 5 mm band.</li></ul>
<h2>Using what you make</h2><p>You can use patterns you make here in personal or commercial work, with no credit needed. The underlying methods are traditional and belong to everyone. Please choose respectfully if a pattern will appear next to sacred text.</p>`,
  related:['kdp-cover-size','quilt-calculator']
};
