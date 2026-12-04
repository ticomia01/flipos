/* ================= utils ================= */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const VER="v9",BUILD="__BUILD__";
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const newCode=()=>{const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let c="";for(let i=0;i<6;i++)c+=A[Math.floor(Math.random()*A.length)];return c};
const R=v=>(+v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:0});
const R2=v=>(+v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL",minimumFractionDigits:2,maximumFractionDigits:2});
const Rk=v=>{v=+v||0;const a=Math.abs(v);return a>=1e6?(v/1e6).toLocaleString("pt-BR",{maximumFractionDigits:2})+" mi":a>=1e3?(v/1e3).toLocaleString("pt-BR",{maximumFractionDigits:0})+" mil":N(v,0)};
const N=(v,d=1)=>(+v||0).toLocaleString("pt-BR",{maximumFractionDigits:d});
const PC=v=>v!=null&&isFinite(v)?(v*100).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%":"—";
const today=()=>new Date().toISOString().slice(0,10);
const fmtD=d=>d?new Date(String(d).slice(0,10)+"T12:00:00").toLocaleDateString("pt-BR"):"—";
const addDays=(d,n)=>{const x=new Date((d||today())+"T12:00:00");x.setDate(x.getDate()+(+n||0));return x.toISOString().slice(0,10)};
const addMonths=(d,n)=>{const x=new Date((d||today())+"T12:00:00");x.setMonth(x.getMonth()+(+n||0));return x.toISOString().slice(0,10)};
const days=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);
const sum=(a,f)=>(a||[]).reduce((s,x)=>s+(+f(x)||0),0);
const clone=o=>JSON.parse(JSON.stringify(o??null));
const by=k=>(a,b)=>a[k]<b[k]?-1:a[k]>b[k]?1:0;
const safeUrl=u=>/^(https:|\/_blob\/|blob:|data:image\/)/.test(String(u||""))?u:"";
const ymLabel=m=>["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][+m.slice(5,7)-1]+"/"+m.slice(2,4);

/* ================= domain constants ================= */
const CATS=[["01","Preliminares e demolição"],["02","Impermeabilização"],["03","Elétrica"],["04","Hidráulica"],["05","Gesso e forro"],["06","Revestimentos e pisos"],["07","Pintura"],["08","Louças, metais e bancadas"],["09","Esquadrias e vidros"],["10","Marcenaria"],["11","Iluminação e eletros"],["12","Limpeza e entrega"],["13","Projetos, ART e taxas"]];
const CATN=Object.fromEntries(CATS);
// key, descrição, unidade, etapa, preço médio (material+MO), fração de mão de obra
const CATALOG=[["protecao","Proteção de pisos e áreas comuns","m²","01",8,.5],["entulho","Remoção de entulho (caçamba)","m²","01",18,.6],["demo_piso","Demolição de piso","m²","01",35,.9],["demo_parede","Demolição de revestimento de parede","m²","01",30,.9],["imper","Impermeabilização (manta líquida)","m²","02",95,.45],["el_quadro","Quadro de distribuição novo","un","03",1800,.35],["el_ponto","Ponto elétrico (tomada/interruptor)","pt","03",120,.6],["hid_ponto","Ponto hidráulico (água/esgoto)","pt","04",260,.55],["forro","Forro de gesso","m²","05",85,.5],["contrapiso","Contrapiso / regularização","m²","06",55,.55],["piso","Piso (material + assentamento)","m²","06",180,.3],["revest","Revestimento de parede","m²","06",170,.32],["rodape","Rodapé","m","06",45,.35],["pint_parede","Pintura de paredes (massa + 2 demãos)","m²","07",28,.65],["pint_teto","Pintura de teto","m²","07",30,.65],["pint_ext","Pintura externa / textura","m²","07",42,.6],["vaso","Bacia com caixa acoplada","un","08",1400,.15],["cuba","Bancada com cuba (banheiro)","un","08",2800,.2],["metais_banho","Metais de banho","cj","08",1800,.15],["metais_coz","Metais de cozinha","cj","08",1200,.15],["bancada","Bancada de pedra","m","08",1100,.25],["tanque","Tanque com torneira","un","08",650,.2],["box","Box de vidro","un","09",1600,.15],["porta","Porta pronta com ferragens","un","09",1100,.2],["janela","Janela / esquadria","un","09",1900,.2],["marc_coz","Marcenaria de cozinha","m","10",4200,.25],["marc_arm","Armário planejado","m","10",2600,.25],["luminaria","Luminária / spot","un","11",180,.3],["limpeza","Limpeza fina de entrega","m²","12",12,.9],["art","ART/RRT e taxas","vb","13",1500,1],["projeto","Projeto de reforma (arquitetura)","vb","13",4500,1]];
const CAT_BY=Object.fromEntries(CATALOG.map(c=>[c[0],{key:c[0],desc:c[1],unit:c[2],cat:c[3],p:c[4],mo:c[5]}]));
const PERDA_CATS=["02","05","06"],FINISH_CATS=["06","08","09","10","11"];
const FINISH={economico:["Econômico",.75],basico:["Básico",.9],intermediario:["Intermediário",1],alto:["Alto",1.35],luxo:["Luxo",1.8]};
const ROOM_TYPES={banheiro:"Banheiro",cozinha:"Cozinha",quarto:"Quarto",sala:"Sala",servico:"Área de serviço",varanda:"Varanda",circulacao:"Circulação",fachada:"Fachada e áreas comuns"};
const QCODES={A:"área de piso",P:"perímetro",W:"parede líquida",WR:"parede revestida",WP:"parede pintada",RD:"rodapé",PT:"tomadas + interruptores",LZ:"pontos de luz",HA:"pontos de água + esgoto",MC:"marcenaria (m)",BC:"bancada (m)",PO:"portas",JA:"janelas",TA:"área total do imóvel"};
const TPL0={
 banheiro:[["demo_piso","A"],["demo_parede","WR"],["imper","A*1.3"],["contrapiso","A"],["piso","A"],["revest","WR"],["pint_parede","WP"],["forro","A"],["pint_teto","A"],["el_ponto","PT"],["luminaria","LZ"],["hid_ponto","HA"],["vaso","1"],["cuba","1"],["metais_banho","1"],["box","1"],["porta","PO"],["limpeza","A"]],
 cozinha:[["demo_piso","A"],["demo_parede","WR"],["piso","A"],["revest","WR"],["pint_parede","WP"],["forro","A"],["pint_teto","A"],["el_ponto","PT"],["luminaria","LZ"],["hid_ponto","HA"],["metais_coz","1"],["bancada","BC"],["marc_coz","MC"],["limpeza","A"]],
 quarto:[["demo_piso","A"],["piso","A"],["rodape","RD"],["pint_parede","WP"],["pint_teto","A"],["el_ponto","PT"],["luminaria","LZ"],["porta","PO"],["marc_arm","MC"],["limpeza","A"]],
 sala:[["demo_piso","A"],["piso","A"],["rodape","RD"],["pint_parede","WP"],["forro","A*0.3"],["pint_teto","A"],["el_ponto","PT"],["luminaria","LZ"],["limpeza","A"]],
 servico:[["demo_piso","A"],["imper","A"],["piso","A"],["revest","WR"],["pint_parede","WP"],["pint_teto","A"],["el_ponto","PT"],["hid_ponto","HA"],["tanque","1"],["limpeza","A"]],
 varanda:[["demo_piso","A"],["imper","A*1.2"],["piso","A"],["pint_parede","WP"],["el_ponto","PT"],["luminaria","LZ"],["limpeza","A"]],
 circulacao:[["piso","A"],["rodape","RD"],["pint_parede","WP"],["pint_teto","A"],["el_ponto","PT"],["luminaria","LZ"]],
 fachada:[["pint_ext","W"],["luminaria","LZ"],["limpeza","A"]]};
const GEN_TPL=[["protecao","TA"],["entulho","TA"],["el_quadro","1"],["projeto","1"],["art","1"]];
const ROOM_DEF={banheiro:{w:1.8,l:2.4,wet:1,revH:2.6,t:3,i:1,lz:2,ag:3,es:3,mc:0,bc:0},cozinha:{w:3,l:3.2,wet:1,revH:1.2,t:8,i:2,lz:3,ag:2,es:1,mc:3,bc:3},quarto:{w:3.2,l:3.6,t:5,i:2,lz:2,mc:2},sala:{w:3.6,l:5,t:7,i:2,lz:4},servico:{w:1.6,l:2.2,wet:1,revH:1.5,t:3,i:1,lz:1,ag:2,es:2},varanda:{w:1.5,l:3.5,t:2,i:1,lz:2},circulacao:{w:1,l:4,t:2,i:2,lz:2},fachada:{w:0,l:0,t:0,lz:2}};
const PHASES=["Prospecção","Em análise","Em aquisição","Em obra","À venda","Vendido","Descartado"];
const ROLES={dono:"Dono",admin:"Administrador",gestor:"Gestor de obra",comprador:"Comprador",financeiro:"Financeiro",socio:"Sócio / investidor",contador:"Contador",empreiteiro:"Empreiteiro / mestre"};
const ROLE_DESC={dono:"Tudo, inclusive excluir a conta e mudar regras fiscais.",admin:"Tudo, exceto excluir a conta.",gestor:"Cômodos, orçamento, cronograma, diário e arquivos; aprova compras até a alçada.",comprador:"Cotações, pedidos e fornecedores.",financeiro:"Notas, pagamentos, viabilidade e venda.",socio:"Vê dashboards, viabilidade e relatórios. Não altera nada.",contador:"Lê notas e pagamentos e exporta relatórios.",empreiteiro:"Só cronograma, diário e fotos. Não vê valores."};
const PERM={obra:["dono","admin","gestor"],compras:["dono","admin","gestor","comprador"],fin:["dono","admin","financeiro"],admin:["dono","admin"],diario:["dono","admin","gestor","empreiteiro"],files:["dono","admin","gestor","financeiro","comprador","empreiteiro"]};
const FOLDERS=["Documentos do imóvel","Projetos e plantas","ART/RRT","Condomínio","Notas fiscais","Contratos","Fotos antes","Fotos durante","Fotos depois","Venda","Outros"];
const MODS={mercado:"Mercado (particular ou imobiliária)",venda_direta:"Venda direta de banco",leilao_extra:"Leilão extrajudicial (Lei 9.514)",leilao_judicial:"Leilão judicial"};
const isLeil=m=>m==="leilao_judicial"||m==="leilao_extra";
const STRUCT={PF:"Pessoa física",PJ:"PJ lucro presumido",SPE:"SPE (lucro presumido)"};
const UF_N={DF:"Brasília/DF",SP:"São Paulo/SP",Outra:"Outra cidade"};
const P0={cont:10,perda:8,bdi:0,padrao:"intermediario",mult_economico:.75,mult_basico:.9,mult_intermediario:1,mult_alto:1.35,mult_luxo:1.8,itbi_DF:2,itbiNovo_DF:1,itbi_SP:3,itbiNovo_SP:3,itbi_Outra:3,itbiNovo_Outra:3,cartorio:1.5,certidoes:2500,leil:5,advLeil:10000,corretagem:5,marketing:3000,juros:12,meta:20,tma:11,k70:70,comprovada:100,pis:.65,cofins:3,presIR:8,presCS:12,divRet:10,minQuotes:3,alcada:20000,iptuM:250,condoM:800,utilM:150};
const PL={cont:["Contingência sobre o não contratado","%","Obra"],perda:["Perdas de material (pisos, revestimentos, gesso, impermeabilização)","%","Obra"],bdi:["BDI (empreiteira global)","%","Obra"],padrao:["Padrão de acabamento","","Obra"],mult_economico:["Multiplicador econômico","×","Obra"],mult_basico:["Multiplicador básico","×","Obra"],mult_intermediario:["Multiplicador intermediário","×","Obra"],mult_alto:["Multiplicador alto","×","Obra"],mult_luxo:["Multiplicador luxo","×","Obra"],itbi_DF:["ITBI DF, usado","%","Aquisição"],itbiNovo_DF:["ITBI DF, novo (1ª transmissão)","%","Aquisição"],itbi_SP:["ITBI São Paulo","%","Aquisição"],itbiNovo_SP:["ITBI São Paulo, novo","%","Aquisição"],itbi_Outra:["ITBI outras cidades","%","Aquisição"],itbiNovo_Outra:["ITBI outras cidades, novo","%","Aquisição"],cartorio:["Escritura e registro (sobre o preço)","%","Aquisição"],certidoes:["Certidões e assessoria (compra no mercado)","R$","Aquisição"],leil:["Comissão do leiloeiro","%","Aquisição"],advLeil:["Advogado em leilão","R$","Aquisição"],iptuM:["IPTU mensal típico","R$","Carregamento"],condoM:["Condomínio mensal típico","R$","Carregamento"],utilM:["Água, luz e gás mensal típico","R$","Carregamento"],corretagem:["Corretagem na venda","%","Venda"],marketing:["Marketing e home staging","R$","Venda"],juros:["Juros do financiamento","% a.a.","Financeiro"],meta:["Meta de margem líquida","%","Financeiro"],tma:["Taxa mínima de atratividade (CDI)","% a.a.","Financeiro"],k70:["Regra dos 70%: fator k","%","Financeiro"],comprovada:["Reforma comprovada com nota (PF)","%","Fiscal"],pis:["PIS (PJ)","%","Fiscal"],cofins:["COFINS (PJ)","%","Fiscal"],presIR:["Presunção IRPJ","%","Fiscal"],presCS:["Presunção CSLL","%","Fiscal"],divRet:["Retenção de dividendos acima de R$ 50 mil/mês","%","Fiscal"],minQuotes:["Cotações mínimas para itens curva A","nº","Compras"],alcada:["Alçada do gestor para aprovar pedidos","R$","Compras"]};
const PROJ_OVR=["cont","perda","bdi","padrao","cartorio","certidoes","corretagem","marketing","juros","meta","tma","comprovada","minQuotes"];
const FISCAL=[["IR ganho de capital PF","15% até R$ 5 mi; 17,5% até R$ 10 mi; 20% até R$ 30 mi; 22,5% acima","Lei 13.259/2016","2016"],["Isenções PF","Único imóvel até R$ 440 mil; reinvestimento em residência em 180 dias","Lei 9.250/95 art. 23; Lei 11.196/05 art. 39","—"],["Lucro presumido, atividade imobiliária","PIS 0,65% + COFINS 3% sobre a receita; IRPJ 15% sobre 8% (+10% acima de R$ 60 mil/trimestre); CSLL 9% sobre 12%","Lei 9.249/95; Lei 9.718/98","—"],["Imóvel da PJ é estoque","Vendido como receita da atividade, não como ganho de capital","Solução de Consulta Cosit 95/2026","2026"],["Dividendos","10% retidos quando a empresa paga mais de R$ 50 mil por mês à mesma pessoa","Lei 15.270/2025","2026"],["IBS/CBS","2026 é ano-teste; PF com mais de 3 imóveis vendidos no ano anterior vira contribuinte a partir de 2027","LC 214/2025, art. 251","2027"],["ITBI DF","2% usado, 1% novo; base = valor de mercado declarado","Lei distrital promulgada em dez/2025","2025"],["ITBI São Paulo","3% sobre o maior entre preço e valor venal de referência","Lei municipal 11.154/91","—"]];

/* ================= state & persistence ================= */
const S={orgs:{},projects:{},suppliers:{},calcs:{},prices:{}};
const KINDS=Object.keys(S);
let mode="local",db=null,user=null,sample=null,assets=null,downloads=null,me={id:"local",name:"Você",email:null},sampleImg=false,loaded=false,booting=false,bootT0=Date.now();const BS={banco:"aguardando",usuario:"aguardando",identidade:"aguardando",dados:"aguardando"};const bootLine=()=>Object.entries(BS).map(([k,v])=>k+": "+v).join(" · ");
let orgId=null,route={v:"painel"},undoStack=[],pending={},renderPending=false,profiles={},UI={};
const LS="flipos-v4";
function loadLocal(){try{const d=JSON.parse(localStorage.getItem(LS)||localStorage.getItem("flipos-v2")||"null");if(d)KINDS.forEach(k=>S[k]=d[k]||{})}catch(e){}}
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}}
function put(kind,obj,silent){
  if(!silent){const prev=S[kind][obj.id];undoStack.push({kind,id:obj.id,prev:prev?clone(prev):null});if(undoStack.length>40)undoStack.shift()}
  obj.updatedAt=Date.now();S[kind][obj.id]=obj;
  if(mode==="db"){const key=kind+"/"+obj.id;clearTimeout(pending[key]?.t);pending[key]={t:setTimeout(()=>{db.collection(kind).doc(obj.id).set(clone(S[kind][obj.id])).then(()=>{delete pending[key]}).catch(e=>{delete pending[key];err(e)})},400)}}else saveLocal();
  schedule();
}
function del(kind,id){const prev=S[kind][id];if(!prev)return;undoStack.push({kind,id,prev:clone(prev)});delete S[kind][id];if(mode==="db")db.collection(kind).doc(id).delete().catch(err);else saveLocal();schedule()}
function undo(){const u=undoStack.pop();if(!u)return toast("Nada para desfazer");if(u.prev){S[u.kind][u.id]=u.prev;if(mode==="db")db.collection(u.kind).doc(u.id).set(u.prev).catch(err)}else{delete S[u.kind][u.id];if(mode==="db")db.collection(u.kind).doc(u.id).delete().catch(err)}if(mode!=="db")saveLocal();toast("Alteração desfeita");schedule()}
function err(e){console.warn(e);toast(e?.code==="invalid_argument"?"Não foi possível salvar: sem permissão ou documento grande demais":"Falha ao salvar: "+(e?.message||e))}
let tt;function toast(msg,act){const t=$("toast");t.innerHTML=esc(msg)+(act?` <button type="button" data-act="undo">Desfazer</button>`:"");t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3800)}
function schedule(){const a=document.activeElement;if(a&&a.closest&&a.closest("#view,#dlg")&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=="checkbox"&&a.type!=="file"&&a.type!=="radio"){renderPending=true;return}clearTimeout(schedule.t);schedule.t=setTimeout(render,0)}
document.addEventListener("focusout",()=>{if(renderPending){renderPending=false;setTimeout(()=>{const a=document.activeElement;if(!(a&&/INPUT|TEXTAREA/.test(a.tagName)&&a.closest("#view,#dlg")))render();else renderPending=true},0)}});
function logp(p,what){p.log=p.log||[];p.log.unshift({t:Date.now(),by:me.id,what:String(what).slice(0,200)});if(p.log.length>250)p.log.length=250}

