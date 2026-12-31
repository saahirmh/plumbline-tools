import {splitExact, fixed, num, csvCell} from '../shared/core.js';
export default {
  slug:'tip-pool', private:'names', wide:true, accent:'#7a5200', dark:'#e8bd62', tint:'#f8efdc',
  title:'Tip pool calculator: split tips by hours and points, to the cent', h1:'Split a tip pool to the exact cent',
  short:'Divide tips by hours, points or both, with shares that add up exactly and a sheet to sign.',
  lede:'Add who worked and for how long. Shares always add up to the full pool, and the printed sheet has room for everyone to sign.',
  fields:[
    {id:'pool',label:'Tips to share',type:'number',money:true,min:.01,max:1000000,value:486.5},
    {id:'by',label:'Split by',type:'select',options:[['hp','Hours × points'],['h','Hours only'],['p','Points only'],['e','Equal shares']],value:'hp'},
    {id:'staff',label:'Team',type:'rows',add:'Add person',blank:{name:''},columns:[{id:'name',label:'Name',type:'text',private:true},{id:'hours',label:'Hours',type:'number',min:0,max:400},{id:'points',label:'Points',type:'number',min:0,max:1000}],
      value:[{name:'Asha',hours:8,points:10},{name:'Ben',hours:6.5,points:10},{name:'Chloe',hours:8,points:5},{name:'Dev',hours:4,points:7}]}],
  compute(v) {
    const s = v.staff, w = s.map(r => ({hp:r.hours * r.points, h:r.hours, p:r.points, e:1})[v.by]), W = w.reduce((a, b) => a + b, 0), cents = Math.round(v.pool * 100);
    if (!(W > 0)) return {error:'Nobody has a share yet. Enter hours or points above zero.'};
    const c = splitExact(cents, w), max = Math.max(...c), H = 34, nm = (r, i) => r.name.trim() || `Person ${i + 1}`, hrs = s.reduce((a, r) => a + r.hours, 0);
    const top = c.indexOf(max);
    return {big: fixed(c.reduce((a, b) => a + b, 0) / 100), say: `shared between ${s.length} ${s.length === 1 ? 'person' : 'people'}, with nothing left over.`,
      svg:`<svg viewBox="0 0 600 ${s.length * H + 4}" role="img" aria-label="Bar chart of each share. The largest goes to ${nm(s[top], top).replace(/[<>&"]/g, '')}.">${c.map((x, i) => `<rect class="s-solid" x="150" y="${i * H + 5}" width="${max ? x / max * 330 : 0}" height="${H - 12}" rx="2"/><text class="dimt" font-size="16" x="142" y="${i * H + 21}" text-anchor="end">${nm(s[i], i).slice(0, 16).replace(/[<>&]/g, '')}</text><text class="dimt" font-size="16" x="${158 + (max ? x / max * 330 : 0)}" y="${i * H + 21}">${fixed(x / 100)}</text>`).join('')}</svg>`,
      tables:[{title:'Payout sheet',head:['Name','Hours','Points','Share','Amount','Signed'],rows:[...s.map((r, i) => [nm(r, i), num(r.hours), num(r.points), fixed(w[i] / W * 100, 1) + '%', fixed(c[i] / 100), '____________']),['Total', num(hrs), '', '100%', fixed(cents / 100), '']]}],
      facts: hrs ? [['Average per hour worked', fixed(v.pool / hrs)]] : []};
  },
  files:{csv:{label:'Save CSV',make:v=>{const w=v.staff.map(r=>({hp:r.hours*r.points,h:r.hours,p:r.points,e:1})[v.by]),c=splitExact(Math.round(v.pool*100),w);return{name:'tip-pool.csv',type:'text/csv',text:'Name,Hours,Points,Amount\r\n'+v.staff.map((r,i)=>[csvCell(r.name.trim()||`Person ${i+1}`),r.hours,r.points,(c[i]/100).toFixed(2)].join(',')).join('\r\n')+'\r\n'};}}},
  prose:`<h2>How the split works</h2><p>Each person’s weight is their hours, their points, or hours multiplied by points. Their share is their weight divided by everyone’s weights.</p>
<p>In the example, Asha’s weight is 8 × 10 = 80 out of a total of 213, so she gets 80 ÷ 213 of 486.50, which is 182.72.</p>
<h3>What happens to the odd cents</h3><p>Exact shares rarely land on whole cents. Everyone is rounded down first, then the leftover cents go one at a time to whoever lost the largest fraction. The total always matches the pool.</p>
<h2>Agree these before the shift</h2><ul><li><strong>Who’s in the pool.</strong> Many places have rules about managers, owners and kitchen staff sharing tips. Check the law where you work.</li><li><strong>What points mean.</strong> A common approach gives servers 10 and support roles fewer. Write it down so it doesn’t change from night to night.</li><li><strong>Card tips.</strong> Decide whether processing fees come out first, and whether that’s allowed locally.</li></ul>
<p>Names and amounts stay in your browser. A copied link holds the pool, hours and points, and leaves names out unless you tick the box.</p>`,
  related:['shift-calendar','rent-split']
};
