'use strict'
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),main=$('main')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Nairobi'}).format(new Date())
const title=(a,b='')=>`<h1>${a}</h1><p>${b}</p>`
const link=(hash,text,cls='btn')=>`<a class="${cls}" href="#${hash}">${text}</a>`
const btn=(text,act,id='',cls='light')=>`<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id)}">${text}</button>`
const stats=items=>`<div class="stats">${items.map(([name,n])=>`<div class="stat"><small>${esc(name)}</small><b>${esc(n)}</b></div>`).join('')}</div>`
const input=(key,label,type='text',value='',req=true,extra='')=>`<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" ${req?'required':''} ${extra} autocomplete="off"></label>`
const options=(list,v)=>list.map(x=>{let [id,name]=Array.isArray(x)?x:[x,x];return `<option value="${esc(id)}" ${String(v)===String(id)?'selected':''}>${esc(name)}</option>`}).join('')
const select=(key,label,list,v='',req=true)=>`<label>${label}<select name="${key}" ${req?'required':''}>${options(list,v)}</select></label>`
const check=(key,label,req=false)=>`<label class="check"><input name="${key}" type="checkbox" ${req?'required':''}>${label}</label>`
const area=(key,label,val='')=>`<label class="full">${label}<textarea name="${key}" required maxlength="1000">${esc(val)}</textarea></label>`
const form=(op,content,send,extra='')=>`<form data-op="${op}" class="card">${content}<div class="actions"><button>${send}</button>${extra}</div></form>`
const fields=x=>`<div class="fields">${x}</div>`
const list=(a,fn,empty='No matching records.')=>a.length?a.map(fn).join(''):`<p>${empty}</p>`
const row=(name,desc,act='',record=null)=>`<div class="entry row" ${record?'data-export="'+esc(JSON.stringify(record))+'"':''}><div><b>${esc(name)}</b><br><small>${esc(desc)}</small></div><div class="actions">${act}</div></div>`
let data,site,page,noticeTimer,selected=0,range=today().slice(0,7),scope='',busy=false,tab=0
const unit=(id,src=data)=>src.units.find(u=>u.id==id)?.name||'Regional event'
const member=id=>data.people.find(p=>p.id==id)?.name||'Participant'
function within(id,root,src=data){
 if(!root)return true
 for(let i=0;i<4&&id;i++){if(id==root)return true;id=src.units.find(u=>u.id==id)?.parent}
 return false
}
const units=(src=data)=>src.units.map(u=>[u.id,u.name+' · '+u.kind])
const msg=(text,error=false)=>{
 const n=$('#notice');n.hidden=false;n.className=error?'err':'';n.textContent=text
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.hidden=true,error?8500:3500)
}
let idleTimer
function clearStaff(){
 clearTimeout(idleTimer)
 data=null;csv=[];scope='';selected=0
 location.hash='login'
}
async function api(op,d={}){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,d}),signal:AbortSignal.timeout(18000)})
 const result=await r.json()
 if(r.ok&&!['activate','logout','public','join','self','request'].includes(op)){
  clearTimeout(idleTimer)
  idleTimer=setTimeout(()=>{if(data){clearStaff();void api('logout').catch(()=>{})}},900000)
 }
 if(!r.ok){if(r.status===401&&op!=='login'){clearStaff()}throw Error(result.error||'Could not confirm. Please try again.')}
 return result
}
function hydrate(x){
 for(const key of ['people','marks','bookings','sessions','notes','units','monthly','requests','staff','guests'])x[key]??=[]
 data=x
}
const routes={dashboard:'Dashboard',attendance:'Check-in desk',groups:'Counties, churches, clubs',people:'People',sessions:'Sessions and attendance',learning:'Lead Today and stages',courses:'Courses and Udemy',udemy:'Udemy licences',internships:'Internships',engagements:'Church engagement',reports:'Monthly reports',events:'Events',signups:'Church sign-ups',resources:'Learn hub',staff:'Staff and leaders',requests:'Access requests'}
const coordinator=()=>['National','County'].includes(data.role)
const permitted=k=>{
 if(k==='staff')return coordinator()||data.role==='Church'
 if(k==='signups')return coordinator()
 if(['udemy','requests','internships','engagements'].includes(k))return coordinator()||data.role==='Church'
 return data.role!=='Mentor'||!['events','reports'].includes(k)
}
const hidden=(key,value)=>'<input type="hidden" name="'+key+'" value="'+esc(value)+'">'
const extraFields=(spec,values={})=>fields(spec.map(([key,label,type='text',required=false])=>{
 const name='x_'+key,v=values[key]??''
 return Array.isArray(type)?select(name,label,type,v,required):input(name,label,type,v,required,type==='number'?'min="0" step="any"':type==='url'?'pattern="https://.+"':'maxlength="500"')
}).join(''))
const churchFields=[['denomination','Denomination'],['location','Location'],['lead','Lead contact','text',true],['contact','Leader phone','tel',true],['email','Leader email','email'],['youth','Youth leader'],['youthPhone','Youth leader phone','tel'],['expected','Expected ex-candidates','number']]
const monthlyFields=[['meetings','Meetings held','number',true],['reached','People reached','number',true],['average','Average present','number',true],['challenges','Challenges'],['support','Support needed'],['reporter','Reported by','text',true]]
const describe=extra=>Object.entries(extra||{}).filter(([,v])=>v).map(([k,v])=>k+' · '+v).join(' / ')
function external(url){
 try{const u=new URL(url);if(u.protocol==='https:'&&!u.username&&!u.password)return '<a class="btn line" target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">Open '+esc(u.hostname)+'</a>'}catch{}
 return ''
}
const menu=$('#menu')
$('#closeMenu').onclick=()=>menu.close()
$('#more').onclick=e=>{if(e.target.closest('a'))menu.close()}
function shell(){
 if(menu.open)menu.close()
 const staff=!!(routes[page]&&data)
 document.body.dataset.page=page
 document.body.classList.toggle('staff',staff)
 $('#links').innerHTML=(page==='home'||staff||page==='login'?'':link('home','Home',''))+
  (page==='login'?link('home','Home','line'):staff?btn('Sign out','logout','', 'line'):link(data?'dashboard':'login',data?'Dashboard':'Staff sign in','btn line'))
 const aside=$('aside')
 aside.hidden=!staff
 aside.innerHTML='';$('#more').innerHTML=''
 if(!staff)return
 const links=Object.entries(routes).filter(([k])=>permitted(k)).map(([k,v])=>link(k,v,k===page?'on':'')).join('')
 $('#more').innerHTML=links
 aside.innerHTML='<div class="desktop">'+links+'</div><div class="quick">'+
  [['dashboard','Dashboard'],['people','People'],['attendance','Attendance']].map(([k,v])=>link(k,v,k===page?'on':'')).join('')+
  '<button type="button" aria-haspopup="dialog" id="openMenu">Menu</button></div>'
 $('#openMenu').onclick=()=>menu.showModal()
 for(const a of all('aside .on,#more .on'))a.setAttribute('aria-current','page')
}
const publicUnits=()=>site.units.filter(u=>u.kind!=='County').map(u=>[u.id,u.name])
function learn(){
 main.innerHTML=`<div class="stack narrow">${title('Learn','Catalyze Leadership Academy')}<div class="card">${list(site.resources,r=>row(r.title,[r.extra?.type,r.extra?.audience,r.details].filter(Boolean).join(' · '),r.extra?.status==='Coming soon'?'Coming soon':external(r.extra?.url)),'No learning resources have been published yet.')}</div>${link('request/Udemy','Request a Udemy Business licence')}</div>`
}
function home(){
 const total=kind=>site.units.filter(u=>u.kind===kind).length
 main.innerHTML=`<div class="pub-hero"><h1>Catalyze Africa</h1><p>Raising a missional generation.</p>
 <div class="actions">${link('join','Join as an ex-candidate','btn primary')}${link('request/Church','Sign up your church','btn dark')}${link('checkin','Check in')}${link('learn','Learn')}</div></div>
 <div class="pub-wrap">${stats([['Churches',total('Church')],['Clubs',total('Club')],['Ex-candidates',site.participants??'—']])}
 <h2>Upcoming events</h2><div class="pub-cards">${list(site.events,e=>`<article class="pub-card">${e.held==='2026-12-04'&&/party/i.test(e.title)?'<img width="288" height="360" class="party-flier" alt="Step Up Party, 4 December 2026" src="/brand/party.webp">':''}<span class="when">${esc(new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(e.held)))}</span><h3>${esc(e.title)}</h3><p>${esc([e.time,e.venue,e.stage,e.description,e.ends&&'Ends '+e.ends].filter(Boolean).join(' · '))}</p><p class="grow">${esc(unit(e.unit,site))} · ${e.registration==='Closed'?'Registration closed':e.capacity==null?'Open registration':Math.max(0,e.capacity-e.booked)+' places left'}</p><div class="actions">${e.registration==='Closed'?'':link((/party/i.test(e.title)?'join/':'guest/')+e.id,'Register for event')}${e.held===today()&&e.checkin!=='Closed'?link('checkin/'+e.id,'Check in','btn line'):''}</div></article>`,'No open events right now.')}</div></div>
 <section class="pub-band"><h2>Leadership Academy on Udemy Business</h2><img class="udemy-logo" src="/brand/udemy.png" alt="Udemy Business"><p>Catalyze Leadership Academy students learn on Udemy Business. The commitment is KSh 500. No payment is collected in this test.</p>${link('request/Udemy','Request a licence','btn line')}</section>
 <section class="pub-band"><h2>Is your church ready to walk with its ex-candidates?</h2><p>Catalyze helps churches keep young people rooted in Christ after high school, through clubs, mentors and the Leadership Academy.</p>${link('request/Church','Sign up your church')}</section>
 <div class="pub-foot">${link('request/Staff','Mentor or church leader? Ask for a sign-in','btn line')}</div>`
}
function guest(){
 const event=site.events.find(e=>e.id==tab&&e.registration!=='Closed')
 if(!event){main.innerHTML=title('Registration unavailable')+link('home','Home');return}
 main.innerHTML='<div class="stack narrow">'+title('Event only',esc(event.title)+' · '+esc(event.held))+
 '<p>Adults can book just this event without joining a club. Use fictional details only.</p>'+
 link('join/'+event.id,'Under 18 or joining Catalyze? Register here','btn line')+
 form('join',hidden('session',event.id)+hidden('eventOnly','true')+fields(input('name','Full name')+input('phone','Mobile number','tel')+input('email','Email (optional)','email','',false)+select('attendee','I am coming as',['Guest','Ex-candidate','Mentor','Church leader']))+check('consent','I am 18 or older and agree to event registration only.',true),'Register for event')+'</div>'
}
function join(){
 const id=Math.floor(10000+Math.random()*89999)
 const event=site.events.find(e=>e.id==tab)
 const groups=publicUnits().filter(([u])=>!event||within(u,event.unit,site))
 main.innerHTML=`<div class="stack narrow">${title('Join Catalyze','Try the prefilled example or use other fictional details. Your entries are saved in the shared test database. No messages will be sent.')}
 ${form('join',fields(input('name','Full name','text','Sample participant '+id,true,'maxlength="100"')+input('phone','Kenyan mobile number','tel','07000'+id)+select('unit','Church or club',[['','Choose a group'],...groups])+select('session','Event',[['','Membership only'],...site.events.filter(e=>e.registration!=='Closed').map(e=>[e.id,e.title])],tab,false)+input('reference','Earlier receipt (only if you registered before and are booking an event)','text','',false,'maxlength="40"')+select('attendee','I am coming as',['Ex-candidate','Mentor','Church leader','Guest'])+input('email','Email (optional)','email','',false)+select('gender','Gender (optional)',['','Female','Male'],'',false)+input('school','School (optional)','text','',false)+input('kcse','KCSE year (optional)','number','',false,'min="1989" max="2100"'))+check('minor','Participant is under 18')+
 `<fieldset hidden class="fields" disabled>${input('guardian','Guardian name','text','Sample guardian')}${input('guardian_phone','Guardian phone','tel','07100'+id)}</fieldset>`+check('consent','<span id="consentText">Simulate participant consent to registration and follow-up.</span>',true),'Submit registration')}</div>`
 const f=$('form')
 f.elements.minor.onchange=()=>{
  const minor=f.elements.minor.checked
  $('fieldset').hidden=$('fieldset').disabled=!minor
  f.elements.consent.checked=false
  $('#consentText').textContent=minor?'Simulate parent or guardian consent to register this participant.':'Simulate participant consent to registration and follow-up.'
 }
 const attendee=f.elements.attendee
 const showType=()=>{attendee.closest('label').hidden=attendee.disabled=!f.elements.session.value}
 showType()
 f.elements.session.onchange=()=>{
  showType()
  const e=site.events.find(e=>e.id==f.elements.session.value)
  f.elements.unit.innerHTML=options([['','Choose a group'],...publicUnits().filter(([id])=>!e||within(id,e.unit,site))],f.elements.unit.value)
 }
}
function checkin(){
 const events=site.events.filter(e=>e.held===today()&&e.checkin!=='Closed')
 main.innerHTML=`<div class="stack narrow">${title('Event check-in','Use the receipt from your approved sample registration.')}${events.length?form('self',select('session','Today’s event',events.map(e=>[e.id,e.title]),tab)+input('reference','Registration reference')+input('phone','Registered phone','tel'),'Check in'): '<p>No open event today.</p>'}${link('home','Back to home','btn line')}</div>`
}
function request(){
 const kind=['Church','Staff','Udemy'].includes(tab)?tab:'Church'
 main.innerHTML=`<div class="stack narrow">${title(kind+' request','Use sample names only. Approval is simulated.')}${form('request',`<input type="hidden" name="kind" value="${kind}">`+(kind==='Church'?input('name','Church name','text','',true,'list="churchDirectory"')+'<datalist id="churchDirectory">'+(site.directory||[]).map(row=>`<option value="${esc(row.name)}">${esc(row.denomination)}</option>`).join('')+'</datalist>':input('name','Applicant name'))+select('unit',kind==='Church'?'County':'Group',kind==='Church'?site.units.filter(u=>u.kind==='County').map(u=>[u.id,u.name]):publicUnits())+extraFields(kind==='Church'?churchFields:[['email','Email','email',true],['contact','Phone','tel',true],...(kind==='Staff'?[['role','Requested role',[['Mentor','Mentor'],['Church','Church coordinator']]]]:[])])+input('details',kind==='Staff'?'Reason':kind==='Church'?'Church notes':'Learning goals','text','',false)+(kind==='Udemy'?check('commit','Simulate the KSh 500 commitment agreement. No payment is collected.',true):''),'Send test request')}</div>`
}
function login(){
 if(location.hostname!=='127.0.0.1'&&location.protocol!=='https:'){
  main.innerHTML=title('Staff sign in','Open the secure HTTPS test link or use Staff Access.command on the Mac. This HTTP preview cannot accept passwords.')+link('home','Home')
  return
 }
 const first=tab==='activate'
 const inputs='<label>Approved email<input type="email" name="email" autocomplete="username" required maxlength="254"></label>'+
  '<label>Catalyze password<input type="password" name="password" minlength="12" maxlength="72" autocomplete="'+(first?'new-password':'current-password')+'" required></label>'
 main.innerHTML=`<div class="stack compact">${title(first?'Activate staff account':'Staff sign in',first?'Choose a unique password of at least 12 characters. Never use your Gmail password. This sends a verification email to an approved address.':'Use your verified Catalyze account. Access expires after 15 minutes without a request or one hour in total.')}${form(first?'activate':'login',inputs,first?'Send verification email':'Sign in')}${first?link('login','Back to sign in','btn line'):link('login/activate','First time? Activate account','btn line')+link('request/Staff','Request access','btn line')}</div>`
}

