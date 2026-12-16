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
// VERSION 1.2: extend existing saved data without replacing it.
const defaults = ['Thermodynamics','Heat Transfer','Fluid Mechanics','Other'];
if (!Array.isArray(data.modules)) data.modules = [...new Set([...defaults,...data.tasks.map(t=>t.module).filter(Boolean)])];
if (!data.friendship || !Array.isArray(data.friendship.earned)) {
 const completed = data.tasks.filter(t=>t.done);
 data.friendship = {points:completed.reduce((n,t)=>n+t.minutes,0),earned:completed.map(t=>t.id)};
}
// CHARACTER: familiarity grows, but Momonga still demands admiration.
// Original fan dialogue, not quotations from the manga.
const levels = [
 {at:0,name:'Stranger',greetings:[['Look at me!','Aren’t I cute?!'],['Hey! Hey!','Watch this! ...Well? Was that cute?'],['Hmph!','You’re looking at those books instead of me?!']]},
 {at:60,name:'Familiar face',greetings:[['Oh! It’s you!','You came to admire me again, didn’t you?'],['Look! Look!','I’ve been practising my cute face.'],['Hehehe!','You can sit here. That’s MY cushion, though!']]},
 {at:180,name:'Companion',greetings:[['Over here!','Sit next to me! I found something delicious.'],['You’re here!','Look at this snack! Isn’t it HUGE?!'],['Hey, you!','Watch me do something cute before you start.']]},
 {at:500,name:'Close friend',greetings:[['Ah! There you are!','I saved you a snack. Only a little bit!'],['Come here!','We can sit together. I get the soft cushion!'],['Hehehe!','Look what I found for us! I get first pick!']]},
 {at:1000,name:'Favourite companion',greetings:[['There you are!','I kept this spot for you. Praise me!'],['Look! Look!','I saved you one! ...I ate the other ones.'],['Over here!','Sit close. Now look how cute I am!']]}
];
let lastGreeting = null;
function currentLevel(){return levels.filter(l=>data.friendship.points>=l.at).at(-1);}
function pickLine(lines){return lines[Math.floor(Math.random()*lines.length)];}
function renderFriend(){const l=currentLevel(), next=levels[levels.indexOf(l)+1]; $('friendLevel').textContent=l.name; $('friendPoints').textContent='♡ '+data.friendship.points+' friendship points'; $('friendProgress').max=next?next.at-l.at:1; $('friendProgress').value=next?data.friendship.points-l.at:1; $('friendNext').textContent=next?`${next.at-data.friendship.points} points until ${next.name}`:'Highest friendship level reached!';}
function welcome(){const l=currentLevel();const pair=pickLine(l.greetings.filter(g=>g!==lastGreeting));lastGreeting=pair;$('welcomeLevel').textContent=l.name+' · ♡ '+data.friendship.points; $('welcomeTitle').textContent=pair[0]; $('welcomeText').textContent=pair[1]; $('headerGreeting').textContent=pair.join(' '); if(!$('welcome').open)$('welcome').showModal();}
const reactions = {
 complete:['You finished?! Now snacks!','Ooh! Done already?! Look at me celebrating!','Hehehe! Now you can admire me!'],
 goal:['We did it! Praise us! Especially me!','That’s a lot! Now look at my victory pose!'],
 add:['More books?! Make room for me!','Fine! I’ll sit here and look cute.'],
 rest:['A day for lounging! I get the cushion!','Snack time! Hehehe!']
};
function react(kind){$('headerGreeting').textContent=pickLine(reactions[kind]);}
function award(t){if(t.done&&!data.friendship.earned.includes(t.id)){data.friendship.earned.push(t.id);data.friendship.points+=t.minutes;return t.minutes;}return 0;}
function renderModules(){const select=$('module'), previous=select.value;select.replaceChildren();$('moduleList').replaceChildren();for(const name of data.modules){const option=element('option',name);option.value=name;select.append(option);const chip=element('span',name,'datechip');const remove=element('button','×');remove.type='button';remove.setAttribute('aria-label','Remove module '+name);remove.onclick=()=>{if(data.modules.length===1){$('moduleMessage').textContent='Keep at least one module.';return;}if(!confirm('Remove '+name+' from the module menu? Existing quests will keep their module name.'))return;data.modules=data.modules.filter(m=>m!==name);save();renderModules();$('moduleMessage').textContent='Module removed from menu.';};chip.append(remove);$('moduleList').append(chip);}if(data.modules.includes(previous))select.value=previous;}
$('addModule').onsubmit=e=>{e.preventDefault();const name=$('moduleName').value.trim();if(!name)return;if(data.modules.some(m=>m.toLowerCase()===name.toLowerCase())){$('moduleMessage').textContent='That module already exists.';return;}data.modules.push(name);save();renderModules();$('module').value=name;$('moduleName').value='';$('moduleMessage').textContent='Module added!';};
$('sayHello').onclick=welcome;$('enterClub').onclick=()=>$('welcome').close();
let storageWarning = '';
function save(){try{localStorage.setItem(key,JSON.stringify(data));}catch{storageWarning=' Browser storage unavailable; changes may be lost.';}}
const today = dateString();
$('day').value=today; $('protectedDate').value=today;
function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function render(message=''){
 renderFriend();
 const day=$('day').value; const tasks=data.tasks.filter(t=>t.date===day); const total=tasks.reduce((n,t)=>n+t.minutes,0);const done=tasks.filter(t=>t.done).reduce((n,t)=>n+t.minutes,0);
 $('done').textContent=done+' min';$('planned').textContent=total+' min';$('progress').value=done;
 $('message').textContent=(message || (data.protected.includes(day)?'Protected rest day.':total>goal?'This day exceeds your 180-minute goal.':' '+Math.max(0,goal-done)+' minutes remaining towards your goal.'))+storageWarning;
 $('tasks').replaceChildren(); if(!tasks.length)$('tasks').append(element('p','No quests scheduled for this date.'));
 for(const t of tasks){const row=element('div',undefined,'task'+(t.done?' finished':''));const check=element('input');check.type='checkbox';check.checked=t.done;check.setAttribute('aria-label','Complete '+t.name);check.onchange=()=>{t.done=check.checked;const points=award(t);save();render(points?`Quest complete! +${points} friendship points ♡`:undefined);if(check.checked){const completed=data.tasks.filter(x=>x.date===t.date&&x.done).reduce((n,x)=>n+x.minutes,0);react(completed>=goal&&completed-t.minutes<goal?'goal':'complete');}};const body=element('div');body.append(element('span',t.name,'name'),element('small',`${t.module} · ${t.minutes} min`));const move=element('input');move.type='date';move.value=t.date;move.setAttribute('aria-label','Move '+t.name);move.onchange=()=>{if(!move.value)return;if(data.protected.includes(move.value)){render('Cannot move to a protected day.');return;}t.date=move.value;save();render('Task moved to '+t.date);};const del=element('button','Delete');del.onclick=()=>{if(confirm('Delete this task?')){data.tasks=data.tasks.filter(x=>x.id!==t.id);save();render();}};row.append(check,body,move,del);$('tasks').append(row);}
 $('protectedList').replaceChildren();for(const date of [...data.protected].sort()){const chip=element('span',date,'datechip');const remove=element('button','×');remove.setAttribute('aria-label','Unprotect '+date);remove.onclick=()=>{data.protected=data.protected.filter(d=>d!==date);save();render();};chip.append(remove);$('protectedList').append(chip);}
}
$('day').onchange=()=>render();
$('add').onsubmit=e=>{e.preventDefault();const date=$('day').value;const name=$('task').value.trim();const minutes=Number($('duration').value);if(!date||!name||!Number.isInteger(minutes)||minutes<1||minutes>goal)return;if(data.protected.includes(date)){render('Choose a study day before adding a task.');return;}data.tasks.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),date,name,module:$('module').value,minutes,done:false});$('task').value='';save();render('Quest added!');react('add');};
$('protect').onsubmit=e=>{e.preventDefault();const date=$('protectedDate').value;if(date&&!data.protected.includes(date)){data.protected.push(date);save();render('Date protected. Existing tasks remain until you move them.');react('rest');}};
// RECOVERY: preserve completed work, existing reservations and rest days.
$('recover').onclick=()=>{const now=dateString();const overdue=data.tasks.filter(t=>!t.done&&t.date<now).sort((a,b)=>a.date.localeCompare(b.date));if(!overdue.length){render('No overdue quests to redistribute.');return;}let moved=0;for(const task of overdue){for(let day=now;day<=deadline;day=nextDay(day)){if(data.protected.includes(day))continue;const reserved=data.tasks.filter(t=>t.date===day).reduce((n,t)=>n+t.minutes,0);if(reserved+task.minutes<=goal){task.date=day;moved++;break;}}}save();render(`${moved} task(s) rescheduled; ${overdue.length-moved} could not fit before ${deadline}.`);};
save();renderModules();render();welcome();
