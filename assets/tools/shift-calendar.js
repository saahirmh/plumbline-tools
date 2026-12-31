import {esc} from '../shared/core.js';
const P = {'DDDDOOOO':'4 on, 4 off (days)','DDNNOOOO':'2 days, 2 nights, 4 off','DDDDOOOONNNNOOOO':'4 days, 4 off, 4 nights, 4 off','DDOODDDOODDOOO':'2-2-3 (Pitman), one shift','DDDDDOO':'5 on, 2 off','DDDDDDOOO':'6 on, 3 off','DDDDDDDOOOOOOO':'7 on, 7 off','DDDDOOONNNODDDONNNOOOOOOO':null};
const presets = Object.entries(P).filter(([, n]) => n), MON = 'January February March April May June July August September October November December'.split(' ');
const DAY = 864e5, utc = s => Date.parse(s + 'T00:00:00Z'), iso = t => new Date(t).toISOString().slice(0, 10);
export const parse = v => (v.pat === 'custom' ? v.custom : v.pat).toUpperCase().replace(/[^DNO]/g, '');
export const at = (pat, start, t) => pat[(((t - start) / DAY) % pat.length + pat.length) % pat.length];
export function days(v) {
  const a = parse(v), b = v.two === 'yes' ? a : null, y = +v.year, out = [];
  for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += DAY) out.push({t, a: at(a, utc(v.start), t), b: b && at(b, utc(v.start2), t)});
  return out;
}
function ics(v) {
  const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Plumbline//Shift calendar//EN','CALSCALE:GREGORIAN'], stamp = v.start.replace(/-/g, '') + 'T000000Z';
  for (const d of days(v)) if (d.a !== 'O') { const s = iso(d.t).replace(/-/g, ''); L.push('BEGIN:VEVENT', `UID:${s}-${d.a}@shift-calendar`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${s}`, `DTEND;VALUE=DATE:${iso(d.t + DAY).replace(/-/g, '')}`, `SUMMARY:${d.a === 'D' ? 'Day shift' : 'Night shift'}`, 'TRANSP:TRANSPARENT', 'END:VEVENT'); }
  return [...L, 'END:VCALENDAR', ''].join('\r\n');
}
export default {
  slug:'shift-calendar', accent:'#1d4f86', dark:'#93bdeb', tint:'#e5eef8',
  title:'Shift pattern calendar: 4 on 4 off, 2-2-3 and days off you share', h1:'Shift calendar, with the days off you share',
  short:'A year of 4 on 4 off, 2-2-3 or your own rota, plus the days two people are both off.',
  lede:'Pick your rota and the first day of a cycle. Print the year or add it to your phone. If someone else works the same rota on a different crew, see every day you’re both off.',
  fields:[
    {id:'pat',label:'Rota',type:'select',options:[...presets,['custom','My own pattern']],value:'DDDDOOOO'},
    {id:'custom',label:'Your pattern',type:'text',max:240,value:'DDDNNNOOOO',hint:'One letter per day: D for day, N for night, O for off.',when:v=>v.pat==='custom'},
    {id:'start',label:'First day of your cycle',type:'date',value:'2027-01-01',hint:'Any date you know was, or will be, day one.'},
    {id:'year',label:'Year to show',type:'number',min:2000,max:2100,whole:true,value:2027},
    {id:'two',label:'Compare with someone else?',type:'select',options:[['no','No'],['yes','Yes, same rota on another crew']],value:'yes'},
    {id:'start2',label:'First day of their cycle',type:'date',value:'2027-01-03',when:v=>v.two==='yes'}],
  compute(v) {
    const pat = parse(v); if (pat.length < 2 || !/[DN]/.test(pat) || !/O/.test(pat)) return {error:'Your pattern needs at least one shift (D or N) and one day off (O).'};
    if (v.pat === 'custom' && /[^DNO\s,\-]/i.test(v.custom)) return {error:'Use only D, N and O in your pattern.'};
    if (pat.length > 60) return {error:`Your pattern is ${pat.length} days long. Use 60 or fewer.`};
    const ds = days(v), work = ds.filter(d => d.a !== 'O').length, off = ds.length - work, both = ds.filter(d => d.a === 'O' && d.b === 'O'), two = v.two === 'yes', wk = d => [0, 6].includes(new Date(d.t).getUTCDay());
    const months = MON.map((m, i) => {
      const md = ds.filter(d => new Date(d.t).getUTCMonth() === i), lead = (new Date(md[0].t).getUTCDay() + 6) % 7, cells = [...Array(lead).fill('<td></td>'), ...md.map(d => { const b = two && d.a === 'O' && d.b === 'O', w = {D:'day shift',N:'night shift',O:'off'}[d.a]; return `<td class="${d.a === 'O' ? 'o' : d.a}${b ? ' both' : ''}"><span class="sr">${b ? 'both off' : w} </span>${new Date(d.t).getUTCDate()}</td>`; })];
      while (cells.length % 7) cells.push('<td></td>'); const rows = []; for (let k = 0; k < cells.length; k += 7) rows.push(`<tr>${cells.slice(k, k + 7).join('')}</tr>`);
      return `<table><caption>${m}</caption><thead><tr>${['Mo','Tu','We','Th','Fr','Sa','Su'].map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
    }).join('');
    return {big: two ? `${both.length} days off together` : `${off} days off`, say: two ? `in ${v.year}, including ${both.filter(wk).length} Saturdays and Sundays.` : `and ${work} shifts in ${v.year}.`,
      warn: two && !both.length ? ['Your days off never overlap on this rota.'] : [],
      facts:[['Your shifts', work],['Your days off', off],['Your Saturdays and Sundays off', ds.filter(d => d.a === 'O' && wk(d)).length],['Cycle length', pat.length + ' days']],
      html:`<p class="key">${/D/.test(pat) ? `<span style="background:#f4c95d;color:#14212b">Day shift</span>` : ""}${/N/.test(pat) ? '<span style="background:#23415c;color:#fff">Night shift</span>' : ''}<span style="background:var(--tint)">Off</span>${two ? '<span style="outline:2px solid var(--a);outline-offset:-2px">Both off</span>' : ''}</p><div class="cal">${months}</div>`};
  },
  files:{ics:{label:'Save calendar file (.ics)',make:v=>({name:`shifts-${v.year}.ics`,type:'text/calendar',text:ics(v)})}},
  prose:`<h2>Getting the start date right</h2><p>Day one is the first day of the pattern as written. For 4 on 4 off, that’s the first of your four shifts. The date can be in the past, so use one you’re sure of. Then check a week you already know before relying on the rest.</p>
<h2>What the rotas mean</h2><ul><li><strong>4 on 4 off</strong> repeats every 8 days, so your days off move forward by one weekday each cycle.</li><li><strong>2-2-3 (Pitman)</strong> repeats every 14 days: 2 on, 2 off, 3 on, 2 off, 2 on, 3 off. If day one is a Monday, every other weekend is free.</li><li><strong>Your own pattern</strong> can be any mix of D, N and O, up to 60 days.</li></ul>
<h2>Adding it to your phone</h2><p>Save the .ics file and open it. Apple Calendar, Google Calendar and Outlook can all import it. Consider adding it to a new, separate calendar so you can remove it in one go if your rota changes. A night shift is marked on the day it starts.</p>`,
  related:['tip-pool','rent-split']
};
