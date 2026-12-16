// DATA: the browser saves tasks and protected dates here.
const $ = id => document.getElementById(id);
const key = 'momonga-planner-v1';
const goal = 180;
const deadline = '2027-01-10';
function dateString(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function nextDay(s) { const d = new Date(s+'T12:00:00'); d.setDate(d.getDate()+1); return dateString(d); }
let data;
try { data = JSON.parse(localStorage.getItem(key)); } catch { data = null; }
if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.protected)) data = {tasks:[],protected:['2026-12-25','2027-01-01','2027-01-06']};
let storageWarning = '';
function save(){try{localStorage.setItem(key,JSON.stringify(data));}catch{storageWarning=' Browser storage unavailable; changes may be lost.';}}
const today = dateString();
$('day').value=today; $('protectedDate').value=today;
function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function render(message=''){
 const day=$('day').value; const tasks=data.tasks.filter(t=>t.date===day); const total=tasks.reduce((n,t)=>n+t.minutes,0);const done=tasks.filter(t=>t.done).reduce((n,t)=>n+t.minutes,0);
 $('done').textContent=done+' min';$('planned').textContent=total+' min';$('progress').value=done;
 $('message').textContent=(message || (data.protected.includes(day)?'Protected rest day.':total>goal?'This day exceeds your 180-minute goal.':' '+Math.max(0,goal-done)+' minutes remaining towards your goal.'))+storageWarning;
 $('tasks').replaceChildren(); if(!tasks.length)$('tasks').append(element('p','No quests scheduled for this date.'));
 for(const t of tasks){const row=element('div',undefined,'task'+(t.done?' finished':''));const check=element('input');check.type='checkbox';check.checked=t.done;check.setAttribute('aria-label','Complete '+t.name);check.onchange=()=>{t.done=check.checked;save();render();};const body=element('div');body.append(element('span',t.name,'name'),element('small',`${t.module} · ${t.minutes} min`));const move=element('input');move.type='date';move.value=t.date;move.setAttribute('aria-label','Move '+t.name);move.onchange=()=>{if(!move.value)return;if(data.protected.includes(move.value)){render('Cannot move to a protected day.');return;}t.date=move.value;save();render('Task moved to '+t.date);};const del=element('button','Delete');del.onclick=()=>{if(confirm('Delete this task?')){data.tasks=data.tasks.filter(x=>x.id!==t.id);save();render();}};row.append(check,body,move,del);$('tasks').append(row);}
 $('protectedList').replaceChildren();for(const date of [...data.protected].sort()){const chip=element('span',date,'datechip');const remove=element('button','×');remove.setAttribute('aria-label','Unprotect '+date);remove.onclick=()=>{data.protected=data.protected.filter(d=>d!==date);save();render();};chip.append(remove);$('protectedList').append(chip);}
}
$('day').onchange=()=>render();
$('add').onsubmit=e=>{e.preventDefault();const date=$('day').value;const name=$('task').value.trim();const minutes=Number($('duration').value);if(!date||!name||!Number.isInteger(minutes)||minutes<1||minutes>goal)return;if(data.protected.includes(date)){render('Choose a study day before adding a task.');return;}data.tasks.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),date,name,module:$('module').value,minutes,done:false});$('task').value='';save();render('Quest added!');};
$('protect').onsubmit=e=>{e.preventDefault();const date=$('protectedDate').value;if(date&&!data.protected.includes(date)){data.protected.push(date);save();render('Date protected. Existing tasks remain until you move them.');}};
// RECOVERY: preserve completed work, existing reservations and rest days.
$('recover').onclick=()=>{const now=dateString();const overdue=data.tasks.filter(t=>!t.done&&t.date<now).sort((a,b)=>a.date.localeCompare(b.date));if(!overdue.length){render('No overdue quests to redistribute.');return;}let moved=0;for(const task of overdue){for(let day=now;day<=deadline;day=nextDay(day)){if(data.protected.includes(day))continue;const reserved=data.tasks.filter(t=>t.date===day).reduce((n,t)=>n+t.minutes,0);if(reserved+task.minutes<=goal){task.date=day;moved++;break;}}}save();render(`${moved} task(s) rescheduled; ${overdue.length-moved} could not fit before ${deadline}.`);};
render();