/* ================= access ================= */
const org=()=>S.orgs[orgId];
const noId=()=>mode==="db"&&(me.id==="anon"||me.id==="local");
const myRole=()=>org()?.members?.[me.id]||(mode==="local"&&org()?"dono":null)||(noId()&&org()?"admin":null);
const can=a=>{const r=myRole();if(!r)return false;return(PERM[a]||[]).includes(r)};
const canEdit=()=>{const r=myRole();return!!r&&!["socio","contador"].includes(r)};
const seesMoney=()=>myRole()!=="empreiteiro";
const dis=a=>can(a||"obra")?"":"disabled";
const myOrgs=()=>Object.values(S.orgs).filter(o=>o.members?.[me.id]||mode==="local"||noId()).sort(by("name"));
const invitedOrgs=()=>me.email?Object.values(S.orgs).filter(o=>!o.members?.[me.id]&&(o.invites||[]).some(i=>i.email.toLowerCase()===me.email.toLowerCase())):[];
const projs=()=>Object.values(S.projects).filter(p=>p.orgId===orgId).map(normP).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
const sups=()=>Object.values(S.suppliers).filter(s=>s.orgId===orgId).sort(by("name"));
const P=id=>{const p=S.projects[id];return p?normP(p):null};

/* ================= params cascade ================= */
function prm(p,k){const o=p?.params?.[k];if(o!==undefined&&o!==null&&o!=="")return o;const a=org()?.params?.[k];if(a!==undefined&&a!==null&&a!=="")return a;return P0[k]}
function catItem(key){const c=org()?.catalog?.[key];const base=CAT_BY[key]||(org()?.customCat||[]).find(x=>x.key===key);if(!base)return null;let p=base.p,mo=base.mo;if(c!=null){if(typeof c==="number")p=c;else{if(c.p!=null&&c.p!=="")p=+c.p;if(c.mo!=null&&c.mo!=="")mo=+c.mo}}return{...base,p:+p||0,mo:+mo||0}}
function allCatalog(){return[...CATALOG.map(c=>c[0]),...(org()?.customCat||[]).map(c=>c.key)].map(catItem).filter(Boolean)}
function tplFor(type){return org()?.templates?.[type]||TPL0[type]||[]}
const finishOf=f=>f==="medio"?"intermediario":FINISH[f]?f:null;

