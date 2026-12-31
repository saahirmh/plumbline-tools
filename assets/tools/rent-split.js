import {splitExact, fixed, num} from '../shared/core.js';
export function shares(v) {
  const r = v.rooms, n = r.length, area = r.reduce((a, x) => a + x.area, 0), inc = r.reduce((a, x) => a + x.income, 0), k = v.common / 100, b = v.blend / 100;
  const room = r.map(x => k / n + (1 - k) * (area ? x.area / area : 1 / n)), income = r.map(x => inc ? x.income / inc : NaN);
  return {room, income, mix: r.map((_, i) => b === 0 ? room[i] : (1 - b) * room[i] + b * income[i]), inc};
}
export default {
  slug:'rent-split', private:'names and incomes', wide:true, accent:'#2f6b2f', dark:'#93cf93', tint:'#e6f1e6',
  title:'Rent split calculator: by room size, income, or a mix of both', h1:'Split the rent by room, income, or somewhere between',
  short:'Balance room size against income with one number, and see how each choice changes what people pay.',
  lede:'Most calculators make you choose between room size and income. This one lets your household settle anywhere between, and shows both ends side by side.',
  fields:[
    {id:'rent',label:'Monthly rent',type:'number',money:true,min:1,max:10000000,value:2400},
    {id:'rooms',label:'Housemates',type:'rows',add:'Add housemate',blank:{name:''},columns:[{id:'name',label:'Name',type:'text',private:true},{id:'area',label:'Room area',type:'number',min:0,max:10000},{id:'income',label:'Monthly income',type:'number',private:true,min:0,max:10000000}],
      value:[{name:'Maya',area:180,income:3200},{name:'Jon',area:140,income:4500},{name:'Lee',area:110,income:2600}]},
    {id:'common',label:'Rent for shared space',unit:'%, split equally',type:'number',min:0,max:100,value:40,hint:'Kitchen, living room and bathroom. Use 0 to split only by bedroom.'},
    {id:'blend',label:'How much should income count?',unit:'%',type:'number',min:0,max:100,value:30,hint:'0 uses rooms only. 100 uses income only.'}],
  compute(v) {
    const s = shares(v), t = Math.round(v.rent * 100), n = v.rooms.length, nm = (r, i) => r.name.trim() || `Person ${i + 1}`;
    if (v.blend > 0 && !(s.inc > 0)) return {error:'Enter at least one income, or set how much income counts to 0.'};
    const mix = splitExact(t, s.mix), room = splitExact(t, s.room), inc = s.inc ? splitExact(t, s.income) : null, hi = Math.max(...mix), lo = Math.min(...mix), pal = ['.95','.72','.52','.36','.24'];
    let x = 0; const bars = mix.map((c, i) => { const w = c / t * 600, o = `<rect class="s-solid" opacity="${pal[i % 5]}" x="${x}" width="${Math.max(0, w - 2)}" height="54"/><text class="dimt" font-size="16" x="${x}" y="76">${w > 70 ? nm(v.rooms[i], i).slice(0, Math.floor(w / 9)).replace(/[<>&]/g, '') : ''}</text>`; x += w; return o; }).join('');
    return {big: n === 1 ? fixed(t / 100) : `${fixed(lo / 100)} to ${fixed(hi / 100)}`, say: 'a month each. Shares add up to the full rent.',
      svg:`<svg viewBox="0 0 600 84" role="img" aria-label="Bar showing each person's part of the rent">${bars}</svg>`,
      tables:[{title:'What each person pays',head:['Name','Your mix','Rooms only','Income only','Rent as part of income'],rows:v.rooms.map((r, i) => [nm(r, i), fixed(mix[i] / 100), fixed(room[i] / 100), inc ? fixed(inc[i] / 100) : '–', r.income ? num(mix[i] / 100 / r.income * 100, 0) + '%' : '–'])}]};
  },
  files:{},
  prose:`<h2>How the split works</h2><p><strong>By room:</strong> part of the rent pays for space everyone uses, and that part is split equally. The rest is divided by bedroom area.</p><p><strong>By income:</strong> everyone pays the same percentage of what they earn.</p><p><strong>Your mix:</strong> the two are averaged using the weight you choose. At 30%, income decides 30% of the result and rooms decide 70%.</p>
<h2>If you can’t agree</h2><ul><li>Agree on the shared-space percentage first. It usually matters less than people expect, and it’s an easier conversation.</li><li>Add a little to a room’s area for a private bathroom, balcony or parking space. Take a little off for a room with no window or a lot of noise.</li><li>Couples sharing a room: enter them as one row with their combined income, or as two rows with half the room each. The second makes them pay two shares of the common space.</li><li>Decide when you’ll look at it again, such as when someone moves or changes job.</li></ul>
<p>Names and incomes stay in your browser. Copied links leave them out unless you tick the box. Without incomes, the other person has to enter them to see a split that uses income.</p>`,
  related:['tip-pool','picture-hanging']
};