function trends(active){
 const bars=(label,rows)=>'<section class="card"><h2>'+label+'</h2>'+rows.map(([key,value])=>'<p>'+esc(key)+' · '+value+'<progress aria-label="'+esc(key)+'" max="'+Math.max(1,...rows.map(r=>r[1]))+'" value="'+value+'"></progress></p>').join('')+'</section>'
 const months=Array.from({length:6},(_,i)=>{
  const date=new Date(today().slice(0,7)+'-01');date.setUTCMonth(date.getUTCMonth()+i-5)
  const key=date.toISOString().slice(0,7)
  return [key,data.sessions.filter(x=>x.kind!=='Event'&&x.held.startsWith(key)&&x.held<=today()).length]
 })
 const lessons=new Map()
 for(const n of data.notes)if(n.kind==='Lead Today')lessons.set(n.person,(lessons.get(n.person)||0)+1)
 return '<div class="grid">'+bars('Sessions held',months)+bars('Leadership growth',[['Lead Today started',lessons.size],['Lead Today completed',[...lessons.values()].filter(x=>x===15).length],['Called to Thrive',data.notes.filter(n=>n.kind==='Called to Thrive').length],...(data.role!=='Mentor'?[['Mentors',active.filter(p=>p.profile?.type==='Mentor').length]]:[])])+'</div>'
}
function dashboard(){
 const active=data.people.filter(p=>p.status==='Active'),pending=data.people.filter(p=>p.status==='Pending'),att=data.marks.filter(m=>m[2])
 main.innerHTML=`<div class="stack"><div class="dashboard-title"><span class="eyebrow">${esc(data.role)} workspace</span>${title('Dashboard',esc(data.label)+' · '+today())}${btn('Refresh','refresh')}</div>
 ${stats([['Active members',active.length],['Pending review',pending.length],['Sessions & events',data.sessions.length],['Attendance visits',att.length]])}
 <div class="grid"><div class="card next-steps"><h2>Next steps</h2><div class="actions">${link('attendance','Take attendance')}${link('people','Review members','btn line')}</div><section><h3>Latest registrations</h3>${list(data.people.slice(0,4),p=>row(p.name,unit(p.unit),`<span class="chip">${esc(p.status)}</span>`),'Submit a fictional registration to get started.')}</section></div>
 <div class="card"><h2>Sessions and events</h2>${list(data.sessions.slice(0,5),s=>row(s.title,s.held+' · '+unit(s.unit),link('attendance/'+s.id,'Roster','btn light')))}</div></div>
 ${trends([...active,...pending])}
 ${data.role!=='Mentor'?stats([['Counties',data.units.filter(u=>u.kind==='County').length],['Leaders',[...active,...pending].filter(p=>p.profile?.type==='Church leader').length],['Interns',[...active,...pending].filter(p=>p.profile?.type==='Intern').length],...(permitted('internships')?[['Active placements',data.notes.filter(n=>n.kind==='Internship'&&n.state==='Active').length]]:[])]):''}
 ${coordinator()&&data.requests.some(r=>r.kind==='Church'&&r.state==='Pending')?link('signups','Review church sign-ups · '+data.requests.filter(r=>r.kind==='Church'&&r.state==='Pending').length,'btn line'):''}${stats([['Churches',data.units.filter(u=>u.kind==='Church').length],['Clubs',data.units.filter(u=>u.kind==='Club').length],['Silver',data.notes.filter(n=>n.kind==='Stage'&&n.title==='Silver').length],['Gold',data.notes.filter(n=>n.kind==='Stage'&&n.title==='Gold').length]])}</div>`
}
function people(){
 if(String(tab).startsWith('edit-')&&data.role!=='Mentor'){
  const p=data.people.find(x=>x.id===Number(tab.slice(5)))
  if(p){
   const attrs=[['type','Participant type',['Ex-candidate','Mentor','Church leader','Guest','Intern']],['gender','Gender',['','Female','Male']],['email','Email','email'],['school','School'],['kcse','KCSE year','number'],['pathway','Current pathway'],['left','Left on','date'],['notes','Notes']]
   if(p.minor)attrs.push(['guardian','Guardian name','text',true],['guardian_phone','Guardian phone','tel',true])
   main.innerHTML=title('Edit participant',esc(unit(p.unit)))+form('profile',hidden('person',p.id)+fields(input('name','Full name','text',p.name)+input('phone','Phone','tel',p.phone))+extraFields(attrs,p.profile||{}),'Save profile',link('people','Cancel','btn line'))
   return
  }
 }
 const event=data.sessions.find(s=>s.id==tab&&s.kind==='Event')
 const bookings=event?new Set(data.bookings.filter(a=>a[0]===event.id).map(a=>a[1])):null
 const group=data.people.filter(p=>!event||bookings.has(p.id))

 main.innerHTML=`<div class="stack">${title('Participants','Review new sign-ups before they can attend.')}${data.role!=='Mentor'?link('join'+(event?'/'+event.id:''),'Add registration','btn line'):''}${event?`<div class="row"><b>${esc(event.title)}</b>${link('attendance/'+event.id,'Back to roster','btn light')}</div>`:''}${fields(input('search','Search name or phone','search','',false)+select('status','Registration status',['All','Pending','Active','Declined','Left'],event?'Pending':'All')+select('groupFilter','Group',[['','All groups'],...units()],'',false)+(data.role==='Mentor'?'':select('typeFilter','Type',['All','Ex-candidate','Mentor','Intern','Church leader','Guest'])+select('genderFilter','Gender',['All','Female','Male'])+input('yearFilter','KCSE year','number','',false)))}<div class="card" id="roster"></div></div>`
 const draw=()=>{
  const q=searchable($('[name=search]').value),s=$('[name=status]').value
  $('#roster').innerHTML=list(group.filter(p=>within(p.unit,$('[name=groupFilter]').value)&&
   (data.role==='Mentor'||(['type','gender','year'].every(k=>{
    const v=$('[name='+k+'Filter]').value
    return !v||v==='All'||v===(k==='type'?p.profile?.type||'Ex-candidate':k==='year'?String(p.profile?.kcse):p.profile?.gender)
   })))&&(s==='All'||s===p.status)&&(p.name+' 0'+(p.phone||'')).toLowerCase().includes(q)),p=>row(p.name,unit(p.unit)+' · '+p.status+(p.minor?' · Under 18':'')+(p.phone?' · 0'+p.phone:''),(data.role==='Mentor'?'':link('people/edit-'+p.id,'Edit','btn line'))+(p.status==='Left'?'':p.status==='Active'?link('learning/'+p.id,'Progress','btn light'):btn('Approve','approve',p.id)+(p.status==='Pending'?btn('Decline','decline',p.id,'line'):'')),p))
 }
 for(const field of all('main input,main select'))field.oninput=field.onchange=draw
 draw()
}
function guestsFor(event){
 const guests=data.guests.filter(g=>g.session===event.id)
 if(!guests.length)return ''
 return '<section class="card"><h2>Event-only guests</h2>'+list(guests,g=>row(g.name,[g.attendee,'0'+g.phone,g.arrived?'Checked in':'Expected'].join(' · '),!g.arrived&&event.opened&&event.held===today()?btn('Check in','guestMark',g.id):'',g))+'</section>'
}
function registrationList(event){
 const existing=data.bookings.filter(b=>b[0]===event.id)
 const roster=participants().filter(([id])=>{
  const p=data.people.find(p=>p.id===id)
  return (within(p.unit,event.unit)||!data.units.some(u=>u.id===event.unit))&&(data.role!=='Club'||!existing.some(b=>b[1]===id))
 })
 main.innerHTML=title('Event registrations',esc(event.title))+link('events','Back to events','btn line')+
 (event.opened&&roster.length?form('book',hidden('session',event.id)+fields(select('person','Approved participant',roster)+select('attendee','Attendee type',['Ex-candidate','Mentor','Church leader','Guest'])),data.role==='Club'?'Add booking':'Save booking'):'')+
 '<div class="card">'+list(existing,b=>row(member(b[1]),[b[2],b[3],data.marks.some(m=>m[0]===event.id&&m[1]===b[1]&&m[2])?'Present':''].filter(Boolean).join(' · ')))+'</div>'
 main.insertAdjacentHTML('beforeend',guestsFor(event))
 const person=$('[name=person]')
 if(person){person.onchange=()=>{$('[name=attendee]').value=existing.find(b=>b[1]==person.value)?.[2]||'Ex-candidate'};person.onchange()}
}
function sessions(){
 const event=page==='events',canWrite=event?coordinator():data.role!=='Mentor'
 const records=data.sessions.filter(s=>(s.kind==='Event')===event)
 const bookings=event&&records.find(s=>'book-'+s.id===tab)
 if(bookings)return registrationList(bookings)
 const editable=s=>canWrite&&data.units.some(u=>u.id===s.unit)
 const current=records.find(s=>s.id==tab&&editable(s))
 const attributes=event?[['time','Start time','time'],['ends','Ends on','date'],['venue','Venue'],['description','Description'],['stage','Stage'],['registration','Registration',['Open','Closed']],['checkin','Public check-in',['Open','Closed']]]:[['time','Start time','time'],['facilitator','Facilitator'],['lesson','Lesson'],['count','Attendee count','number'],['notes','Notes']]
 const content=fields(input('name','Title','text',current?.title)+(current?hidden('session',current.id)+hidden('kind',current.kind)+hidden('unit',current.unit):(event?hidden('kind','Event'):select('kind','Type',['Discipleship','Lead Today','Leadership','Service','Career','Life skills','Other']))+select('unit','Group',units()))+input('day','Date','date',current?.held||today())+(event?input('capacity','Capacity (optional)','number',current?.capacity??'',false,'min="1" max="100000"'):''))+extraFields(attributes,current?.extra)
 main.innerHTML='<div class="stack">'+title(routes[page])+(canWrite?form('session',content,current?'Save changes':event?'Create event':'Create session',current?link(page,'Cancel','btn line'):''):'')+
 '<div class="card">'+list(records,s=>row(s.title,[s.kind,s.held,unit(s.unit),s.opened?'':'Closed',describe(s.extra)].filter(Boolean).join(' · '),link('attendance/'+s.id,'Roster','btn light')+(event?link('events/book-'+s.id,'Registrations','btn line'):'')+(editable(s)?link(page+'/'+s.id,'Edit','btn line')+btn(s.opened?'Close':'Reopen','toggle',s.id,'line'):''),s))+'</div></div>'
}
const dirtyMark=el=>el.value!==el.dataset.was||el.closest('[data-search]').querySelector('input').value!==el.dataset.note
const changes=()=>all('[data-person]').filter(dirtyMark)
const discard=()=>!changes().length||confirm('Discard unsaved attendance changes?')
const searchable=q=>q.trim().toLowerCase().replace(/(?<=\d)[ -]+(?=\d)/g,'').replace(/^\+?254(?=[17])/,'0')
function attendance(){
 const s=data.sessions.find(x=>x.id==tab)||data.sessions[0]
 if(!s){main.innerHTML=title('Attendance','No sessions available.');return}
 const event=s.kind==='Event',open=s.opened&&s.held<=today()
 const ancestor=!data.units.some(u=>u.id===s.unit)
 const roster=data.people.filter(p=>p.status==='Active'&&(within(p.unit,s.unit)||ancestor))
 const remarks=new Map(data.marks.filter(a=>a[0]===s.id).map(a=>[a[1],a[3]||'']))
 const marks=new Map(data.marks.filter(a=>a[0]===s.id).map(a=>[a[1],a[2]]))
 const booked=new Set(data.bookings.filter(a=>a[0]===s.id).map(a=>a[1]))
 const attendeeTypes=new Map(data.bookings.filter(a=>a[0]===s.id).map(a=>[a[1],a[2]]))
 const pending=data.people.filter(p=>p.status==='Pending'&&booked.has(p.id)).length
 const expected=roster.filter(p=>!event||booked.has(p.id))
 const present=expected.filter(p=>marks.get(p.id)===true).length
 const absent=expected.filter(p=>marks.get(p.id)===false).length
 const openSlots=expected.length-present-absent
 const filters=event?[['booked','Booked · '+expected.length],['unmarked','Booked, unmarked · '+openSlots],['walk','Walk-ins · '+(roster.length-expected.length)],['eligible','All eligible · '+roster.length]]:[['eligible','All eligible · '+roster.length],['unmarked','Unmarked · '+openSlots]]
 filters.push(['edited','Unsaved changes'])
 main.innerHTML=`<div class="stack">${title('Attendance',event?'Booked totals include approved participants only. Use Walk-ins for arrivals without a booking.':'Unmarked people stay unmarked until you select a status.')}
 ${select('session','Choose session or event',data.sessions.map(x=>[x.id,x.held+' · '+x.title]),s.id)}
 ${stats([[event?'Booked':'Eligible',expected.length],['Present',present],['Absent',absent],['Unmarked',openSlots]])}
 ${pending?`<div class="row card"><strong>${pending} booked and awaiting approval</strong>${link('people/'+s.id,'Review sign-ups','btn light')}</div>`:''}
 ${fields(select('view','Show',filters)+input('search',data.role==='Mentor'?'Search by name':'Search name or phone','search','',false))}
 <div class="card"><div class="row"><h2>${esc(s.title)}</h2>${open?btn('Mark unmarked present','all'):'<span class="chip warm">Closed or upcoming</span>'}</div>
 <p id="matches" role="status"></p>
 ${roster.map(p=>`<div class="entry row" data-booked="${booked.has(p.id)}" data-search="${esc(p.name.toLowerCase()+(p.phone?' 0'+p.phone:''))}"><div><b>${esc(p.name)}</b><br><small>${esc(unit(p.unit))}${event?(booked.has(p.id)?' · Booked · '+esc(attendeeTypes.get(p.id)||'Ex-candidate'):' · Walk-in'):''}</small></div><label>Attendance<select aria-label="Attendance for ${esc(p.name)}" data-person="${p.id}" data-note="${esc(remarks.get(p.id))}" data-was="${marks.get(p.id)??''}" ${open?'':'disabled'}>${options([...(marks.has(p.id)?[]:[['','Unmarked']]),['true','Present'],['false','Absent']],marks.get(p.id)??'')}</select></label><details><summary>Note</summary><input aria-label="Note for ${esc(p.name)}" maxlength="500" value="${esc(remarks.get(p.id))}" ${open?'':'disabled'}></details></div>`).join('')}
 <div class="deskbar"><b id="edits" role="status"></b><div class="actions">${open&&roster.length?btn('Save attendance','save',s.id,''):''}${btn('Reload roster','refresh')}</div></div></div></div>`
 if(event)main.insertAdjacentHTML('beforeend',guestsFor(s))
 const view=$('[name=view]'),search=$('[name=search]'),entries=all('[data-search]')
 const draw=()=>{
  const q=searchable(search.value),v=view.value
  let visible=0,edited=0,hidden=0
  for(const row of entries){
   const el=row.querySelector('select'),book=row.dataset.booked==='true',dirty=dirtyMark(el)
   const match={eligible:true,booked:book,walk:!book,edited:dirty,unmarked:(!event||book)&&!el.dataset.was}[v]
   row.hidden=!match||!row.dataset.search.includes(q)
   if(!row.hidden)visible++
   if(dirty){edited++;if(row.hidden)hidden++}
  }
  $('#edits').textContent=edited+' unsaved'+(hidden?' · '+hidden+' hidden by filters':'')
  $('#matches').textContent=visible?visible+' shown':'No matching participants.'
  const bulk=$('[data-act=all]')
  if(bulk)bulk.hidden=!visible||v==='edited'||(event&&!['booked','unmarked'].includes(v))
 }
 view.onchange=search.oninput=draw
 for(const el of all('[data-person]'))el.onchange=draw
 for(const el of all('[data-search] input'))el.oninput=draw
 $('[name=session]').onchange=e=>{if(discard()){for(const x of changes()){x.value=x.dataset.was;x.closest('[data-search]').querySelector('input').value=x.dataset.note}location.hash='attendance/'+e.target.value}else e.target.value=s.id}
 draw()
}
const participants=()=>data.people.filter(p=>p.status==='Active').map(p=>[p.id,p.name+' · '+unit(p.unit)])
const topics=['Influence','Vision','Integrity','Growth','Initiative','Self-Discipline','Timing','Teamwork','Attitude','Priorities','Relationships','Responsibility','Communication','Developing Leaders','More Than a Leader']
function learning(){
 const pairs=participants()
 if(!pairs.length){main.innerHTML=title('Learning & stages','Approve a participant to start tracking progress.');return}
 const pid=pairs.find(([id])=>id===Number(tab))?.[0]||pairs[0][0],notes=data.notes.filter(n=>n.person===pid)
 const done=notes.filter(n=>n.kind==='Lead Today').map(n=>Number(n.title))
 const silver=notes.find(n=>n.kind==='Stage'&&n.title==='Silver')
 const hours=notes.filter(n=>n.kind==='Course progress'&&n.course&&n.state==='Udemy Business'&&silver&&n.day>=silver.day).reduce((v,n)=>v+Number(n.amount),0)
 const kinds=['Lead Today','Called to Thrive',...(data.role==='Mentor'?[]:['Stage'])]
 main.innerHTML=`<div class="stack">${title('Learning & stages')}${select('participant','Participant',pairs,pid)}
 ${stats([['Lead Today',done.length+'/15'],['Called to Thrive',notes.some(n=>n.kind==='Called to Thrive')?'Done':'—'],['Udemy since Silver',hours+' h'],['Stage',notes.some(n=>n.kind==='Stage'&&n.title==='Gold')?'Gold':silver?'Silver':'—']])}
 <p>Silver requires all 15 Lead Today units or Called to Thrive. Gold requires 40 Udemy hours since Silver.</p>
 ${form('note',`<input type="hidden" name="person" value="${pid}">`+fields(select('kind','Learning activity',kinds)+input('day','Completion date','date',today())+'<div class="full" id="step"></div>'+input('details','Evidence','text','',false)),'Record progress')}
 <div class="card"><h2>Learning history</h2>${list(notes,n=>row(n.kind,n.day+' · '+(n.kind==='Lead Today'?topics[n.title-1]:n.title)+(n.details?' · '+n.details:'')+(n.amount?' · '+n.amount+(n.kind==='Course progress'?' hours':'%'):''),'',n))}</div></div>`
 if(data.role==='National'){
  const items=notes.filter(n=>['Lead Today','Called to Thrive','Stage'].includes(n.kind))
  if(items.length){
   main.insertAdjacentHTML('beforeend','<details><summary>Correct completion date or evidence</summary>'+form('correct',select('id','Record',items.map(n=>[n.id,n.kind+' · '+n.title]))+input('day','Correct date','date')+input('details','Evidence','text','',false)+input('reason','Reason for correction'),'Save correction')+'</details>')
   const formFields=$('[data-op=correct]').elements
   formFields.id.onchange=()=>{const n=items.find(x=>x.id==formFields.id.value);formFields.day.value=n.day;formFields.details.value=n.details||''}
   formFields.id.onchange()
  }
 }
 $('[name=participant]').onchange=e=>location.hash='learning/'+e.target.value
 const redraw=()=>{
  const k=$('[name=kind]').value
  $('#step').innerHTML=k==='Lead Today'?select('name','Unit',topics.map((x,i)=>[i+1,(i+1)+'. '+x+(done.includes(i+1)?' ✓':'')])):k==='Stage'?select('name','Award',['Silver','Gold']):'<p>Record completion of Called to Thrive.</p>'
 }
 $('[name=kind]').onchange=redraw;redraw()
}
function programme(){
 const [kind,label,states,attrs]={
  courses:['Course','Course title',['Udemy Business','EAST University','OneHope','Other'],[['external','Udemy course ID'],['url','Link','url'],['hours','Course hours','number']]],
  resources:['Resource','Resource title',['Internal','Public'],[['type','Resource type'],['audience','Audience'],['url','Resource link','url'],['cover','Cover file ID'],['status','Availability',['Available','Coming soon']],['sort','Sort order','number']]],
  internships:['Internship','Host organisation',['Planned','Active','Completed','Withdrawn'],[['role','Role title'],['supervisor','Supervisor'],['ends','Ends on','date']]],
  engagements:['Engagement','Summary',['Visit','Meeting','Training','Agreement','Event','Other'],[['next','Next step'],['follow','Follow up on','date'],['led','Led by']]]
 }[page]
 const course=kind==='Course',placement=kind==='Internship',visit=kind==='Engagement'
 const edit=placement||visit?coordinator():data.role==='National'
 const create=edit||visit&&data.role==='Church'
 const records=data.notes.filter(n=>n.kind===kind&&!n.archived)
 const record=edit&&records.find(n=>n.id==tab)
 let body=title(routes[page])
 if(create){
  const owner=record?hidden('id',record.id)+(placement?hidden('person',record.person):hidden('unit',record.unit)):placement?select('person','Participant',participants()):visit?select('unit','Group',units()):hidden('unit',data.units[0]?.id??'')
  body+=form('note',hidden('kind',kind)+fields(owner+input('name',label,'text',record?.title??'',true,'maxlength="180"')+
   (course&&record?hidden('state',record.state):select('state',course?'Provider':visit?'Engagement type':placement?'Status':'Visibility',states,record?.state))+
   input('day',placement?'Starts on':'Date','date',record?.day||today())+input('details',kind==='Resource'?'Description':'Notes','text',record?.details??'',false))+extraFields(attrs,record?.extra),record?'Save changes':'Add '+kind.toLowerCase(),record?link(page,'Cancel','btn line'):'')
 }
 body+='<div class="card">'+list(records,n=>row(n.title,[placement?member(n.person):visit?unit(n.unit):'',n.state,n.day,n.details,describe(n.extra)].filter(Boolean).join(' · '),(edit?link(page+'/'+n.id,'Edit','btn line'):'')+(data.role==='National'?btn('Archive','archive',n.id,'line'):'')+(n.extra?.status==='Coming soon'?'':external(n.extra?.url)),n))+'</div>'
 const archived=data.notes.filter(n=>n.kind===kind&&n.archived)
 if(archived.length)body+='<details class="card"><summary>Archived records · '+archived.length+'</summary>'+list(archived,n=>row(n.title,n.day,btn('Restore','restore',n.id),n))+'</details>'
 if(course){
  const history=data.notes.filter(n=>n.kind==='Course progress')
  body+='<h2>Course progress</h2>'
  if(records.length&&participants().length&&(coordinator()||data.role==='Church')){
   body+=form('note',hidden('kind','Course progress')+fields(select('person','Participant',participants())+select('course','Course',records.map(c=>[c.id,c.title+' · '+c.state]))+input('day','Last activity','date',today())+input('amount','Total hours learned','number','',true,'min="0" max="2000" step="0.01"'))+
   extraFields([['percent','Progress (%)','number',true],['completed','Completed on','date'],['source','Source',['manual','import','udemy_api']]])+'<p>Enter the current total for this course. Saving replaces the previous total.</p>','Save progress')
  }
  body+='<div class="card">'+list(history,n=>row(member(n.person),[n.title,n.day,n.amount+' hours',describe(n.extra)].join(' · '),'',n))+'</div>'
 }
 main.innerHTML='<div class="stack">'+body+'</div>'
 if(course&&$('[name=course]')){
  const f=$('[name=course]').form.elements
  f.person.onchange=f.course.onchange=()=>{
   const n=data.notes.find(x=>x.course==f.course.value&&x.person==f.person.value)
   f.amount.value=n?.amount??'';f.day.value=n?.day??today()
   for(const key of ['percent','completed','source'])f['x_'+key].value=n?.extra?.[key]??(key==='source'?'manual':'')
  }
  f.course.onchange()
 }
}

