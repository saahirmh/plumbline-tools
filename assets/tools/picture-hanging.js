import {fraction, fixed, dim, esc} from '../shared/core.js';
/** Centred row. Nail height = centre line + half the frame height - drop from frame top to taut hook. */
export function hang(wall, gap, centre, frames) { const total = frames.reduce((a, f) => a + f.w, 0) + gap * (frames.length - 1); let x = (wall - total) / 2; return {total, side: x, items: frames.map(f => { const o = {x, w: f.w, h: f.h, nx: x + f.w / 2, ny: centre + f.h / 2 - f.drop, bottom: centre - f.h / 2}; x += f.w + gap; return o; })}; }
export default {
  slug:'picture-hanging', wide:true, accent:'#274b9b', dark:'#a2b9f2', tint:'#e7ecf9',
  title:'Picture hanging calculator: where to put every nail', h1:'Where to put every nail for a row of pictures',
  short:'Nail positions for a centred row of frames, allowing for where the wire or hook sits.',
  lede:'Add your frames and the wall width. You get each nail’s distance from the left wall and height from the floor, allowing for how far the hook sits below the frame’s top edge.',
  fields:[
    {id:'u',label:'Units',type:'select',options:[['in','Inches'],['cm','Centimetres']],value:'in'},
    {id:'wall',label:'Wall width',unit:v=>v.u,type:'number',min:5,max:5000,value:96},
    {id:'gap',label:'Space between frames',unit:v=>v.u,type:'number',min:0,max:500,value:3},
    {id:'centre',label:'Height of picture centres',unit:v=>v.u+' from floor',type:'number',min:1,max:1000,value:57,hint:'About 57 in (145 cm) is a common gallery height. Go lower above a sofa or for a seated view.'},
    {id:'frames',label:'Frames, left to right',type:'rows',add:'Add frame',columns:[{id:'w',label:'Width',type:'number',min:.5,max:1000},{id:'h',label:'Height',type:'number',min:.5,max:1000},{id:'drop',label:'Top to hook',type:'number',min:0,max:1000}],value:[{w:16,h:20,drop:2.5},{w:20,h:24,drop:3},{w:16,h:20,drop:2.5}]}],
  compute(v) {
    const r = hang(v.wall, v.gap, v.centre, v.frames), f = x => v.u === 'in' ? fraction(x) + ' in' : fixed(x, 1) + ' cm', bad = v.frames.findIndex(q => q.drop > q.h);
    if (bad >= 0) return {error:`Frame ${bad + 1}: the hook can’t be lower than the bottom of the frame.`};
    if (r.side < 0) return {error:`This row is ${f(r.total)} wide, which is wider than the wall. Use fewer frames or less space between them.`};
    if (r.items.some(i => i.bottom < 0)) return {error:'A frame would go below the floor. Raise the picture centres.'};
    const top = Math.max(...r.items.map(i => v.centre + i.h / 2)), Hh = top * 1.12, y = q => Hh - q, fs = v.wall / 38, p = v.wall * .02;
    return {big: r.items.length === 1 ? `Nail at ${f(r.items[0].nx)}, ${f(r.items[0].ny)} high` : `${r.items.length} nails, first at ${f(r.items[0].nx)}`, say: r.items.length === 1 ? 'from the left wall and the floor.' : `from the left wall and ${f(r.items[0].ny)} from the floor.`,
      warn: r.side < v.gap && r.items.length > 1 ? ['The row nearly fills the wall. It may look cramped at the ends.'] : [],
      svg:`<svg viewBox="${-p} ${-p} ${v.wall + 2 * p} ${Hh + 2 * p}" role="img" aria-label="Wall with ${r.items.length} frames and their nail positions"><rect class="s-fill" width="${v.wall}" height="${Hh}"/><path class="s-dash" d="M0 ${y(v.centre)}H${v.wall}"/>${r.items.map((i, k) => `<rect class="s-line" style="fill:var(--card)" x="${i.x}" y="${y(i.bottom + i.h)}" width="${i.w}" height="${i.h}"/><circle class="s-solid" cx="${i.nx}" cy="${y(i.ny)}" r="${fs * .35}"/><text class="dimt" font-size="${fs}" text-anchor="middle" x="${i.nx}" y="${y(i.bottom + i.h * .25)}">${k + 1}</text>`).join('')}<path class="s-line" d="M0 ${Hh}H${v.wall}"/></svg>`,
      caption:'Drawn to scale. Dots are nails. The dashed line runs through the picture centres.',
      facts:[['Row width', f(r.total)],['Wall left at each side', f(r.side)]],
      tables:[{title:'Nail positions',head:['Frame','From left wall','From floor'],rows:r.items.map((i, k) => [k + 1, f(i.nx), f(i.ny)])}]};
  },
  files:{},
  prose:`<h2>Measuring “top to hook”</h2><p>Turn the frame over. If it has a wire, pull the middle of the wire up toward the top, as the nail will, and measure from there to the top edge. For a sawtooth hanger, measure to the teeth. This is the number people most often miss, and it’s why pictures end up too low.</p>
<h2>How it’s worked out</h2><p>The row is centred on the wall. Each nail goes at the middle of its frame, at this height: <strong>centre height + half the frame height − top to hook</strong>. In the example, the first frame is 57 + 10 − 2½ = 64½ in from the floor.</p>
<h2>Before you hammer</h2><ul><li>Cut paper to the size of each frame, tape it up and stand back for a day.</li><li>Two hooks on one frame? Use the centre as your middle point and measure half the hook spacing each way.</li><li>Over furniture, 6 to 8 in between the furniture and the frames is a common choice.</li><li>Use fixings rated for the weight and for your type of wall. Check for pipes and cables first.</li></ul>`,
  related:['baluster-spacing','cross-stitch-fabric']
};
