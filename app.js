const $=s=>document.querySelector(s),esc=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let S=JSON.parse(localStorage.rb||"{}");const save=()=>localStorage.rb=JSON.stringify(S);
const api=(p,b)=>fetch("/api"+p,{method:b?"POST":"GET",headers:{"Content-Type":"application/json","X-Token":S.token||""},body:b?JSON.stringify(b):undefined}).then(r=>{if(r.status==401&&p!="/login"&&S.token){localStorage.removeItem("rb");location.reload()}return r.json()}).catch(()=>({error:"Sem conexão com o servidor. Rode python app.py e abra http://localhost:5000"}));
const opts=(a,l)=>a.map(x=>`<option value="${x.id}">${esc(l?l(x):x.name)}</option>`).join("");
const dist=(a,b)=>{const p=Math.PI/180,x=Math.sin((b.lat-a.lat)*p/2)**2+Math.cos(a.lat*p)*Math.cos(b.lat*p)*Math.sin((b.lng-a.lng)*p/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const map=id=>{const m=L.map(id).setView([-5.09,-42.80],13);L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(m);return m};
function stops(m,st,g){g&&m.removeLayer(g);g=L.layerGroup().addTo(m);st.forEach((p,i)=>L.marker([p.lat,p.lng],{icon:L.divIcon({html:`<div class="pin">${i+1}</div>`,className:"",iconSize:[26,26]})}).addTo(g).bindPopup(esc(p.name)));if(st.length>1)L.polyline(st.map(p=>[p.lat,p.lng]),{color:"#b07f00"}).addTo(g);return g}
const fmtA=a=>(Array.isArray(a)?a:[]).map(x=>`<div class="card"><b>⚠️ ${esc(x.text)}</b><div class="s">${esc(x.author)} · ${esc(x.school||"Todas as escolas")}${x.bus?" · "+esc(x.bus):""} · ${new Date(x.ts*1000).toLocaleTimeString().slice(0,5)}</div></div>`).join("")||'<div class="s">Nenhum aviso.</div>';
async function boot(role,title,init){
 document.title="RotaBus · "+title;const app=$("#app");
 const go=()=>{app.innerHTML=`<header><span>🚌 RotaBus · ${title}</span><button class="lk" onclick="localStorage.removeItem('rb');location.reload()">Sair</button></header><div id="c"></div>`;init($("#c"))};
 if(S.role==role)return go();
 const [sc,bs]=await Promise.all([api("/schools"),api("/buses")]);
 const lab=role=="admin"?"Código de administrador":role=="motorista"?"PIN do ônibus":"Senha da secretaria";
 app.innerHTML=`<header><span>🚌 RotaBus</span><a class="lk" href="portal.html">Portal</a></header><div class="box"><h2>${title}</h2>`+(role=="motorista"?`<select id="b">${opts(Array.isArray(bs)?bs:[],b=>b.name+" — "+(b.school||""))}</select>`:role=="admin"?"":`<select id="s">${opts(Array.isArray(sc)?sc:[])}</select>`)+(role=="aluno"?"":`<label class="s">${lab}</label><div class="pw"><input id="p" type="password" autocomplete="off" autocapitalize="off" placeholder="${lab}"><button type="button" class="eye" id="eye" aria-label="Mostrar senha">👁</button></div>`)+`<div id="e" class="err" role="alert"></div><button class="b" id="go">Entrar</button></div>`;
 const err=m=>{const e=$("#e");e.textContent="❌ "+m;e.style.display="block";if($("#p")){$("#p").classList.remove("bad");void $("#p").offsetWidth;$("#p").classList.add("bad");$("#p").focus()}};
 if($("#eye"))$("#eye").onclick=()=>{const p=$("#p"),sh=p.type=="password";p.type=sh?"text":"password";$("#eye").textContent=sh?"🙈":"👁";$("#eye").setAttribute("aria-label",sh?"Esconder senha":"Mostrar senha")};
 if($("#p"))$("#p").onkeydown=e=>{if(e.key=="Enter")$("#go").click()};
 $("#go").onclick=async()=>{const btn=$("#go");$("#e").style.display="none";
  if(role=="aluno"){if(!$("#s")||!$("#s").value)return err("Nenhuma escola cadastrada ainda.");S={role,school:$("#s").value,view:"own"}}
  else{const sec=$("#p").value.trim();if(!sec)return err("Digite "+(role=="motorista"?"o PIN":"a senha")+".");
   btn.disabled=true;btn.textContent="Entrando...";
   const r=await api("/login",{role,school_id:$("#s")?$("#s").value:"",bus_id:$("#b")?$("#b").value:"",secret:sec});
   btn.disabled=false;btn.textContent="Entrar";
   if(r.error)return err(r.error=="Senha ou PIN incorreto"?(role=="admin"?"Código incorreto. Confira e tente de novo.":role=="motorista"?"PIN incorreto.":"Senha incorreta."):r.error);
   S={role,token:r.token,school:r.school_id,bus:r.bus_id,view:"own"}}
  save();go()}}
function manage(c,adm){
 c.innerHTML=(adm?`<h3>Escolas</h3><input id="sn" placeholder="Nome da escola"><input id="sp" placeholder="Senha da secretaria"><button class="b" id="sa">Cadastrar escola</button><select id="ws"></select><input id="wp" placeholder="Nova senha da secretaria"><button class="b g" id="wb">Trocar senha</button>`:"")+
 `<h3>Ônibus</h3>`+(adm?`<select id="bs"></select>`:"")+`<input id="bn" placeholder="Nome do ônibus (ex: Linha 12)"><button class="b" id="ba">Cadastrar ônibus</button><div id="br" class="card s" style="display:none"></div><div id="bl"></div>
 <h3>Paradas da rota</h3><select id="eb"></select><div class="s">Toque no mapa para adicionar paradas, na ordem do trajeto.</div><div id="em"></div><button class="b sm g" id="eu">Desfazer última</button> <button class="b sm g" id="ec">Limpar</button><button class="b" id="es">Salvar paradas</button><div id="eo" class="s"></div>
 <h3>Enviar aviso</h3><textarea id="at" rows="3" placeholder="Ex.: Ônibus atrasado devido a..."></textarea>`+(adm?`<select id="as"></select>`:"")+`<button class="b" id="ase">Enviar aviso</button><div id="ao" class="s"></div><h3>Avisos (24h)</h3><div id="al"></div>`+(adm?`<h3>Mensagens de suporte</h3><div id="si"></div>`:"");
 let ES=[],g,em=map("em");const draw=()=>g=stops(em,ES,g);
 const alerts=async()=>$("#al").innerHTML=fmtA(await api("/alerts?school_ids="+(adm?"":S.school)));
 const edit=async()=>{const id=$("#eb").value;ES=id?await api("/stops?bus_id="+id):[];if(!Array.isArray(ES))ES=[];draw();if(ES.length)em.fitBounds(ES.map(p=>[p.lat,p.lng]),{maxZoom:16,padding:[30,30]})};
 async function load(){const [sc,bs]=await Promise.all([api("/schools"),api("/buses")]);const mine=bs.filter(b=>adm||b.school_id==S.school);
  if(adm){$("#ws").innerHTML=$("#bs").innerHTML=opts(sc);$("#as").innerHTML='<option value="">Todas as escolas</option>'+opts(sc)}
  $("#bl").innerHTML=mine.map(b=>`<div class="card"><b>${esc(b.name)}</b> <span class="s">${esc(b.school)}</span> <button class="b sm g" onclick="newPin(${b.id})">Novo PIN</button></div>`).join("");
  $("#eb").innerHTML=opts(mine);edit();alerts();
  if(adm){const s=await api("/manage/support");$("#si").innerHTML=(Array.isArray(s)?s:[]).map(m=>`<div class="card"><b>${esc(m.name)}</b><div class="s">${esc(m.message)}</div></div>`).join("")||'<div class="s">Nenhuma mensagem.</div>'}}
 window.newPin=async id=>{if(!confirm("Gerar novo PIN? O antigo deixa de funcionar."))return;const r=await api("/manage/pin",{bus_id:id});alert(r.ok?"Novo PIN: "+r.pin+" (anote!)":r.error)};
 em.on("click",e=>{const n=prompt("Nome da parada:","Parada "+(ES.length+1));if(n===null)return;ES.push({name:n||"Parada "+(ES.length+1),lat:e.latlng.lat,lng:e.latlng.lng});draw()});
 $("#eb").onchange=edit;$("#eu").onclick=()=>{ES.pop();draw()};$("#ec").onclick=()=>{ES=[];draw()};
 $("#es").onclick=async()=>{const r=await api("/manage/stops",{bus_id:$("#eb").value,stops:ES});$("#eo").textContent=r.ok?"Paradas salvas! ("+ES.length+")":r.error};
 $("#ba").onclick=async()=>{const r=await api("/manage/buses",{name:$("#bn").value,school_id:adm?$("#bs").value:""});if(r.ok){$("#br").style.display="block";$("#br").textContent="Ônibus criado! PIN do motorista: "+r.pin+" (anote, só aparece agora)";$("#bn").value="";load()}else alert(r.error)};
 $("#ase").onclick=async()=>{const r=await api("/alerts",{text:$("#at").value,school_id:adm?$("#as").value:""});$("#ao").textContent=r.ok?"Aviso enviado!":r.error;if(r.ok){$("#at").value="";alerts()}};
 if(adm){$("#sa").onclick=async()=>{const r=await api("/manage/schools",{name:$("#sn").value,password:$("#sp").value});if(r.ok){$("#sn").value=$("#sp").value="";load()}else alert(r.error)};
  $("#wb").onclick=async()=>{const r=await api("/manage/school-password",{school_id:$("#ws").value,password:$("#wp").value});alert(r.ok?"Senha trocada!":r.error);$("#wp").value=""}}
 setTimeout(()=>{em.invalidateSize();load()},60)}