/* ================= normalization (old data → new model) ================= */
function normP(p){if(p.__n===4)return p;
  p.rooms=p.rooms||[];p.items=p.items||[];p.quotes=p.quotes||[];p.invoices=p.invoices||[];p.orders=p.orders||[];p.tasks=p.tasks||[];p.diary=p.diary||[];p.files=p.files||[];p.check=p.check||{};p.params=p.params||{};p.deal=p.deal||{};p.sale=p.sale||{};p.partners=p.partners||[];p.log=p.log||[];
  if(p.params.padrao==="medio")p.params.padrao="intermediario";
  p.status=p.status||({"Arquivado":"Descartado"}[p.phase]||p.phase||"Prospecção");
  p.structure=p.structure||(p.deal.taxMode==="PJ"?"PJ":"PF");p.city=p.city||"DF";
  const d=p.deal;d.mod=d.mod||"mercado";d.vend=d.vend||"PF";if(d.obraMonths==null)d.obraMonths=3;if(d.vendaM==null)d.vendaM=Math.max(1,(+d.months||8)-(+d.obraMonths||3));if(d.socios==null)d.socios=1;if(d.mesesDist==null)d.mesesDist=1;if(d.comps&&!p.sale.comps){p.sale.comps=d.comps}p.sale.comps=p.sale.comps||[];
  p.rooms.forEach(r=>{if(!r.openings){const pd=(r.type==="banheiro"||r.type==="servico")?.7:.8;const doorA=pd*2.1;const jan=Math.max(0,(+r.open||0)-doorA);r.openings=[{id:r.id+"_p",kind:"porta",w:pd,h:2.1,qty:1}];if(jan>0.2)r.openings.push({id:r.id+"_j",kind:"janela",w:+(jan/1.2).toFixed(2),h:1.2,qty:1})}
    if(r.c==null){const df=ROOM_DEF[r.type]||{};const el=+r.el||0;r.c={t:Math.round(el*.7),i:el-Math.round(el*.7),lz:df.lz||1,ag:Math.ceil((+r.hid||0)/2),es:Math.floor((+r.hid||0)/2),mc:+r.marc||0,bc:r.type==="cozinha"?+r.marc||0:0}}
    if(r.wet==null){const df=ROOM_DEF[r.type]||{};r.wet=!!df.wet;r.revH=df.revH||0}
    if(r.finish==="medio")r.finish="intermediario";if(!r.finish)r.finish="herdar";
    r.svc=r.svc||{};if(r.demolir===false){r.svc.demo_piso="nao";r.svc.demo_parede="nao"}r.photos=r.photos||[];r.state=r.state||"regular"});
  p.items.forEach(it=>{const code=it.qtyCode||it.autoCode;if(code){const map={W:"WR",el:"PT",hid:"HA",marc:"MC"};const [b,k]=code.split("*");if(map[b]){const nb=(b==="W"&&!["demo_parede","revest"].includes(it.key))?"WP":(b==="marc"&&it.key==="bancada")?"BC":map[b];const nc=nb+(k?"*"+k:"");if(it.qtyCode)it.qtyCode=nc;it.autoCode=nc}}
    if(it.unit!=null&&it.unit!==""&&it.mode==null){it.mode="global"}it.mode=it.mode||"composicao"});
  p.invoices.forEach(iv=>{if(!iv.inst){iv.inst=[{id:iv.id+"_1",due:iv.due||iv.date||today(),v:+iv.total||0,paid:iv.status==="pago",paidAt:iv.status==="pago"?(iv.date||today()):null,method:iv.method||"Boleto"}]}iv.kind=iv.kind||(iv.noNF?"Sem nota":"NF-e")});
  p.quotes.forEach(q=>{if(q.accepted&&!p.orders.some(o=>o.quoteId===q.id)){p.orders.push({id:"o_"+q.id,quoteId:q.id,supId:q.supId,date:q.date||today(),items:[{itemId:q.itemId,v:+q.value||0}],total:+q.value||0,status:"aprovado",approvedBy:"migração"})}});
  Object.keys(p.check).forEach(k=>{if(typeof p.check[k]==="boolean")p.check[k]={done:p.check[k],date:p.check[k]?today():null}});
  Object.defineProperty(p,"__n",{value:4,enumerable:false,configurable:true});return p}
