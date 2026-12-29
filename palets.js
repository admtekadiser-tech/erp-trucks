(()=>{
const N=v=>Math.round(Number(v)||0), T=v=>String(v??'').trim(), K=v=>T(v).toUpperCase();
function fecha(v){if(typeof v==='number'){if(v>2e7)v=String(v);else return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10)}
 v=T(v);let m=v.match(/^(\d{4})-?(\d\d)-?(\d\d)/);if(m)return m.slice(1).join('-');m=v.match(/^(\d\d?)\/(\d\d?)\/(\d{4})/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:null}
const filaMia=r=>({fecha:fecha(r.FECHA),bono:T(r.BONO),expedicion:T(r['Nº EXPEDICION']),ruta:T(r['Nº RUTA']),matricula:K(r.MATRICULA),cliente:K(r.CLIENTE),sal:N(r['EUR SALIDA']),dev:N(r['EUR DEVUELTOS']),rotos:N(r['EUR ROTOS']),chep:N(r['CHEP SALIDA']),obs:T(r.OBSERVACIONES),recogida:N(r['EUR RECOGIDA (viaje)']),solo_recogida:N(r['EUR RECOGIDA (viaje)'])>0&&!N(r['EUR SALIDA']),chep_medio:N(r['1/2 CHEP SALIDA']),chep_dev:N(r['CHEP DEVUELTOS']),chep_medio_dev:N(r['1/2 CHEP DEVUELTOS'])});
const filaLac=r=>({fecha:fecha(r['FECHA EXPEDICION']||r.DATEXP),bono:T(r.BONO),cliente:T(r.NOMCLI||r.REFLIV),matricula:K(r.MATRIC),sal:N(r.PAL_SAL),ent:N(r.PAL_ENT),saldo_ini:N(r['SALDO INI MES']),merma_cli:N(r['PALETS MERMA CLIENTES']),merma_merca:N(r['PALETS MERCADONA']),merma_chep:N(r['PALETS MERMA PASO A CHEP']),cargo:N(r.CARGO),obs:T(r.OBSERVACIONES)});
function resumen(mov,lac,cli,mes){const L=lac.filter(x=>x.fecha.startsWith(mes)),M=mov.filter(x=>x.fecha.startsWith(mes)),s=(a,f)=>a.reduce((t,x)=>t+f(x),0),tipo=x=>cli[K(x.cliente)];
 const ini=s(L,x=>x.saldo_ini),car=s(L,x=>x.sal),dev=s(L,x=>x.ent),mc=s(L,x=>x.merma_cli),mm=s(L,x=>x.merma_merca),chep=s(L,x=>x.merma_chep),otros=chep+s(L,x=>x.cargo);
 const lactalis=Math.round(ini+car-dev-mc-mm-otros-Math.round(.025*(car-mc-mm-chep)));
 const sal=s(M,x=>x.sal),tmc=s(M,x=>tipo(x)==='MERMA CLIENTE'?x.sal:0),tmm=s(M,x=>tipo(x)==='LIDL-MERCADONA'?x.sal:0);
 const tuyo=Math.round(ini+sal-s(M,x=>x.dev)-tmc-tmm-otros-Math.round(.025*(sal-tmc-tmm-chep)));
 const permitido=Math.round(car/5);
 return {hayLac:L.length>0,lactalis,tuyo,dif:tuyo-lactalis,permitido,cobrable:Math.max(0,lactalis-permitido)}}
function cuadre(mov,lac,mes){const g={},add=(x,p,s,d)=>{if(!x.fecha.startsWith(mes)||K(x.bono)==='SALDO')return;const sinB=!x.bono||K(x.bono)==='S/D';
  const k=mes+'|'+(sinB?x.fecha+' '+K(x.cliente).slice(0,4):x.bono);const o=g[k]||(g[k]={k,fecha:x.fecha,bono:x.bono,cliente:x.cliente,ls:0,ld:0,ts:0,td:0});o[p+'s']+=s;o[p+'d']+=d};
 lac.forEach(x=>add(x,'l',x.sal,x.ent));mov.forEach(x=>add(x,'t',x.sal,x.dev));return Object.values(g).filter(o=>o.ls!==o.ts||o.ld!==o.td).sort((a,b)=>a.fecha.localeCompare(b.fecha))}

let mov=[],lac=[],cli={},ok=new Set(),vista='mios',mes='',edit=null,busca='';
const h=v=>T(v).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),si=r=>{if(r.error)throw r.error;return r.data};
const CAB=[['fecha','Fecha','date'],['bono','Bono'],['expedicion','Nº expedición'],['ruta','Nº ruta'],['transporte','Nº transporte'],['documento','Nº documento'],['matricula','Tractora'],['remolque','Remolque']];
const NUM=[['sal','EUR salida'],['dev','EUR devueltos'],['rotos','EUR rotos'],['recogida','EUR recogida'],['chep','CHEP salida'],['chep_medio','½ CHEP salida'],['chep_dev','CHEP devueltos'],['chep_medio_dev','½ CHEP devueltos']];
const tabla=(c,f)=>`<div class="tabla-wrap"><table><tr>${c.map(x=>`<th>${x}</th>`).join('')}</tr>${f.length?f.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${c.length}" class="vacio">Sin datos</td></tr>`}</table></div>`;
async function todo(t,o){let a=[],d;do{d=si(await sb.from(t).select('*').order(o).range(a.length,a.length+999));a=a.concat(d)}while(d.length===1000);return a}
async function cargar(){const [m,l,c,o]=await Promise.all([todo('palets_mov','id'),todo('palets_lac','id'),todo('palets_clientes','cliente'),todo('palets_ok','clave')]);mov=m;lac=l;cli=Object.fromEntries(c.map(x=>[x.cliente,x.tipo]));ok=new Set(o.map(x=>x.clave));pintarP()}
async function hacer(f,t){try{await f();if(t)alert(t);await cargar()}catch(e){alert('Error: '+e.message)}}
const linea=(x={})=>`<tr><td><input class="c-cli" data-c="cliente" list="pl-cli" value="${h(x.cliente)}"></td>${NUM.map(([k])=>`<td><input type="number" min="0" style="width:70px" data-c="${k}" value="${x[k]||''}"></td>`).join('')}<td><input data-c="obs" value="${h(x.obs)}"></td></tr>`;
function formulario(){const x=edit?.id?edit:{};return `<div class="tarjeta" id="pl-form"><h3>${x.id?'Editar línea':'Nueva hoja de ruta'}</h3>
<div class="barra">${CAB.map(([k,t,tipo])=>`<div class="campo"><label>${t}</label><input type="${tipo||'text'}" data-h="${k}" value="${h(x[k])}"></div>`).join('')}
<div class="campo"><label>Tipo de ruta</label><select data-h="solo_recogida"><option value="">Reparto</option><option value="1" ${x.solo_recogida?'selected':''}>Exclusiva recogida palets</option></select></div></div>
<div class="tabla-wrap"><table class="hoja"><tr><th>Cliente</th>${NUM.map(n=>`<th>${n[1]}</th>`).join('')}<th>Observaciones</th></tr><tbody id="pl-lin">${linea(x)}</tbody></table></div>
<datalist id="pl-cli">${Object.keys(cli).map(c=>`<option value="${h(c)}">`).join('')}</datalist>
<div class="acciones">${x.id?'':'<button class="sec" data-a="linea">+ Cliente</button>'}<button class="sec" data-a="cerrar">Cancelar</button><button data-a="guardar">Guardar</button></div></div>`}
async function guardar(){const f=$('#pl-form'),cab={};f.querySelectorAll('[data-h]').forEach(i=>cab[i.dataset.h]=i.value.trim());cab.solo_recogida=!!cab.solo_recogida;cab.matricula=K(cab.matricula);cab.remolque=K(cab.remolque);
 if(!cab.fecha)return alert('Falta la fecha');
 const filas=[...f.querySelectorAll('#pl-lin tr')].map(tr=>{const r={...cab};tr.querySelectorAll('[data-c]').forEach(i=>r[i.dataset.c]=i.type==='number'?N(i.value):i.value.trim());r.cliente=K(r.cliente);return r}).filter(r=>r.cliente||NUM.some(n=>r[n[0]]));
 if(!filas.length)return alert('Añade al menos un cliente');
 const id=edit?.id;hacer(async()=>{si(await(id?sb.from('palets_mov').update(filas[0]).eq('id',id):sb.from('palets_mov').insert(filas)));edit=null;mes=cab.fecha.slice(0,7)})}
async function sustituir(t,filas){if(!filas.length)return;const lote=String(Date.now());for(let i=0;i<filas.length;i+=500)si(await sb.from(t).insert(filas.slice(i,i+500).map(f=>({...f,lote}))));
 for(const m of new Set(filas.map(f=>f.fecha.slice(0,7)))){const [a,b]=m.split('-').map(Number);si(await sb.from(t).delete().gte('fecha',m+'-01').lt('fecha',new Date(Date.UTC(a,b,1)).toISOString().slice(0,10)).or(`lote.is.null,lote.neq.${lote}`))}}
function importar(inp,inicial){if(!confirm('Se sustituyen los meses que vengan en el archivo. ¿Seguir?'))return;hacer(async()=>{
 if(!window.XLSX)await new Promise((s,e)=>{const x=document.createElement('script');x.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';x.onload=s;x.onerror=()=>e(Error('No carga el lector de Excel'));document.head.appendChild(x)});
 const w=XLSX.read(await inp.files[0].arrayBuffer()),hoja=n=>XLSX.utils.sheet_to_json(w.Sheets[n],{defval:''});
 const nl=w.Sheets.LACTALIS?'LACTALIS':w.SheetNames.find(n=>hoja(n)[0]&&'NOMCLI' in hoja(n)[0]);if(!nl)throw Error('No encuentro los datos de Lactalis');
 await sustituir('palets_lac',hoja(nl).map(filaLac).filter(f=>f.fecha));
 if(inicial){await sustituir('palets_mov',hoja('MIS PALETS').map(filaMia).filter(f=>f.fecha));si(await sb.from('palets_clientes').upsert(Object.values(Object.fromEntries(hoja('CLIENTES').filter(r=>T(r.CLIENTE)).map(r=>[K(r.CLIENTE),{cliente:K(r.CLIENTE),tipo:K(r['TIPO LACTALIS'])}])))))}},'Importación terminada')}
const plano=v=>T(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),fdm=f=>f.split('-').reverse().join('/');
function filtradas(){const q=plano(busca).split(/\s+/).filter(Boolean);return mov.filter(x=>{if(!q.length)return x.fecha.startsWith(mes);const t=plano([fdm(x.fecha),x.bono,x.expedicion,x.ruta,x.transporte,x.documento,x.matricula,x.remolque,x.cliente,x.obs,x.solo_recogida?'recogida':''].join(' '));return q.every(p=>t.includes(p))})}
function lista(){const n=filtradas().length;return (busca.trim()?`<p class="ayuda">${n} resultados${n>300?', se muestran los 300 más recientes':''}</p>`:'')+tabla(['Fecha','Bono','Expedición','Tractora','Cliente',...NUM.map(n=>n[1]),''],filtradas().sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id).slice(0,busca.trim()?300:undefined).map(x=>[x.fecha.split('-').reverse().join('/'),h(x.bono),h(x.expedicion),h(x.matricula),h(x.cliente)+(x.solo_recogida?' <span class="et azul">recogida</span>':''),...NUM.map(n=>x[n[0]]||''),`<button class="peq sec" data-a="editar" data-id="${x.id}">Editar</button> <button class="peq peligro" data-a="borrar" data-id="${x.id}">Borrar</button>`]))}
function pintarP(){if((location.hash.slice(1)||'')!=='palets')return;const ms=[...new Set([...mov,...lac].map(x=>x.fecha.slice(0,7)))].sort();if(!mes)mes=ms.at(-1)||new Date().toISOString().slice(0,7);
 const r=resumen(mov,lac,cli,mes),del=mov.filter(x=>x.fecha.startsWith(mes)),kpi=(t,n,p)=>`<div class="kpi"><div class="t">${t}</div><div class="n">${n}</div><div class="t">${p}</div></div>`;
 let c='';
 if(vista==='mios')c=(edit?formulario():'')+`<div class="barra"><div class="campo" style="flex:1"><label>Buscar en todos los meses (cliente, bono, expedición, ruta, matrícula, fecha…)</label><input type="search" id="pl-busca" value="${h(busca)}"></div></div><div id="pl-tabla">${lista()}</div>`;
 if(vista==='resumen')c=tabla(['Mes','Lactalis dice','Con tus datos','Diferencia','Te dejan deber','Te pueden cobrar',''],ms.map(m=>{const s=resumen(mov,lac,cli,m);return s.hayLac?[m,s.lactalis,s.tuyo,s.dif,s.permitido,s.cobrable,Math.abs(s.dif)<=5?'<span class="et verde">Cuadra</span>':'<span class="et rojo">Revisar</span>']:[m,'','','','','','<span class="et gris">Falta Lactalis</span>']}));
 if(vista==='cuadre')c=tabla(['Fecha','Bono','Cliente','Lactalis carg./dev.','Tú carg./dev.','Comprobado'],cuadre(mov,lac,mes).map(o=>[o.fecha,h(o.bono),h(o.cliente),o.ls+' / '+o.ld,o.ts+' / '+o.td,`<input type="checkbox" data-k="${h(o.k)}" ${ok.has(o.k)?'checked':''}>`]));
 if(vista==='clientes')c=`<div class="tarjeta"><h3>Añadir cliente</h3><div class="barra"><div class="campo" style="flex:1"><label>Nombre</label><input id="pl-nuevo"></div><div class="campo"><label>Tipo</label><select id="pl-tipo">${['SIN CLASIFICAR','INTERCAMBIO','MERMA CLIENTE','LIDL-MERCADONA'].map(t=>`<option>${t}</option>`).join('')}</select></div><button data-a="alta">Añadir</button></div></div>`+tabla(['Cliente','Tipo'],[...new Set([...Object.keys(cli),...mov.map(x=>x.cliente)])].filter(Boolean).sort().map(n=>[h(n),`<select data-cli="${h(n)}">${['SIN CLASIFICAR','INTERCAMBIO','MERMA CLIENTE','LIDL-MERCADONA'].map(t=>`<option ${cli[n]===t?'selected':''}>${t}</option>`).join('')}</select>`]));
 if(vista==='importar')c='<div class="tarjeta"><div class="campo"><label>Excel mensual de Lactalis</label><input type="file" data-imp="mes"></div><div class="campo"><label>Tu Excel de control completo (sustituye también lo tuyo)</label><input type="file" data-imp="todo"></div></div>';
 $('#pagina').innerHTML=`<div id="pl"><h1>Palets</h1><div class="barra">${[['mios','Mis palets'],['resumen','Resumen'],['cuadre','Cuadre'],['clientes','Clientes'],['importar','Importar']].map(([k,t])=>`<button class="${vista===k?'':'sec'}" data-v="${k}">${t}</button>`).join('')}
 <div class="campo"><label>Mes</label><select id="pl-mes">${ms.map(m=>`<option ${m===mes?'selected':''}>${m}</option>`).join('')}</select></div><button data-a="nueva">+ Nueva hoja de ruta</button></div>
 <div class="kpis">${kpi('Lactalis dice que debes',r.hayLac?r.lactalis:'—','EUR')}${kpi('Con tus datos',r.hayLac?r.tuyo:'—',r.hayLac?'diferencia '+r.dif:'falta Lactalis')}${kpi('Te pueden cobrar',r.hayLac?r.cobrable:'—','permitido '+r.permitido)}${kpi('Rutas de recogida',new Set(del.filter(x=>x.solo_recogida).map(x=>x.fecha+x.bono+x.matricula)).size,del.reduce((a,x)=>a+(x.recogida||0),0)+' EUR recogidos')}</div>${c}</div>`;
 const raiz=$('#pl');
 raiz.onclick=e=>{const b=e.target.closest('button');if(!b)return;const {v,a,id}=b.dataset;
  if(v){vista=v;edit=null}else if(a==='linea')return $('#pl-lin').insertAdjacentHTML('beforeend',linea());
  else if(a==='alta'){const cliente=K($('#pl-nuevo').value),tipo=$('#pl-tipo').value;if(!cliente)return alert('Escribe el nombre');if(cli[cliente])return alert('Ese cliente ya existe: cambia su tipo en la lista');return hacer(async()=>si(await sb.from('palets_clientes').insert({cliente,tipo})),'Cliente añadido')}
  else if(a==='nueva'){vista='mios';edit={}}else if(a==='cerrar')edit=null;else if(a==='guardar')return guardar();
  else if(a==='editar'){edit=mov.find(x=>x.id==id);scrollTo(0,0)}else if(a==='borrar'){if(confirm('¿Borrar esta línea?'))hacer(async()=>si(await sb.from('palets_mov').delete().eq('id',id)));return}
  pintarP()};
 raiz.oninput=e=>{if(e.target.id==='pl-busca'){busca=e.target.value;$('#pl-tabla').innerHTML=lista()}};
 raiz.onchange=e=>{const t=e.target;if(t.id==='pl-mes'){mes=t.value;edit=null;pintarP()}
  else if(t.dataset.k)hacer(async()=>si(await(t.checked?sb.from('palets_ok').upsert({clave:t.dataset.k}):sb.from('palets_ok').delete().eq('clave',t.dataset.k))));
  else if(t.dataset.cli)hacer(async()=>si(await sb.from('palets_clientes').upsert({cliente:t.dataset.cli,tipo:t.value})));
  else if(t.dataset.imp)importar(t,t.dataset.imp==='todo')}}
window.pPalets=async()=>{$('#pagina').innerHTML='<div class="cargando">Cargando…</div>';await cargar()};
if(location.hash==='#palets'&&$('#pagina'))window.pPalets();
})();