function groups(){
 const canEdit=coordinator()||data.role==='Church'
 const u=data.units.find(x=>x.id==tab)
 if(u&&canEdit){
  main.innerHTML=title('Edit '+esc(u.kind))+form('group',hidden('unit',u.id)+input('name','Group name','text',u.name)+
   (data.role==='National'&&u.parent?select('parent','Parent group',data.units.filter(v=>v.kind===(u.kind==='Club'?'Church':'County')).map(v=>[v.id,v.name]),u.parent):'')+
   extraFields([['code','Short code'],['status','Status',['Active','Inactive']]],u.extra)+extraFields(u.kind==='Church'?[...churchFields,['signed','Signed up on','date'],['notes','Notes']]:[['notes','Notes']],u.extra),'Save changes',link('groups','Cancel','btn line'))
  return
 }
 main.innerHTML=`<div class="stack">${title('Churches & clubs')}
 ${['National','County','Church'].includes(data.role)?form('unit',fields(select('kind','New group',data.role==='National'?['County','Church','Club']:data.role==='County'?['Church','Club']:['Club'])+'<div id="parent"></div>'+input('name','Group name')+input('x_code','Short code','text','',false)),'Add group'):''}
 <div class="card">${list(data.units,u=>row(u.name,u.kind+(u.extra?.code?' · '+u.extra.code:'')+(u.extra?.status==='Inactive'?' · Inactive':'')+(u.parent?' · '+unit(u.parent):''),canEdit?link('groups/'+u.id,'Edit','btn line'):'',u))}</div></div>`
 const kind=$('[name=kind]')
 if(kind){kind.onchange=()=>$('#parent').innerHTML=kind.value==='County'?'':select('unit','Parent',data.units.filter(x=>x.kind===(kind.value==='Church'?'County':'Church')).map(u=>[u.id,u.name]));kind.onchange()}
}
function staff(){
 main.innerHTML=`<div class="stack">${title('Staff access','Reserve an approved email and group. No invitation is sent. Revocation blocks the next request.')}
 ${form('staff',fields(input('name','Staff alias')+input('email','Approved email','email')+select('kind','Access level',({National:['County','Church','Club','Mentor'],County:['Church','Club','Mentor'],Church:['Club','Mentor']})[data.role])+'<div id="parent"></div>'),'Reserve staff access')}
 <div class="card">${list(data.staff,s=>row(s.label,s.level+(s.unit?' · '+unit(s.unit):'')+(s.active?(s.linked?' · Linked':' · Awaiting activation'):' · Revoked'),s.active&&s.level!=='National'?btn('Revoke','revoke',s.id,'line'):'',s))}</div></div>`
 const kind=$('[name=kind]')
 kind.onchange=()=>$('#parent').innerHTML=select('unit','Assigned group',data.units.filter(u=>u.kind===(kind.value==='Mentor'?'Club':kind.value)).map(u=>[u.id,u.name]))
 kind.onchange()
}
function requests(){
 const kind=({udemy:'Udemy',signups:'Church',requests:'Staff'})[page]
 const allowed=kind!=='Udemy'||data.role==='National'
 main.innerHTML='<div class="stack">'+title(routes[page],'Approval records a test decision only. No licence, payment or email is issued. Staff access requires a separate administrator reservation.')+
 '<div class="card">'+list(data.requests.filter(r=>r.kind===kind),r=>row(r.label,[unit(r.unit),r.details,describe(r.extra),r.state].filter(Boolean).join(' · '),!allowed?'':r.state==='Pending'?(kind==='Udemy'?btn('Received','received',r.id)+btn('Waived','waived',r.id):btn('Approve','accept',r.id))+btn('Decline','deny',r.id,'line'):kind==='Udemy'&&r.state.startsWith('Approved')?btn('End licence','endLicence',r.id,'line'):'',r))+'</div></div>'
}
let csv=[]
function reports(){
 const match=id=>within(id,scope)
 const roster=data.people.filter(p=>match(p.unit))
 const ids=new Set(roster.map(p=>p.id))
 const sessions=data.sessions.filter(s=>s.held.startsWith(range)&&(match(s.unit)||scope&&within(scope,s.unit)||!data.units.some(u=>u.id===s.unit)))
 const sessionIds=new Set(sessions.map(s=>s.id))
 const marks=data.marks.filter(a=>ids.has(a[1])&&sessionIds.has(a[0]))
 const visits=marks.filter(a=>a[2]),unique=new Set(visits.map(a=>a[1])).size
 const joined=roster.filter(p=>p.joined.startsWith(range)).length
 const ns=data.notes.filter(n=>match(n.unit)&&n.day.startsWith(range))
 const guests=data.guests.filter(g=>sessions.some(s=>s.id===g.session&&match(s.unit)))
 const totals=[['Registrations',joined],['Event-only bookings',guests.length],['Guest visits',guests.filter(g=>g.arrived).length],['Sessions held',sessions.filter(s=>s.held<=today()).length],['Unique attendees',unique],['Attendance visits',visits.length],['Absences',marks.length-visits.length],['Lead Today units',ns.filter(n=>n.kind==='Lead Today').length],['Silver awards',ns.filter(n=>n.title==='Silver'&&n.kind==='Stage').length],['Gold awards',ns.filter(n=>n.title==='Gold'&&n.kind==='Stage').length]]
 const notes=data.monthly.filter(m=>m.period.startsWith(range)&&match(m.unit))
 const details=sessions.map(s=>[s.held,s.title,unit(s.unit),visits.filter(a=>a[0]===s.id).length,marks.filter(a=>a[0]===s.id&&!a[2]).length])
 const canExport=['National','County','Church'].includes(data.role)
 csv=[['Catalyze Africa',range,scope?unit(scope):'All visible groups'],...totals,[],['Date','Session','Group','Present','Absent'],...details,[],['Group','Highlights',...monthlyFields.map(x=>x[1])],...notes.map(m=>[unit(m.unit),m.summary,...monthlyFields.map(x=>m.extra?.[x[0]]??'')])]
 main.innerHTML=`<div class="stack">${title('Monthly reports',range+' · '+esc(scope?unit(scope):'All visible groups'))}
 ${fields(input('range','Reporting month','month',range)+select('scope','Group',[['','All visible groups'],...units()],scope,false))}
 ${stats(totals)}
 <p>Membership registrations and attendance exclude event-only guests. Guest visits count separately. Each person counts once in unique attendance. Visits count each present mark. Unmarked people are excluded from absences.</p>
 <div class="card"><div class="row"><h2>Attendance by session</h2><div class="actions">${canExport?btn('Download CSV','export')+btn('Print','print','','line'):''}</div></div>${list(details,x=>row(x[1],x[0]+' · '+x[2],`<b>${x[3]} present · ${x[4]} absent</b>`))}</div>
 <div class="card"><h2>Monthly notes</h2>${list(notes,m=>row(unit(m.unit),[m.summary,describe(m.extra)].join(' · ')),'No monthly notes submitted.')}</div>
 ${data.role==='County'?'':scope&&data.units.some(u=>u.id==scope&&u.kind!=='County')?form('monthly',`<input name="unit" type="hidden" value="${Number(scope)}"><input name="day" type="hidden" value="${esc(range)}-01">`+extraFields(monthlyFields,notes.find(m=>m.unit==scope)?.extra)+area('summary','Highlights',notes.find(m=>m.unit==scope)?.summary),'Save monthly notes'):'<p>Choose a church or club to record its monthly report.</p>'}</div>`
 $('[name=range]').onchange=e=>{if(e.target.value){range=e.target.value;reports()}}
 $('[name=scope]').onchange=e=>{scope=e.target.value;reports()}
}
function recordTools(){
 if(!['groups','sessions','courses','internships','engagements','events','signups','resources','udemy','requests','staff','people','learning'].includes(page))return
 const entries=all('main .entry')
 if(!entries.length&&page!=='people')return
 const exportable=data.role==='National'||data.role==='County'&&['people','groups','sessions','learning','courses','internships','engagements','udemy'].includes(page)||data.role==='Church'&&page==='people'
 const box=document.createElement('div')
 box.className='actions'
 box.innerHTML=(page==='people'?'':input('findRecords','Filter records','search','',false))+(exportable?btn('Export visible rows','rows','','btn line'):'')
 const parent=page==='people'?$('#roster'):entries[0].closest('.card')
 if(!parent)return
 parent.before(box)
 if(page!=='people')box.querySelector('input').oninput=e=>{
  for(const el of entries)el.hidden=!el.querySelector('div').textContent.toLowerCase().includes(e.target.value.trim().toLowerCase())
 }
 if(exportable)box.querySelector('button').onclick=event=>{
  event.stopPropagation()
  const rows=all('main .entry:not([hidden])').filter(el=>!el.closest('details:not([open])')).map(el=>{
   const obj=JSON.parse(el.dataset.export||'{}')
   const out={label:el.querySelector('b')?.textContent||'',description:el.querySelector('small')?.textContent||''}
   for(const [k,v] of Object.entries(obj)){
    if(['reference','version','email_hash','auth_user'].includes(k))continue
    if(v&&typeof v==='object'){for(const [field,value] of Object.entries(v))out[k+'.'+field]=value}
    else out[k]=v
   }
   return out
  })
  if(!rows.length)return msg('No matching records.')
  const columns=[...new Set(rows.flatMap(r=>Object.keys(r)))]
  download([columns,...rows.map(r=>columns.map(c=>r[c]??''))],page)
 }
}
function download(rows=csv,label=range){
 const safe=value=>{let s=String(value);if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download='Catalyze-'+label+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
const screens={home,learn,guest,join,checkin,login,request,dashboard,people,sessions,attendance,learning,events:sessions,courses:programme,engagements:programme,internships:programme,resources:programme,udemy:requests,signups:requests,reports,groups,requests,staff}
let epoch=0
async function render(){
 const id=++epoch
 const parts=location.hash.slice(1).split('/')
 page=Object.hasOwn(screens,parts[0])?parts[0]:'home';tab=parts[1]||''
 if(['learning','attendance'].includes(page))tab=Number(tab)||0
 main.innerHTML='<p>Loading…</p>'
 try{
  if(routes[page]){
   const x=await api('overview')
   if(id!==epoch)return
   hydrate(x)
   if(!permitted(page)){location.hash='dashboard';return}
  }else if(page!=='login'){
   const x=await api('public')
   if(id!==epoch)return
   site={...x,events:x.events||[],resources:x.resources||[]}
  }
  shell();screens[page]();if(routes[page])recordTools();main.focus({preventScroll:true});window.scrollTo(0,0)
 }catch(e){if(id===epoch){shell();main.innerHTML=`<div class="card">${esc(e.message)} <div class="actions">${btn('Retry','refresh')}${link('home','Home','btn line')}</div></div>`}}
}
function success(name,text,code='',extra=''){
 main.innerHTML=`<div class="stack card narrow">${title(name,esc(text))}${code?`<code class="receipt">${esc(code)}</code>`:''}<div class="actions">${extra}${link('home','Home','btn line')}</div></div>`
 window.scrollTo(0,0)
}
async function task(b,fn){
 if(busy)return
 busy=true
 const label=b.textContent;b.disabled=true;b.textContent='Working…'
 try{await fn()}catch(e){msg(e.message,true)}finally{busy=false;b.disabled=false;b.textContent=label}
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target,d=Object.fromEntries(new FormData(f)),op=f.dataset.op
 for(const key of Object.keys(d))if(key.startsWith('x_')){d.extra??={};d.extra[key.slice(2)]=d[key];delete d[key]}
 if(data){
  const current=op==='profile'?data.people.find(x=>x.id==d.person):op==='group'?data.units.find(x=>x.id==d.unit):
   op==='session'?data.sessions.find(x=>x.id==d.session):op==='monthly'?data.monthly.find(x=>x.unit==d.unit&&x.period===d.day):
   ['correct','note'].includes(op)?data.notes.find(x=>x.id==d.id):null
  if(current?.version)d.version=current.version
 }
 if(op==='group'&&d.parent&&data.units.find(u=>u.id==d.unit)?.parent!=d.parent&&!confirm('Move this group and its members to the new parent? Staff visibility may change.'))return
 if(op==='join'){d.minor=!!d.minor;d.consent=!!d.consent;d.consent_by=d.minor?'guardian':'self'}
 task(f.querySelector('button'),async()=>{
  const result=await api(op,d)
  if(op==='activate'){success('Check your inbox','For an eligible new account, open the verification email and confirm. Then return here to sign in, even if the redirect page cannot open. If nothing arrives, check with the administrator.','',link('login','Sign in'));return}
  if(op==='login'){hydrate(result);scope='';location.hash='dashboard';return}
  if(op==='join'){
   success(result.already?'Already registered':'Registration received',result.already?'No duplicate created. Use your original receipt.':d.eventOnly?'Keep this reference and your phone number for event check-in. No membership was created.':'Save this reference and the phone number for check-in after approval.',result.reference,link('checkin','Event check-in'))
   if(result.reference){
    const line=document.createElement('p')
    line.textContent='Sample phone · '+d.phone
    $('.receipt').after(line)
   }
   return
  }
  if(op==='self'){success(result.already?'Already checked in':'Checked in','Your attendance has been recorded.');return}
  if(op==='request'){success('Request received','A coordinator can review the sample request.');return}
  if(op==='staff'){success('Access reserved','The approved user can now activate their account from Staff sign in. No invitation was sent.','',btn('Return to staff','refresh'));return}
  msg('Saved')
  if(tab&&['profile','group','session','note'].includes(op)&&page!=='learning')location.hash=page
  else await render()
 })
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b)return
 const {act,id}=b.dataset
 if(act==='refresh')return discard()&&render()
 if(act==='print')return window.print()
 if(act==='export')return download()
 if(act==='all'){
  const targets=all('[data-search]:not([hidden]) select').filter(x=>!x.value&&!x.disabled)
  if(!targets.length)return msg('No unmarked participants in this view.')
  if(targets.length+changes().length>300)return msg('Filter the list to 300 changes or fewer.',true)
  if(!confirm('Set '+targets.length+' visible unmarked participants to present? Review before saving.'))return
  for(const el of targets)el.value='true'
  targets[0].onchange();return
 }
 task(b,async()=>{
  if(act==='logout'){await api('logout');clearStaff();return}
  if(['revoke','deny','decline','endLicence'].includes(act)&&!confirm('Confirm this change in the test workspace?'))return
  if(['archive','restore','guestMark'].includes(act)){
   if(changes().length)return msg('Save the attendance edits first.',true)
   if(!confirm(({archive:'Archive this record?',restore:'Restore this record?',guestMark:'Check in this guest?'})[act]))return
   if(act==='guestMark')await api('guestMark',{id})
   else await api('archive',{id,version:data.notes.find(n=>n.id==id).version,archived:act==='archive'})
  }else if(act==='save'){
   if(changes().some(x=>!x.value))return msg('Select present or absent before saving a note.',true)
   const marks=changes().map(x=>({person:Number(x.dataset.person),present:x.value==='true',note:x.closest('[data-search]').querySelector('input').value}))
   if(!marks.length)return msg('No changes to save.')
   if(marks.length>300)return msg('Save up to 300 changes at once.',true)
   const n=marks.filter(m=>m.present).length
   const hidden=changes().filter(el=>el.closest('[data-search]').hidden).length
   if(hidden){$('[name=view]').value='edited';$('[name=search]').value='';$('[name=view]').onchange();return msg('All edits are now visible. Review them before saving.')}
   if(JSON.stringify(marks).length>40000)return msg('Save fewer attendance notes at once.',true)
   if(!confirm('Save '+n+' present and '+(marks.length-n)+' absent for '+data.sessions.find(s=>s.id==id).title+'?'))return
   for(const el of all('[data-person],[data-search] input,[name=session],[data-act=all]'))el.disabled=true
   try{await api('mark',{session:id,marks})}finally{for(const el of all('[data-person],[data-search] input,[name=session],[data-act=all]'))el.disabled=false}
  }else if(act==='approve'||act==='decline')await api('review',{person:id,status:act==='approve'?'Active':'Declined'})
  else if(act==='toggle')await api('toggle',{session:id})
  else if(['revoke','endLicence'].includes(act))await api(act,{id})
  else await api('decide',{id,state:act==='deny'?'Declined':'Approved',commitment:act==='received'?'Received':act==='waived'?'Waived':''})
  msg('Saved');await render()
 })
})
window.addEventListener('beforeunload',e=>{if(changes().length){e.preventDefault();e.returnValue=''}})
window.addEventListener('hashchange',e=>{
 if(changes().length&&data&&!discard()){history.replaceState(null,'',e.oldURL);return}
 render()
})
render()
