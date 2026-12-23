'use strict';
(() => {
const KEY = 'partiu-vivi-viagens-v1';
const $ = s => document.querySelector(s);
const main = $('#main'), modal = $('#modal'), form = $('#modal-form');
const categories = [
 ['Hospedagem','🏨','#8f79d4'],['Passagens','✈️','#8f79d4'],['Ônibus','🚌','#5c9fc5'],['Uber / Táxi','🚕','#e8aa46'],
 ['Alimentação','🍽️','#fa927a'],['Lanches','🥪','#e9a435'],['Doces','🍨','#eb8cb1'],['Passeios','🏝️','#64bcac'],
 ['Roupas','👚','#b18bd5'],['Lembrancinhas','🎁','#d884a3'],['Compras / Besteirinhas','🛍️','#a18bd0'],
 ['Emergências','🩹','#ea806d'],['Outros','💳','#92a0b2']
];
const activityTypes = ['Chegada / Saída','Praia / Natureza','Passeio','Cultura','Comida','Compras','Transporte','Descanso','Outros'];
const presets = [
 {title:'Chegar e fazer check-in',type:'Chegada / Saída',description:'Conferir o endereço, deixar as malas e descansar.'},
 {title:'Explorar a região a pé',type:'Passeio',description:'Conhecer o bairro, localizar mercados e pontos de ônibus.'},
 {title:'Visitar a praia',type:'Praia / Natureza',description:'Levar água, protetor solar e conferir as condições locais.'},
 {title:'Almoçar em um restaurante local',type:'Comida',description:'Pesquisar opções e aproveitar a culinária da região.'},
 {title:'Conhecer o centro histórico',type:'Cultura',description:'Visitar praças, construções históricas e espaços culturais.'},
 {title:'Comprar lembrancinhas',type:'Compras',description:'Conferir preços de artesanato e produtos da região.'},
 {title:'Ver o pôr do sol',type:'Passeio',description:'Escolher um local e planejar o deslocamento de volta.'},
 {title:'Descanso e tempo livre',type:'Descanso',description:'Reservar tempo para relaxar ou improvisar.'},
 {title:'Fazer check-out e organizar a volta',type:'Chegada / Saída',description:'Conferir documentos, malas, horários e transporte.'}
];
const uid = () => globalThis.crypto?.randomUUID?.() || (Date.now().toString(36)+Math.random().toString(36).slice(2));
const iso = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today = () => iso(new Date());
const date = s => new Date(s+'T12:00:00');
const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(+date(s)) && iso(date(s))===s;
const addDays = (s,n) => {const d=date(s);d.setDate(d.getDate()+n);return iso(d)};
const elapsed = (a,b) => Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000);
const allDays = t => Array.from({length:elapsed(t.start,t.end)+1},(_,i)=>addDays(t.start,i));
const fmt = (s,opts={day:'2-digit',month:'short'}) => validDate(s)?date(s).toLocaleDateString('pt-BR',opts).replace(/\./g,''):'—';
const fullDate = s => fmt(s,{day:'2-digit',month:'long',year:'numeric'});
const money = v => Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const cents = x => Math.round(Number(x)*100);
const sum = list => list.reduce((s,x)=>s+cents(x.amount),0)/100;
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeURL = s => {try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
const cat = name => categories.find(c=>c[0]===name)||categories[categories.length-1];
const emptyTrip = (name,start,end,budget=0,notes='') => ({id:uid(),name,start,end,budget,notes,destinations:[],activities:[],expenses:[],payments:[],diary:{}});
const initial = () => ({version:1,activeId:null,trips:[]});
let state = initial(), storageError = false;
try {let raw=localStorage.getItem(KEY);if(raw)state=validateBackup(JSON.parse(raw));} catch(e){storageError=true; console.warn('Dados locais indisponíveis:',e);}
let page='home', selectedDate='', financeTab='expenses', filters={day:'',category:'',status:''}, submitHandler=null, toastTimer;
const trip = () => state.trips.find(t=>t.id===state.activeId)||null;
const dayOf = t => {
 if(!selectedDate||selectedDate<t.start||selectedDate>t.end)selectedDate=today()>=t.start&&today()<=t.end?today():t.start;
 return selectedDate;
};
function toast(message){
 const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200);
}
function persist(){
 try{localStorage.setItem(KEY,JSON.stringify(state));storageError=false;}
 catch(e){storageError=true;toast('Não foi possível salvar no dispositivo. Exporte uma cópia em Configurações.');}
}
function save(message){persist();render();if(message&&!storageError)toast(message);}
function btn(label,action,cls='button ghost',attrs=''){return `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;}
const idAttr = id => `data-id="${esc(id)}"`;
const card = html => `<div class="card">${html}</div>`;
const section = (title,html,action='') => `<section class="section"><div class="section-head"><h2>${title}</h2>${action}</div>${html}</section>`;
const empty = (icon,title,desc,actions='') => `<div class="empty"><span class="empty-icon" aria-hidden="true">${icon}</span><h3>${title}</h3><p>${desc}</p>${actions?'<div class="action-row">'+actions+'</div>':''}</div>`;
const progress = pct => `<div class="progress" role="progressbar" aria-label="Progresso" aria-valuenow="${Math.min(100,Math.max(0,Math.round(pct)))}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.min(100,Math.max(0,pct))}%"></span></div>`;
const stat = (tone,icon,value,label) => `<div class="stat tone-${tone}"><span class="stat-icon" aria-hidden="true">${icon}</span><strong>${value}</strong><small>${label}</small></div>`;
const head = (title,desc,actions='') => `<div class="page-head"><div><h1>${title}</h1><p>${desc}</p></div>${actions?'<div class="action-row">'+actions+'</div>':''}</div>`;
const dateRange = t => `${fmt(t.start)} – ${fmt(t.end,{day:'2-digit',month:'short',year:'numeric'})}`;
const destinationsOn = (t,d) => t.destinations.filter(x=>x.start<=d&&x.end>=d).map(x=>x.name).join(' / ');
const completed = list => list.filter(x=>x.done).length;
const actualItems = t => [...t.expenses.map(x=>({...x,source:'expense'})),...t.payments.filter(x=>x.paid).map(x=>({...x,date:x.paidOn,source:'payment'}))];
const totals = t => {const paid=sum(actualItems(t)),open=sum(t.payments.filter(x=>!x.paid));return {paid,open,projected:Math.round((paid+open)*100)/100}};
const dailyItems = (t,d) => actualItems(t).filter(x=>x.date===d);
const statusOf = x => x.paid?['Pago','good']:x.due<today()?['Vencido','bad']:x.due===today()?['Vence hoje','warn']:['A pagar','neutral'];
const sortedActivities = list => [...list].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
function updateSelectors(){
 const options = state.trips.length?state.trips.map(t=>`<option value="${esc(t.id)}" ${t.id===state.activeId?'selected':''}>${esc(t.name)}</option>`).join(''):'<option value="">Sem viagem</option>';
 for(const sel of [$('#trip-select'),$('#mobile-trip')]){sel.innerHTML=options;sel.disabled=!state.trips.length;}
 $('#save-state').textContent=storageError?'⚠ Dados não salvos':'● Dados neste dispositivo';
 document.querySelectorAll('[data-page]').forEach(el=>{let active=el.dataset.page===page;el.classList.toggle('active',active);if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
}
function render(){
 updateSelectors();
 const t=trip();
 if(page==='settings'){renderSettings();return;}
 if(!t){main.innerHTML=`<div class="hero"><div class="hero-inner"><div class="eyebrow">Seu próximo destino começa aqui</div><h1>Vamos viajar?</h1><p>Planeje a viagem do seu jeito e guarde cada lembrança.</p>${btn('＋ Criar minha viagem','new-trip','button hero-btn')}</div><div class="hero-art" aria-hidden="true"><span>✨</span>🧳</div></div>${section('Comece sua aventura',empty('🌎','Tudo pronto para decolar','Crie uma viagem com as datas e os destinos ou experimente uma demonstração com dados fictícios.',btn('Experimentar exemplo','demo','button ghost')))}`;return;}
 if(page==='home')renderHome(t);
 if(page==='route')renderRoute(t);
 if(page==='money')renderMoney(t);
 if(page==='diary')renderDiary(t);
 const activeDay = main.querySelector('.day-tab.active');
 if(activeDay){const parent=activeDay.parentElement;parent.scrollLeft=Math.max(0,activeDay.offsetLeft-parent.offsetLeft-parent.clientWidth/2+activeDay.clientWidth/2);}
}
function navigate(next){
 page=next;render();window.scrollTo({top:0,behavior:'instant'});
}
function renderHome(t){
 const a=totals(t),total=t.activities.length,done=completed(t.activities),count=allDays(t).length;
 const next=t.payments.filter(x=>!x.paid).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3);
 let countdown=elapsed(today(),t.start),status=countdown>0?`Faltam ${countdown} dia${countdown===1?'':'s'}!`:today()>t.end?'Viagem concluída':'A viagem está acontecendo!';
 const dests=t.destinations.slice().sort((a,b)=>a.start.localeCompare(b.start)).map(x=>`<div class="card destination"><div class="emoji-box" aria-hidden="true">📍</div><div class="grow"><h3>${esc(x.name)}</h3><p class="muted">${dateRange(x)} · ${elapsed(x.start,x.end)+1} dia(s)</p>${x.notes?`<p class="note">${esc(x.notes)}</p>`:''}</div><div class="item-actions">${btn('Editar','edit-destination','',idAttr(x.id))}${btn('Excluir','delete-destination','',idAttr(x.id))}</div></div>`).join('');
 const budget=t.budget>0?card(`<div class="split"><h3>Orçamento da viagem</h3><span class="chip ${a.projected>t.budget?'bad':'good'}">${a.projected>t.budget?'Acima do orçamento':'Dentro do orçamento'}</span></div><p class="money-total" style="margin-top:10px">${money(a.projected)} <small>de ${money(t.budget)}</small></p>${progress(a.projected/t.budget*100)}<p class="note">${a.projected>t.budget?'Excedente previsto: '+money(a.projected-t.budget):'Saldo previsto: '+money(t.budget-a.projected)} · Inclui despesas registradas e compromissos em aberto.</p>`):card(`<div class="split"><div><h3>Defina um orçamento</h3><p class="note">Acompanhe quanto ainda pode gastar.</p></div>${btn('Definir','edit-trip')}</div>`);
 main.innerHTML=`<div class="hero"><div class="hero-inner"><div class="eyebrow">${esc(status)}</div><h1>${esc(t.name)}</h1><p>📅 ${dateRange(t)} · ${count} dia(s)</p>${btn('Editar viagem','edit-trip','button hero-btn')}</div><div class="hero-art" aria-hidden="true"><span>✦　✧</span>🧳</div></div>
 <div class="grid stats">${stat('mint','💸',money(a.paid),'Já pago / gasto')}${stat('yellow','📆',money(a.open),'A pagar')}${stat('pink','🗓️',count,'Dias de viagem')}${stat('purple','✅',done+'/'+total,'Atividades feitas')}</div>
 ${section('Meu orçamento',budget)}
 ${section('Destinos',dests?`<div class="grid two">${dests}</div>`:empty('📍','Para onde vamos?','Adicione um ou mais destinos e as datas em cada lugar.'),btn('＋ Destino','new-destination','button primary'))}
 ${section('Seu roteiro',card(`<div class="split"><div><h3>${done} de ${total} atividades realizadas</h3><p class="note">Organize os dias como preferir.</p></div><button class="button primary" data-page="route">Abrir roteiro</button></div>${progress(total?done/total*100:0)}`))}
 ${section('Próximos pagamentos',next.length?`<div class="grid">${next.map(paymentEntry).join('')}</div>`:empty('🎉','Nenhum pagamento em aberto','Os novos compromissos aparecerão aqui.'),btn('＋ Pagamento','new-payment','button primary'))}
 ${t.notes?section('Informações da viagem',card(`<p class="notes-display">${esc(t.notes)}</p>`)):''}`;
}
function daySelector(t,d){
 return `<div class="day-scroll" aria-label="Dias da viagem">${allDays(t).map((x,i)=>{const l=t.activities.filter(a=>a.date===x);return `<button class="day-tab ${d===x?'active':''}" data-action="day" data-date="${x}" aria-pressed="${d===x}"><small>${fmt(x,{weekday:'short'})}</small><strong>Dia ${i+1}</strong><small>${fmt(x,{day:'2-digit',month:'2-digit'})}</small><small>${completed(l)}/${l.length} ✓</small></button>`}).join('')}</div>`;
}
function dayHeader(t,d){
 let a=t.activities.filter(x=>x.date===d),dest=destinationsOn(t,d);
 return `<div class="day-header"><div class="split"><div><h2>Dia ${elapsed(t.start,d)+1} · ${fmt(d,{weekday:'long'})}</h2><p class="muted">${fullDate(d)}${dest?' · '+esc(dest):''}</p></div><span class="chip good">${completed(a)}/${a.length} feitas</span></div>${progress(a.length?completed(a)/a.length*100:0)}</div>`;
}
function activityCard(x){
 const url=safeURL(x.link);
 return `<article class="card item ${x.done?'done':''}"><button class="check" data-action="toggle-activity" ${idAttr(x.id)} aria-pressed="${x.done}" aria-label="${x.done?'Desmarcar':'Concluir'} ${esc(x.title)}">${x.done?'✓':''}</button><div class="grow item-details"><h3>${esc(x.title)}</h3><div class="item-meta"><span class="chip">${esc(x.type)}</span>${x.time?`<span class="chip neutral">🕒 ${esc(x.time)}</span>`:''}</div>${x.description?`<p>${esc(x.description)}</p>`:''}${x.location?`<p>📍 ${esc(x.location)}</p>`:''}${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">↗ Abrir link do local</a>`:''}</div><div class="item-actions">${btn('Editar','edit-activity','',idAttr(x.id))}${btn('Excluir','delete-activity','',idAttr(x.id))}</div></article>`;
}
function renderRoute(t){
 const d=dayOf(t),list=sortedActivities(t.activities.filter(a=>a.date===d)),spent=dailyItems(t,d);
 main.innerHTML=head('Meu roteiro','Escolha um dia e monte sua programação.')+daySelector(t,d)+dayHeader(t,d)+`<div class="action-row">${btn('＋ Criar atividade','new-activity','button primary')}${btn('📚 Usar cartões prontos','catalog')}</div>${section('Atividades do dia',list.length?`<div class="grid">${list.map(activityCard).join('')}</div>`:empty('🗺️','Um dia cheio de possibilidades','Crie cartões com descrição, horário, local e links. Marque cada atividade quando fizer.'))}${section('Gastos deste dia',card(`<div class="split"><div><p class="money-total">${money(sum(spent))}</p><small>${spent.length} lançamento(s) pago(s)</small></div>${btn('＋ Gasto','new-expense-day','button primary')}</div><button class="link-button" data-page="diary">Ver resumo e memórias do dia</button>`))}`;
}
const categoryOptions = current => categories.map(c=>`<option ${c[0]===current?'selected':''} value="${esc(c[0])}">${c[1]} ${esc(c[0])}</option>`).join('');
function expenseEntry(x){
 const c=cat(x.category);
 return `<article class="card entry"><div class="emoji-box" style="background:${c[2]}35" aria-hidden="true">${c[1]}</div><div class="grow"><h3>${esc(x.title)}</h3><div class="details">${esc(x.category)} · ${fmt(x.date)}${x.source==='payment'?' · Pagamento':''}</div>${x.notes?`<p class="note">${esc(x.notes)}</p>`:''}</div><div class="entry-right"><span class="amount">${money(x.amount)}</span><div class="item-actions">${x.source==='payment'?btn('Editar','edit-payment','',idAttr(x.id)):btn('Editar','edit-expense','',idAttr(x.id))+btn('Excluir','delete-expense','',idAttr(x.id))}</div></div></article>`;
}
function paymentEntry(x){
 const c=cat(x.category),st=statusOf(x);
 return `<article class="card entry"><div class="emoji-box" style="background:${c[2]}35" aria-hidden="true">${c[1]}</div><div class="grow"><h3>${esc(x.title)}</h3><div class="details">${esc(x.category)} · Vencimento: ${fmt(x.due,{day:'2-digit',month:'2-digit',year:'numeric'})}</div>${x.paid?`<div class="details">Pago em ${fmt(x.paidOn,{day:'2-digit',month:'2-digit',year:'numeric'})}</div>`:''}${x.notes?`<p class="note">${esc(x.notes)}</p>`:''}</div><div class="entry-right"><span class="amount">${money(x.amount)}</span><span class="chip ${st[1]}">${st[0]}</span><div class="item-actions">${!x.paid?btn('Dar baixa','pay','',idAttr(x.id)):''}${btn('Editar','edit-payment','',idAttr(x.id))}${btn('Excluir','delete-payment','',idAttr(x.id))}</div></div></article>`;
}
function breakdown(items){
 const vals=categories.map(c=>({c,total:sum(items.filter(x=>x.category===c[0]))})).filter(x=>x.total>0).sort((a,b)=>b.total-a.total);
 let total=sum(items);
 return vals.length?vals.map(x=>`<div class="cat-row" style="--cat:${x.c[2]}"><span>${x.c[1]} ${esc(x.c[0])}</span><strong>${money(x.total)}</strong>${progress(x.total/total*100)}</div>`).join(''):'<p class="muted">Nenhum valor pago registrado.</p>';
}
function renderMoney(t){
 const a=totals(t),overdue=t.payments.filter(x=>!x.paid&&x.due<today()).length;
 const items=actualItems(t);
 let list=financeTab==='expenses'?[...t.expenses].map(x=>({...x,source:'expense'})):financeTab==='payments'?[...t.payments]:items;
 list=list.filter(x=>(!filters.category||x.category===filters.category)&&(!filters.day||(financeTab==='payments'?x.due:x.date)===filters.day)&&(!filters.status||financeTab!=='payments'||(filters.status==='paid'&&x.paid)||(filters.status==='open'&&!x.paid)||(filters.status==='late'&&!x.paid&&x.due<today())));
 list.sort((x,y)=>financeTab==='payments'?x.due.localeCompare(y.due):y.date.localeCompare(x.date));
 main.innerHTML=head('Meu dinheiro','Planeje, pague e saiba para onde foi cada real.',btn('＋ Gasto','new-expense','button primary')+btn('＋ Pagamento','new-payment'))+
 `<div class="grid stats">${stat('mint','💸',money(a.paid),'Total pago')}${stat('yellow','⏳',money(a.open),'Falta pagar')}${stat('purple','📊',money(a.projected),'Custo previsto')}${stat('pink','🔔',overdue,'Vencidos')}</div>
 ${t.budget?section('Orçamento',card(`<div class="split"><h3>${money(t.budget)}</h3><span class="chip ${a.projected>t.budget?'bad':'good'}">${a.projected>t.budget?'Excedente':'Saldo'}: ${money(Math.abs(t.budget-a.projected))}</span></div>${progress(a.projected/t.budget*100)}`)):''}
 ${section('Gastos pagos por categoria',card(breakdown(items)))}
 <div class="segment" aria-label="Tipo de lançamento"><button data-action="finance-tab" data-value="expenses" class="${financeTab==='expenses'?'active':''}">Despesas</button><button data-action="finance-tab" data-value="payments" class="${financeTab==='payments'?'active':''}">Pagamentos</button><button data-action="finance-tab" data-value="all" class="${financeTab==='all'?'active':''}">Todos pagos</button></div>
 <div class="filter-row"><label>${financeTab==='payments'?'Vencimento':'Data'}<input type="date" id="filter-day" value="${esc(filters.day)}"></label><label>Categoria<select id="filter-category"><option value="">Todas</option>${categoryOptions(filters.category)}</select></label>${financeTab==='payments'?`<label>Situação<select id="filter-status"><option value="">Todas</option>${[['paid','Pagos'],['open','Em aberto'],['late','Vencidos']].map(x=>`<option value="${x[0]}" ${x[0]===filters.status?'selected':''}>${x[1]}</option>`).join('')}</select></label>`:''}${btn('Limpar filtros','clear-filters')}</div>
 <div class="split" style="margin-bottom:10px"><small>${list.length} lançamento(s)</small><strong>${money(sum(list))}</strong></div>
 <div class="grid">${list.length?list.map(financeTab==='payments'?paymentEntry:expenseEntry).join(''):empty('💳','Nenhum lançamento encontrado','Adicione uma despesa, um pagamento ou altere os filtros.')}</div>
 <p class="notice section">Use <strong>Despesas</strong> para gastos avulsos e <strong>Pagamentos</strong> para contas e parcelas com vencimento. Ao dar baixa, o pagamento entra automaticamente no total pago e no diário da data de pagamento. Não cadastre esse mesmo valor como despesa.</p>`;
}
function renderDiary(t){
 const d=dayOf(t),acts=sortedActivities(t.activities.filter(x=>x.date===d)),done=acts.filter(x=>x.done),items=dailyItems(t,d).sort((a,b)=>a.title.localeCompare(b.title));
 const note=t.diary[d]||'';
 main.innerHTML=head('Meu diário','Relembre cada dia e veja quanto gastou.')+daySelector(t,d)+dayHeader(t,d)+
 `<div class="grid stats">${stat('mint','💸',money(sum(items)),'Gasto no dia')}${stat('pink','🛍️',items.length,'Lançamentos pagos')}${stat('purple','✅',done.length+'/'+acts.length,'Atividades feitas')}${stat('yellow','🍽️',money(sum(items.filter(x=>['Alimentação','Lanches','Doces'].includes(x.category)))),'Comida, lanches e doces')}</div>
 ${section('Onde gastei',card(breakdown(items)),btn('＋ Gasto','new-expense-day','button primary'))}
 ${section('Compras e despesas',items.length?`<div class="grid">${items.map(expenseEntry).join('')}</div>`:empty('🛍️','Nenhum gasto neste dia','Registre as compras, lanches, transportes e passeios que pagou.'))}
 ${section('Como foi a programação',acts.length?card(acts.map(x=>`<div class="summary-line"><span>${x.done?'✅':'⬜'} ${esc(x.title)}</span><span class="chip ${x.done?'good':'neutral'}">${x.done?'Feita':'Pendente'}</span></div>`).join('')):empty('🗺️','Sem programação cadastrada','Adicione suas atividades no roteiro.'),'<button class="button ghost" data-page="route">Abrir roteiro</button>')}
 ${section('Memórias do dia',card(`<p class="notes-display">${note?esc(note):'Como foi seu dia? Registre curiosidades, coisas que comprou, o que valeu a pena e o que faria diferente.'}</p><div class="action-row" style="margin-top:14px">${btn(note?'Editar memória':'Escrever memória','edit-diary','button primary')}</div>`))}`;
}
function renderSettings(){
 main.innerHTML=head('Configurações','Seus dados, suas viagens, seu dispositivo.')+`<div class="grid settings-grid">
 ${card(`<h2>💾 Backup</h2><p class="muted">Guarde uma cópia JSON de todas as viagens e restaure em outro aparelho quando quiser.</p>${btn('Exportar backup','export','button primary')}${btn('Importar backup','import')}<p class="note">Importar substitui todas as viagens atuais após confirmação.</p>`)}
 ${card(`<h2>📱 Tela inicial</h2><p class="muted">No Chrome/Android, abra o menu ⋮ e escolha Instalar app ou Adicionar à tela inicial. No Safari/iPhone, toque em Compartilhar e Adicionar à Tela de Início.</p><p class="note">Use o endereço HTTPS publicado no GitHub Pages. Após a primeira abertura online, o app pode funcionar offline.</p>${installPrompt?btn('Instalar Partiu!','install','button primary'):''}`)}
 ${card(`<h2>🧳 Gerenciar viagens</h2>${state.trips.length?state.trips.map(t=>`<div class="summary-line" style="width:100%"><div class="grow"><strong>${esc(t.name)}</strong><p class="note">${dateRange(t)}</p></div><div class="item-actions">${btn('Abrir','open-trip','',idAttr(t.id))}${btn('Excluir','delete-trip','',idAttr(t.id))}</div></div>`).join(''):'<p class="muted">Nenhuma viagem cadastrada.</p>'}${btn('＋ Nova viagem','new-trip','button primary')}`)}
 ${card(`<h2>🔒 Privacidade</h2><p class="muted">Os registros ficam no navegador deste dispositivo. Não há conta, servidor nem sincronização automática de dados.</p><p class="notice">Se apagar os dados do navegador ou mudar de aparelho, poderá perder os registros. Exporte backups regularmente.</p>`)}
 ${card(`<h2>💜 Sobre o Partiu!</h2><p>Criado por <strong>Vivi Gomes com GPT</strong>.</p><small>Organizador de viagens · Versão 1.0</small>`)}
 </div>`;
}
// Formulários reutilizáveis
function open(title,body,handler,submit='Salvar'){
 $('#modal-title').textContent=title;$('#modal-body').innerHTML=body;$('#modal-submit').textContent=submit;$('#modal-error').textContent='';
 submitHandler=handler;modal.showModal();
}
function close(){if(modal.open)modal.close();submitHandler=null;}
form.addEventListener('submit',e=>{e.preventDefault();if(!submitHandler)return;try{const f=new FormData(form);submitHandler(f);close();}catch(err){$('#modal-error').textContent=err.message||'Não foi possível salvar.';}});
function field(name,label,v='',type='text',attrs=''){
 return `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(v)}" ${attrs}></label>`;
}
function area(name,label,v='',attrs=''){return `<label class="field">${label}<textarea name="${name}" rows="4" ${attrs}>${esc(v)}</textarea></label>`;}
function select(name,label,options){return `<label class="field">${label}<select name="${name}">${options}</select></label>`;}
const get = (f,n) => String(f.get(n)||'').trim();
function requireText(f,n){let v=get(f,n);if(!v)throw Error('Preencha o campo obrigatório.');return v;}
function amountValue(f,n,optional=false){let v=get(f,n);if(optional&&!v)return 0;let a=Number(v);if(!v||!Number.isFinite(a)||(optional?a<0:a<=0)||a>100000000)throw Error('Informe um valor válido.');return Math.round(a*100)/100;}
function requireDate(f,n){let d=get(f,n);if(!validDate(d))throw Error('Informe uma data válida.');return d;}
function dateLimits(t){return `min="${t.start}" max="${t.end}" required`;}
function tripForm(t=null){
 open(t?'Editar viagem':'Nova viagem',
 field('name','Nome da viagem',t?.name,'text','required maxlength="100" placeholder="Ex.: Férias no Nordeste"')+
 `<div class="form-grid">${field('start','Data da ida',t?.start||today(),'date','required')}${field('end','Data da volta',t?.end||addDays(today(),3),'date','required')}</div>`+
 field('budget','Orçamento total planejado (R$)',t?.budget||'','number','min="0" step="0.01" max="100000000" placeholder="Opcional"')+
 area('notes','Informações da viagem (opcional)',t?.notes,'maxlength="3000" placeholder="Voos, reservas, hospedagem, endereços..."'),
 f=>{
 const name=requireText(f,'name'),start=requireDate(f,'start'),end=requireDate(f,'end'),budget=amountValue(f,'budget',true),notes=get(f,'notes');
 if(end<start||elapsed(start,end)>729)throw Error('Escolha um intervalo de 1 a 730 dias, com a volta na data da ida ou depois.');
 if(t&&(t.destinations.some(x=>x.start<start||x.end>end)||t.activities.some(x=>x.date<start||x.date>end)||Object.keys(t.diary).some(d=>d<start||d>end)))throw Error('Existem destinos, atividades ou memórias fora das novas datas. Edite esses registros antes de encurtar a viagem.');
 if(t)Object.assign(t,{name,start,end,budget,notes});else{const newT=emptyTrip(name,start,end,budget,notes);state.trips.push(newT);state.activeId=newT.id;}
 selectedDate='';filters={day:'',category:'',status:''};page='home';save(t?'Viagem atualizada!':'Viagem criada!');
 });
}
function destinationForm(t,x=null){
 open(x?'Editar destino':'Adicionar destino',field('name','Cidade / destino',x?.name,'text','required maxlength="100" placeholder="Ex.: Natal, RN"')+
 `<div class="form-grid">${field('start','Chegada ao destino',x?.start||dayOf(t),'date',dateLimits(t))}${field('end','Saída do destino',x?.end||t.end,'date',dateLimits(t))}</div>`+area('notes','Informações (opcional)',x?.notes,'maxlength="1000" placeholder="Hospedagem, transporte, endereço..."'),
 f=>{let name=requireText(f,'name'),start=requireDate(f,'start'),end=requireDate(f,'end');if(start<t.start||end>t.end||start>end)throw Error('O intervalo do destino precisa estar dentro das datas da viagem.');const values={name,start,end,notes:get(f,'notes')};if(x)Object.assign(x,values);else t.destinations.push({id:uid(),...values});save('Destino salvo!');});
}
function activityForm(t,x=null){
 open(x?'Editar atividade':'Criar cartão de atividade',
 field('title','O que fazer?',x?.title,'text','required maxlength="150" placeholder="Ex.: Conhecer a Praia de Ponta Negra"')+
 `<div class="form-grid">${field('date','Dia',x?.date||dayOf(t),'date',dateLimits(t))}${field('time','Horário (opcional)',x?.time,'time')}</div>`+
 select('type','Tipo de atividade',activityTypes.map(a=>`<option ${a===(x?.type||'Passeio')?'selected':''}>${esc(a)}</option>`).join(''))+
 area('description','Descrição / o que fazer',x?.description,'maxlength="2000" placeholder="Dicas, como chegar, coisas para conhecer..."')+
 field('location','Local / endereço (opcional)',x?.location,'text','maxlength="250"')+
 field('link','Link do local, mapa ou ingresso (opcional)',x?.link,'url','maxlength="1500" placeholder="https://..."'),
 f=>{let title=requireText(f,'title'),d=requireDate(f,'date'),link=get(f,'link');if(d<t.start||d>t.end)throw Error('Escolha um dia dentro da viagem.');if(link&&!safeURL(link))throw Error('O link precisa começar com http:// ou https://.');const values={title,date:d,time:get(f,'time'),type:get(f,'type'),description:get(f,'description'),location:get(f,'location'),link};if(x)Object.assign(x,values);else t.activities.push({id:uid(),done:false,...values});selectedDate=d;save('Cartão salvo!');});
}
function catalogForm(t){
 let d=dayOf(t);
 const choices=[...presets.map(x=>({...x,label:'Sugestão'})),...t.activities.map(x=>({...x,label:'Seu roteiro · '+fmt(x.date)}))];
 open('Escolher cartões',`<p class="note" style="margin-bottom:12px">Selecione as ideias para o Dia ${elapsed(t.start,d)+1}. Os cartões podem ser editados depois.</p>${choices.map((x,i)=>`<label class="catalog-choice"><input type="checkbox" name="choice" value="${i}"><div><strong>${esc(x.title)}</strong><small>${esc(x.label)} · ${esc(x.description||x.type)}</small></div></label>`).join('')}`,
 f=>{const selected=f.getAll('choice');if(!selected.length)throw Error('Selecione pelo menos um cartão.');for(const i of selected){const x=choices[Number(i)];t.activities.push({id:uid(),date:d,done:false,title:x.title,type:x.type,description:x.description||'',location:x.location||'',link:x.link||'',time:x.time||''});}save('Cartões adicionados!');},'Adicionar selecionados');
}
function expenseForm(t,x=null,day=null){
 open(x?'Editar despesa':'Registrar gasto',
 field('title','O que você comprou ou pagou?',x?.title,'text','required maxlength="150" placeholder="Ex.: Almoço, ônibus, sorvete..."')+
 select('category','Categoria',categoryOptions(x?.category||'Alimentação'))+
 `<div class="form-grid">${field('amount','Valor (R$)',x?.amount,'number','min="0.01" step="0.01" max="100000000" required')}${field('date','Data do gasto',x?.date||day||today(),'date','required')}</div>`+
 area('notes','Detalhes (opcional)',x?.notes,'maxlength="1000" placeholder="Ex.: Duas lembrancinhas e um chaveiro"')+
 '<p class="note">Se este valor já estiver em Pagamentos, dê baixa lá em vez de criar outra despesa.</p>',
 f=>{const values={title:requireText(f,'title'),category:get(f,'category'),amount:amountValue(f,'amount'),date:requireDate(f,'date'),notes:get(f,'notes')};if(x)Object.assign(x,values);else t.expenses.push({id:uid(),...values});save('Gasto registrado!');});
}
function paymentForm(t,x=null,mark=false){
 open(mark?'Dar baixa no pagamento':x?'Editar pagamento':'Novo pagamento',
 field('title','Nome da conta / parcela',x?.title,'text','required maxlength="150" placeholder="Ex.: Hospedagem – parcela 1"')+
 select('category','Categoria',categoryOptions(x?.category||'Hospedagem'))+
 `<div class="form-grid">${field('amount','Valor (R$)',x?.amount,'number','min="0.01" step="0.01" max="100000000" required')}${field('due','Data de vencimento',x?.due||today(),'date','required')}</div>`+
 select('status','Situação',`<option value="open" ${!mark&&!x?.paid?'selected':''}>A pagar</option><option value="paid" ${mark||x?.paid?'selected':''}>Pago</option>`)+
 field('paidOn','Data de pagamento (se pago)',mark?today():x?.paidOn||today(),'date')+
 area('notes','Detalhes (opcional)',x?.notes,'maxlength="1000"'),
 f=>{const paid=get(f,'status')==='paid';const paidOn=paid?requireDate(f,'paidOn'):'';const values={title:requireText(f,'title'),category:get(f,'category'),amount:amountValue(f,'amount'),due:requireDate(f,'due'),paid,paidOn,notes:get(f,'notes')};if(x)Object.assign(x,values);else t.payments.push({id:uid(),...values});save(paid?'Pagamento registrado como pago!':'Pagamento salvo!');});
}
function diaryForm(t){
 const d=dayOf(t);
 open('Memórias do dia '+(elapsed(t.start,d)+1),area('note','Como foi seu dia?',t.diary[d]||'','maxlength="8000" placeholder="O que mais gostou? O que comprou? Alguma dica para a próxima visita?"'),f=>{const note=get(f,'note');if(note)t.diary[d]=note;else delete t.diary[d];save('Memória salva!');});
}
function deleteItem(t,key,id,label){
 const x=t[key].find(x=>x.id===id);if(!x)return;
 if(confirm('Excluir '+label+' "'+(x.title||x.name)+'"?')){t[key]=t[key].filter(x=>x.id!==id);save('Registro excluído.');}
}
function demo(){
 const todayD=today(),start=addDays(todayD,2),end=addDays(start,5),t=emptyTrip('Natal + Pipa (exemplo)',start,end,1800,'Dados fictícios para experimentar o aplicativo. Edite ou exclua esta viagem em Configurações.');
 t.destinations=[{id:uid(),name:'Natal, RN',start,end:addDays(start,2),notes:'Exemplo de destino'},{id:uid(),name:'Pipa, RN',start:addDays(start,3),end,notes:'Exemplo de destino'}];
 t.activities=[{id:uid(),date:start,done:true,title:'Chegar e fazer check-in',type:'Chegada / Saída',description:'Deixar as malas e conhecer os arredores.',time:'10:00',location:'Hospedagem',link:''},{id:uid(),date:start,done:false,title:'Conhecer Ponta Negra',type:'Praia / Natureza',description:'Caminhar pelo calçadão e conhecer a praia.',time:'15:00',location:'Ponta Negra, Natal',link:'https://www.google.com/maps/search/?api=1&query=Ponta+Negra+Natal'}];
 t.expenses=[{id:uid(),title:'Almoço',category:'Alimentação',date:start,amount:35,notes:'Exemplo'},{id:uid(),title:'Ônibus',category:'Ônibus',date:start,amount:5,notes:'Exemplo'}];
 t.payments=[{id:uid(),title:'Hospedagem',category:'Hospedagem',amount:280,due:start,paid:true,paidOn:todayD,notes:'Exemplo'},{id:uid(),title:'Passeio',category:'Passeios',amount:120,due:addDays(start,1),paid:false,paidOn:'',notes:'Exemplo'}];
 state.trips.push(t);state.activeId=t.id;selectedDate=start;page='home';save('Viagem de exemplo criada!');
}
function validateBackup(obj){
 const bad=()=>{throw Error('Arquivo inválido ou incompatível com esta versão do Partiu!.');};
 const str=(s,max=8000)=>typeof s==='string'&&s.length<=max;
 const id=s=>str(s,200)&&s.length>0;
 const num=(n,zero=false)=>typeof n==='number'&&Number.isFinite(n)&&n<=100000000&&(zero?n>=0:n>0);
 const array=(a,limit=20000)=>Array.isArray(a)&&a.length<=limit;
 const unique=a=>new Set(a.map(x=>x.id)).size===a.length;
 if(!obj||obj.version!==1||!array(obj.trips,1000)||!(obj.activeId===null||id(obj.activeId)))bad();
 for(const t of obj.trips){
 if(!t||!id(t.id)||!str(t.name,100)||!t.name.trim()||!validDate(t.start)||!validDate(t.end)||elapsed(t.start,t.end)<0||elapsed(t.start,t.end)>729||!num(t.budget,true)||!str(t.notes,3000)||!array(t.destinations)||!array(t.activities)||!array(t.expenses)||!array(t.payments)||!t.diary||typeof t.diary!=='object'||Array.isArray(t.diary))bad();
 const inside=d=>validDate(d)&&d>=t.start&&d<=t.end;
 const validCategory=c=>categories.some(x=>x[0]===c);
 for(const x of t.destinations)if(!x||!id(x.id)||!str(x.name,100)||!x.name.trim()||!inside(x.start)||!inside(x.end)||x.start>x.end||!str(x.notes,1000))bad();
 for(const x of t.activities)if(!x||!id(x.id)||!str(x.title,150)||!x.title.trim()||!inside(x.date)||typeof x.done!=='boolean'||!str(x.time,5)||(x.time&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(x.time))||!activityTypes.includes(x.type)||!str(x.description,2000)||!str(x.location,250)||!str(x.link,1500)||(x.link&&!safeURL(x.link)))bad();
 for(const x of t.expenses)if(!x||!id(x.id)||!str(x.title,150)||!x.title.trim()||!validCategory(x.category)||!validDate(x.date)||!num(x.amount)||!str(x.notes,1000))bad();
 for(const x of t.payments)if(!x||!id(x.id)||!str(x.title,150)||!x.title.trim()||!validCategory(x.category)||!validDate(x.due)||typeof x.paid!=='boolean'||(x.paid?!validDate(x.paidOn):x.paidOn!=='')||!num(x.amount)||!str(x.notes,1000))bad();
 for(const [d,n] of Object.entries(t.diary))if(!inside(d)||!str(n))bad();
 for(const k of ['destinations','activities','expenses','payments'])if(!unique(t[k]))bad();
 }
 if(!unique(obj.trips))bad();
 if(obj.trips.length&&!obj.trips.some(t=>t.id===obj.activeId))obj.activeId=obj.trips[0].id;
 if(!obj.trips.length)obj.activeId=null;
 return obj;
}
function backup(){
 const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='partiu-backup-'+today()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup preparado.');
}
$('#import-file').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
 if(file.size>10*1024*1024)throw Error('O backup excede 10 MB.');
 const data=validateBackup(JSON.parse(await file.text()));
 if(confirm('Restaurar '+data.trips.length+' viagem(ns) deste arquivo? Todos os dados atuais serão substituídos.')){state=data;selectedDate='';filters={day:'',category:'',status:''};page='home';save('Backup restaurado!');}
 }catch(err){toast(err instanceof SyntaxError?'O arquivo não é um JSON válido.':err.message);}
});
function chooseTrip(id){if(!state.trips.some(t=>t.id===id))return;state.activeId=id;selectedDate='';filters={day:'',category:'',status:''};page='home';save();}
document.addEventListener('change',e=>{
 if(['trip-select','mobile-trip'].includes(e.target.id))chooseTrip(e.target.value);
 if(['filter-day','filter-category','filter-status'].includes(e.target.id)){filters[e.target.id.slice(7)]=e.target.value;render();}
});
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(page==='settings')render();});
window.addEventListener('appinstalled',()=>{installPrompt=null;if(page==='settings')render();});
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.dataset.page){navigate(button.dataset.page);return;}
 const a=button.dataset.action,id=button.dataset.id,t=trip();if(!a)return;
 switch(a){
 case 'close':close();return;
 case 'new-trip':tripForm();return;
 case 'demo':demo();return;
 case 'open-trip':chooseTrip(id);return;
 case 'delete-trip':{let del=state.trips.find(x=>x.id===id);if(del&&confirm('Excluir a viagem "'+del.name+'" e todos os seus registros? Esta ação não pode ser desfeita.')){state.trips=state.trips.filter(x=>x.id!==id);if(state.activeId===id)state.activeId=state.trips[0]?.id||null;selectedDate='';save('Viagem excluída.');}return;}
 case 'export':backup();return;
 case 'import':$('#import-file').click();return;
 case 'install':if(installPrompt){installPrompt.prompt();installPrompt=null;render();}return;
 }
 if(!t)return;
 switch(a){
 case 'edit-trip':tripForm(t);break;
 case 'new-destination':destinationForm(t);break;
 case 'edit-destination':destinationForm(t,t.destinations.find(x=>x.id===id));break;
 case 'delete-destination':deleteItem(t,'destinations',id,'o destino');break;
 case 'day':selectedDate=button.dataset.date;render();break;
 case 'new-activity':activityForm(t);break;
 case 'edit-activity':activityForm(t,t.activities.find(x=>x.id===id));break;
 case 'delete-activity':deleteItem(t,'activities',id,'a atividade');break;
 case 'toggle-activity':{const x=t.activities.find(x=>x.id===id);if(x){x.done=!x.done;save(x.done?'Atividade concluída! 🎉':'Atividade desmarcada.');const updated=Array.from(main.querySelectorAll('[data-action="toggle-activity"]')).find(el=>el.dataset.id===id);updated?.focus({preventScroll:true});}break;}
 case 'catalog':catalogForm(t);break;
 case 'new-expense':expenseForm(t);break;
 case 'new-expense-day':expenseForm(t,null,dayOf(t));break;
 case 'edit-expense':expenseForm(t,t.expenses.find(x=>x.id===id));break;
 case 'delete-expense':deleteItem(t,'expenses',id,'a despesa');break;
 case 'new-payment':paymentForm(t);break;
 case 'edit-payment':paymentForm(t,t.payments.find(x=>x.id===id));break;
 case 'pay':paymentForm(t,t.payments.find(x=>x.id===id),true);break;
 case 'delete-payment':deleteItem(t,'payments',id,'o pagamento');break;
 case 'finance-tab':financeTab=button.dataset.value;filters={day:'',category:'',status:''};render();break;
 case 'clear-filters':filters={day:'',category:'',status:''};render();break;
 case 'edit-diary':diaryForm(t);break;
 }
});
modal.addEventListener('close',()=>{submitHandler=null;});
if(storageError)setTimeout(()=>toast('Não foi possível ler os dados locais. Verifique seu backup.'),500);
render();
if('serviceWorker' in navigator&&['https:','http:'].includes(location.protocol)){
 window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Modo offline indisponível:',err)));
}
})();
