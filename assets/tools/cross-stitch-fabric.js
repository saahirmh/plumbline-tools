import {fraction, ceilTo, fixed, num, dim} from '../shared/core.js';
const F = [['aida','Aida, one square per stitch',1],['even','Linen or evenweave, over two threads',2],['even1','Linen or evenweave, over one thread',1]];
export function size(sw, sh, count, over, margin) { const w = sw * over / count, h = sh * over / count; return {w, h, W: w + 2 * margin, H: h + 2 * margin}; }
export default {
  slug:'cross-stitch-fabric', accent:'#8a2f86', dark:'#e3a3df', tint:'#f7e7f6',
  title:'Cross stitch fabric calculator: finished size and what to cut', h1:'Cross stitch fabric: finished size and what to cut',
  short:'Finished design size and fabric to cut, compared across every common count.',
  lede:'Enter the stitch count from your chart. See the finished size, the piece to cut, and how the same chart looks on other counts before you buy.',
  fields:[
    {id:'sw',label:'Design width',unit:'stitches',type:'number',min:1,max:3000,whole:true,value:140},
    {id:'sh',label:'Design height',unit:'stitches',type:'number',min:1,max:3000,whole:true,value:112},
    {id:'fab',label:'Fabric',type:'select',options:F.map(f=>[f[0],f[1]]),value:'aida'},
    {id:'count',label:'Fabric count',unit:'per inch',type:'number',min:5,max:60,value:14},
    {id:'margin',label:'Spare fabric on each side',unit:'in',type:'number',min:0,max:12,value:3,hint:'3 in is a common choice for framing. Small ornaments need less.'}],
  compute(v) {
    const over = F.find(f => f[0] === v.fab)[2], s = size(v.sw, v.sh, v.count, over, v.margin), cw = ceilTo(s.W, .25), ch = ceilTo(s.H, .25), p = Math.max(s.W, s.H) * .13, f = Math.max(s.W, s.H) / 22, m = v.margin;
    const list = over === 2 ? [25, 28, 32, 36, 40] : v.fab === 'even1' ? [25, 28, 32] : [11, 14, 16, 18, 20], cs = [...new Set([...list, v.count])].sort((a, b) => a - b);
    return {big: `Cut ${fraction(cw, 4)} × ${fraction(ch, 4)} in`, say: `(${fixed(cw * 2.54, 1)} × ${fixed(ch * 2.54, 1)} cm). The stitching will measure ${fraction(s.w, 8)} × ${fraction(s.h, 8)} in.`,
      warn: v.fab === 'aida' && v.count > 22 ? ['Counts above 22 are usually linen or evenweave, worked over two threads. Check the fabric choice.'] : [],
      svg:`<svg viewBox="${-p} ${-p} ${s.W + p * 1.2} ${s.H + p * 1.2}" role="img" aria-label="Fabric piece with the stitched area centred inside it"><defs><pattern id="x" width="${s.W / 40}" height="${s.W / 40}" patternUnits="userSpaceOnUse"><path class="s-line" style="stroke-width:1" d="M0 0L${s.W / 40} ${s.W / 40}M${s.W / 40} 0L0 ${s.W / 40}"/></pattern></defs><rect class="s-fill" width="${s.W}" height="${s.H}"/><rect x="${m}" y="${m}" width="${s.w}" height="${s.h}" fill="url(#x)"/><rect class="s-line" x="${m}" y="${m}" width="${s.w}" height="${s.h}"/>${dim(0, -p * .3, s.W, -p * .3, fraction(cw, 4) + ' in', f)}${dim(-p * .3, 0, -p * .3, s.H, fraction(ch, 4) + ' in', f)}</svg>`,
      caption:'The crosses show the stitched area, not actual stitch size.',
      facts:[['Total stitches, if fully filled', num(v.sw * v.sh, 0)],['Stitches per inch', num(v.count / over)]],
      tables:[{title:'The same chart on other counts',head:['Count','Finished size (in)','Finished size (cm)','Cut (in)'],rows:cs.map(c => { const q = size(v.sw, v.sh, c, over, m); return [`${num(c)}${over === 2 ? ' over two' : ''}${c === v.count ? ' (yours)' : ''}`, `${fraction(q.w, 8)} × ${fraction(q.h, 8)}`, `${fixed(q.w * 2.54, 1)} × ${fixed(q.h * 2.54, 1)}`, `${fraction(ceilTo(q.W, .25), 4)} × ${fraction(ceilTo(q.H, .25), 4)}`]; })}]};
  },
  files:{},
  prose:`<h2>How it’s worked out</h2><p><strong>Finished size = stitches ÷ fabric count.</strong> On linen or evenweave worked over two threads, each stitch covers two, so divide by half the count. A 28-count linen over two gives the same size as 14-count Aida.</p>
<p>The example chart is 140 × 112 stitches. On 14-count Aida that’s 140 ÷ 14 = 10 in wide and 112 ÷ 14 = 8 in tall. Add 3 in on all four sides and you cut 16 × 14 in.</p>
<h2>Before you cut</h2><ul><li>Use the stitch count printed on the chart. If it isn’t there, count grid squares at the widest and tallest points.</li><li>Check whether borders or backstitch go beyond the counted area.</li><li>If the piece will be framed, ask the framer how much they need. More spare fabric is easier to trim than to add.</li><li>Fabric can shrink when washed, and the count can differ slightly between directions. For a precise fit, stitch a small test square.</li></ul>`,
  related:['quilt-calculator','picture-hanging']
};
