/* ================= engine: geometry & quantities ================= */
function geo(r){
 const w=+r.w||0,l=+r.l||0,h=+r.h||2.6,A=w*l,P=2*(w+l),ops=r.openings||[];
 const O=sum(ops,o=>(+o.w||0)*(+o.h||0)*(+o.qty||1));
 const doorsW=sum(ops.filter(o=>o.kind==="porta"||o.kind==="vao"),o=>(+o.w||0)*(+o.qty||1));
 const W=Math.max(0,P*h-O);
 const rh=r.wet?Math.min(+r.revH||h,h):0;
 const WR=r.wet?Math.max(0,P*rh-O*(rh/h)):0;
 const WP=Math.max(0,W-WR);
 const RD=Math.max(0,P-doorsW);
 const PO=sum(ops.filter(o=>o.kind==="porta"),o=>+o.qty||1),JA=sum(ops.filter(o=>o.kind==="janela"),o=>+o.qty||1);
 return{A,P,W,WR,WP,RD,PO,JA,O,h}}
function evalQ(code,r,p){if(!code)return 0;let [b,k]=String(code).split("*");k=k!=null&&k!==""?+k:1;if(!isFinite(k))k=1;let v=0;const c=r?.c||{};
 if(b==="TA")v=+p.area||sum(p.rooms||[],x=>geo(x).A);
 else if(["A","P","W","WR","WP","RD","PO","JA"].includes(b))v=r?geo(r)[b]:0;
 else if(b==="PT")v=(+c.t||0)+(+c.i||0);else if(b==="LZ")v=+c.lz||0;else if(b==="HA")v=(+c.ag||0)+(+c.es||0);else if(b==="MC")v=+c.mc||0;else if(b==="BC")v=+c.bc||0;
 else v=+b||0;return Math.round(v*k*100)/100}
const has=v=>v!=null&&v!=="";
function paidRatio(iv){const t=+iv.total||0;if(!t)return 0;return Math.min(1,sum((iv.inst||[]).filter(i=>i.paid),i=>i.v)/t)}
function itemCalc(p,it){
 const room=it.roomId?(p.rooms||[]).find(r=>r.id===it.roomId):null;
 const svc=room&&it.key?room.svc?.[it.key]:null,off=!!svc&&svc!=="fazer";
 const qty=it.qtyCode?evalQ(it.qtyCode,room,p):+it.qty||0;
 const fin=finishOf(room&&room.finish!=="herdar"?room.finish:null)||finishOf(prm(p,"padrao"))||"intermediario";
 const mult=FINISH_CATS.includes(it.cat)?(+prm(p,"mult_"+fin)||FINISH[fin][1]):1;
 const ci=it.key?catItem(it.key):null,moF=ci?ci.mo:.35;
 const baseMat=ci?ci.p*(1-ci.mo)*mult:0,baseMo=ci?ci.p*ci.mo:0;
 const glob=it.mode==="global";
 const matU=glob?0:(has(it.mat)?+it.mat:baseMat),moU=glob?0:(has(it.mo)?+it.mo:baseMo);
 const unit=glob?(+it.unit||0):matU+moU;
 const perda=PERDA_CATS.includes(it.cat)&&it.perda!==false?(+prm(p,"perda")||0)/100:0;
 const bdi=1+(+prm(p,"bdi")||0)/100;
 let mat=glob?qty*unit*(1-moF)*bdi:qty*(1+perda)*matU*bdi,mo=glob?qty*unit*moF*bdi:qty*moU*bdi;
 const orc0=mat+mo,orc=off?0:orc0;if(off){mat=0;mo=0}
 const qs=(p.quotes||[]).filter(q=>q.itemId===it.id);
 let ord=0,pend=0;(p.orders||[]).forEach(o=>(o.items||[]).forEach(a=>{if(a.itemId!==it.id)return;if(o.status==="aprovado"||o.status==="entregue")ord+=+a.v||0;else if(o.status==="aguardando")pend+=+a.v||0}));
 let billed=0,paid=0;(p.invoices||[]).forEach(iv=>{const pr=paidRatio(iv);(iv.alloc||[]).forEach(a=>{if(a.itemId===it.id){billed+=+a.v||0;paid+=(+a.v||0)*pr}})});
 const com=Math.max(ord,billed);
 const prev=has(it.fc)?+it.fc:Math.max(orc,com,paid);
 return{qty,unit,matU,moU,baseMat,baseMo,mult,fin,perda,mat,mo,orc,orc0,com,ord,pend,billed,paid,prev,dev:prev-orc,quotes:qs,room,off,svc,glob,ci,
  manualQty:!it.qtyCode,manualMat:has(it.mat),manualMo:has(it.mo),auto:!!it.qtyCode}}
function projCalc(p){
 if(p.__pc&&p.__pc.t===p.updatedAt&&p.__pc.o===org()?.updatedAt)return p.__pc.v;
 const items=(p.items||[]).map(it=>({it,c:itemCalc(p,it)}));
 const orc=sum(items,x=>x.c.orc),com=sum(items,x=>x.c.com),paid=sum(items,x=>x.c.paid),prev=sum(items,x=>x.c.prev),mat=sum(items,x=>x.c.mat),mo=sum(items,x=>x.c.mo);
 const contRes=sum(items,x=>Math.max(0,x.c.orc-x.c.com))*(+prm(p,"cont")||0)/100;
 const sorted=[...items].sort((a,b)=>b.c.prev-a.c.prev);let acc=0;sorted.forEach(x=>{acc+=x.c.prev;const f=acc/(prev||1);x.abc=f<=.8||x===sorted[0]?"A":f<=.95?"B":"C"});
 const minQ=+prm(p,"minQuotes")||3;
 const missingQ=sorted.filter(x=>x.abc==="A"&&!x.c.off&&x.c.com===0&&x.c.quotes.length<minQ);
 const byCat=CATS.map(([k,n])=>{const xs=items.filter(x=>x.it.cat===k);return{k,n,orc:sum(xs,x=>x.c.orc),prev:sum(xs,x=>x.c.prev),paid:sum(xs,x=>x.c.paid),com:sum(xs,x=>x.c.com),mat:sum(xs,x=>x.c.mat),mo:sum(xs,x=>x.c.mo)}}).filter(x=>x.orc||x.prev);
 const byRoom=[...(p.rooms||[]).map(r=>({id:r.id,n:r.name,r})),{id:null,n:"Geral do projeto"}].map(r=>{const xs=items.filter(x=>(x.it.roomId||null)===r.id);return{...r,orc:sum(xs,x=>x.c.orc),prev:sum(xs,x=>x.c.prev),paid:sum(xs,x=>x.c.paid),n_items:xs.length}});
 const tasks=p.tasks||[];const tdur=sum(tasks,t=>t.dur);const phys=tdur?sum(tasks,t=>(+t.dur||0)*Math.min(100,+t.pct||0))/tdur/100:0;
 const inst=[];(p.invoices||[]).forEach(iv=>(iv.inst||[]).forEach(i=>inst.push({iv,i,due:i.due||iv.date,v:+i.v||0,paid:!!i.paid,paidAt:i.paidAt,sup:S.suppliers[iv.supId]?.name||iv.emitName||"—"})));
 const openInst=inst.filter(x=>!x.paid).sort((a,b)=>(a.due||"").localeCompare(b.due||""));
 const overdue=openInst.filter(x=>x.due&&x.due<today());
 const pendOrders=(p.orders||[]).filter(o=>o.status==="aguardando");
 const r={items,orc,com,paid,prev,mat,mo,contRes,obra:prev+contRes,byCat,byRoom,missingQ,phys,fin:prev?paid/prev:0,inst,openInst,overdue,pendOrders,over:items.filter(x=>x.c.dev>0.5),noNF:sum((p.invoices||[]).filter(i=>i.kind==="Sem nota"),i=>i.total)};
 Object.defineProperty(p,"__pc",{value:{t:p.updatedAt,o:org()?.updatedAt,v:r},enumerable:false,configurable:true,writable:true});
 return r}
function sCurve(p,pc){
 const ts=(p.tasks||[]).filter(t=>t.start&&+t.dur>0);if(!ts.length)return null;
 const st=ts.map(t=>t.start).sort()[0],en=ts.map(t=>addDays(t.start,t.dur)).sort().slice(-1)[0];
 const months=[];let m=st.slice(0,7);const last=(en>today()?en:today()).slice(0,7);while(m<=last&&months.length<36){months.push(m);m=addMonths(m+"-01",1).slice(0,7)}
 const plan=new Array(months.length).fill(0);
 const catTasks={};ts.forEach(t=>{if(t.cat)(catTasks[t.cat]=catTasks[t.cat]||[]).push(t)});
 const spread=(start,dur,v)=>{for(let d=0;d<dur;d++){const mm=addDays(start,d).slice(0,7);const i=months.indexOf(mm);if(i>=0)plan[i]+=v/dur}};
 const total=pc.prev;
 pc.byCat.forEach(c=>{const tt=catTasks[c.k];if(tt){const td=sum(tt,t=>t.dur);tt.forEach(t=>spread(t.start,+t.dur,c.prev*(+t.dur)/td))}else spread(st,Math.max(1,days(st,en)),c.prev)});
 const paidM=new Array(months.length).fill(0);pc.inst.filter(x=>x.paid).forEach(x=>{const mm=(x.paidAt||x.due||"").slice(0,7);let i=months.indexOf(mm);if(i<0&&mm<months[0])i=0;if(i>=0)paidM[i]+=x.v});
 let a=0,b=0;const cumP=plan.map(v=>(a+=v)/(total||1)),cumA=paidM.map((v,i)=>months[i]<=today().slice(0,7)?(b+=v)/(total||1):null);
 return{months,cumP,cumA,plan,paidM,st,en}}

/* ================= engine: viability ================= */
function irPF(g){if(g<=0)return 0;const b=[[5e6,.15],[1e7,.175],[3e7,.2],[Infinity,.225]];let t=0,lo=0;for(const[hi,r]of b){if(g>lo){t+=(Math.min(g,hi)-lo)*r;lo=hi}}return t}
function acqCosts(p,price){const d=p.deal||{},city=p.city||"DF",m=d.mod||"mercado";
 const leilPct=has(d.leil)?+d.leil:+prm(p,"leil"),leil=isLeil(m)?price*leilPct/100:0;
 const rate=(+prm(p,(d.novo?"itbiNovo_":"itbi_")+city)||0)/100;
 const itbiBase=city==="SP"?Math.max(price,+d.valRef||0):price,itbi=itbiBase*rate;
 const cart=has(d.cart)?+d.cart:price*(m==="leilao_judicial"?.8:+prm(p,"cartorio"))/100;
 const adv=has(d.adv)?+d.adv:isLeil(m)?+prm(p,"advLeil"):m==="venda_direta"?4000:+prm(p,"certidoes");
 const deb=+d.deb||0,corrC=m==="mercado"?price*(+d.corrC||0)/100:0,desoc=d.ocup?(+d.desocC||0):0;
 return{leil,leilPct,itbi,rate,itbiBase,cart,adv,deb,corrC,desoc,acq:price+leil+itbi+cart+adv+deb+corrC+desoc}}
function monthsOf(p){const d=p.deal||{};const desocM=d.ocup?(+d.desocM||0):0,obraM=Math.max(1,+d.obraMonths||3),vendaM=Math.max(0,+d.vendaM||0);return{desocM,obraM,vendaM,M:desocM+obraM+vendaM}}
function viab(p,o={}){
 const d=p.deal||{},pc=o.pc||projCalc(p);
 const price=o.price??(+d.price||0),arv=o.arv??(+d.arv||0);const mo=monthsOf(p);const M=Math.max(1,o.months??mo.M);
 const A=acqCosts(p,price);
 const fin=price*(+d.finPct||0)/100,jurosA=has(d.juros)?+d.juros:+prm(p,"juros"),jur=fin*jurosA/100/12*M;
 const holdM=(+d.iptu||0)+(+d.condo||0)+(+d.util||0)+(+d.seguro||0),hold=holdM*M+jur;
 const obra=o.obra??pc.obra;
 const corr=arv*(+prm(p,"corretagem")/100),mkt=+prm(p,"marketing")||0;
 const gross=arv-corr-mkt-A.acq-hold-obra;
 // PF
 const ded=price+A.itbi+A.cart+A.leil+A.corrC+A.deb+obra*(+prm(p,"comprovada")/100);
 const gain=Math.max(0,arv-corr-ded);let isento="";if(d.isUnico&&arv<=440000)isento="único imóvel até R$ 440 mil";else if(d.is180)isento="reinvestimento em 180 dias";
 const irpf=isento?0:irPF(gain),pf=gross-irpf;
 // PJ / SPE lucro presumido
 const pis=arv*prm(p,"pis")/100,cof=arv*prm(p,"cofins")/100,bIR=arv*prm(p,"presIR")/100,irpj=bIR*.15+Math.max(0,bIR-60000)*.10,csll=arv*prm(p,"presCS")/100*.09,taxPJ=pis+cof+irpj+csll;
 const lpj=gross-taxPJ,socios=Math.max(1,+d.socios||1),mdist=Math.max(1,+d.mesesDist||1),perMonth=Math.max(0,lpj)/socios/mdist,divT=perMonth>50000?Math.max(0,lpj)*prm(p,"divRet")/100:0,pj=lpj-divT;
 const mode=p.structure==="PF"?"PF":"PJ",net=mode==="PJ"?pj:pf,tax=mode==="PJ"?taxPJ+divT:irpf;
 const equity=A.acq-fin+obra+holdM*M;
 const roi=equity?net/equity:0,roiA=Math.pow(Math.max(1e-9,1+roi),12/M)-1,margin=arv?net/arv:0;
 const tma=+prm(p,"tma")/100,opp=equity*(Math.pow(1+tma,M/12)-1);
 const cf=new Array(M+1).fill(0);cf[0]-=A.acq-fin;const s0=mo.desocM;for(let m=1;m<=M;m++){cf[m]-=holdM+fin*jurosA/100/12;if(m>s0&&m<=s0+mo.obraM)cf[m]-=obra/mo.obraM}cf[M]+=arv-corr-mkt-fin-tax;
 const irrM=irr(cf),irrA=irrM==null?null:Math.pow(1+irrM,12)-1;
 return{price,arv,M,...mo,months:M,city:p.city,...A,fin,jurosA,jur,holdM,hold,obra,corr,mkt,gross,ded,gain,isento,irpf,pf,pis,cof,irpj,csll,taxPJ,lpj,divT,pj,net,tax,mode,equity,roi,roiA,margin,opp,vsTma:net-opp,cf,irrA,perMonth}}
function irr(cf){const npv=r=>cf.reduce((s,v,i)=>s+v/Math.pow(1+r,i),0);let lo=-.99,hi=1;if(npv(lo)*npv(hi)>0)return null;for(let i=0;i<80;i++){const m=(lo+hi)/2;npv(lo)*npv(m)<=0?hi=m:lo=m}return(lo+hi)/2}
function solve(f,lo,hi){let a=lo,b=hi;if(!(f(a)*f(b)<=0))return null;for(let i=0;i<60;i++){const m=(a+b)/2;f(a)*f(m)<=0?b=m:a=m}return(a+b)/2}
function mao(p,pc){const meta=+prm(p,"meta")/100,arv=+p.deal?.arv||0;if(!arv)return null;return solve(x=>viab(p,{price:x,pc}).net-meta*arv,0,arv*1.5)}
function mao70(p,pc){const arv=+p.deal?.arv||0;if(!arv)return null;return arv*(+prm(p,"k70")/100)-pc.obra}
function breakEven(p,pc){const arv=+p.deal?.arv||0;return solve(x=>viab(p,{arv:x,pc}).net,0,Math.max(arv*3,1e6))}
function realized(p,pc){const s=p.sale||{};if(!+s.finalPrice)return null;const d=p.deal||{};let months;if(d.acqDate&&s.escrituraDate)months=Math.max(1,Math.round(days(d.acqDate,s.escrituraDate)/30.4));return viab(p,{pc,arv:+s.finalPrice,obra:Math.max(pc.paid,pc.com),months})}

/* ================= checklist legal ================= */
const ALL=()=>true;
const CHECK=[
 ["matricula","Matrícula atualizada (até 30 dias), sem ônus, penhora ou indisponibilidade","Aquisição",ALL,"Peça no cartório de registro de imóveis ou pelo ONR (registradores.onr.org.br).",1],
 ["certidoes","Certidões do vendedor e do cônjuge: cíveis, fiscais, trabalhistas e protestos","Aquisição",p=>p.deal.mod==="mercado","Evita fraude contra credores e fraude à execução.",1],
 ["cnd_pj","CNDs da empresa vendedora (federal, FGTS, trabalhista) e contrato social","Aquisição",p=>p.deal.vend==="PJ","Confirme quem pode assinar pela empresa.",1],
 ["debitos","Débitos de condomínio e IPTU levantados","Aquisição",ALL,p=>"Declaração do síndico e certidão de débitos do imóvel"+(p.city==="DF"?" na Receita do DF.":p.city==="SP"?" na Prefeitura de São Paulo.":" na prefeitura."),1],
 ["habite","Habite-se e áreas averbadas conferem com o imóvel","Aquisição",ALL,"Divergência de área atrapalha o financiamento do comprador final.",0],
 ["proposta_banco","Proposta aceita pelo banco e forma de pagamento aprovada","Aquisição",p=>p.deal.mod==="venda_direta","Na Caixa, o imóvel é vendido no estado em que está e a desocupação é do comprador.",1],
 ["edital","Edital lido: comissão, débitos, ocupação e forma de pagamento","Leilão",p=>isLeil(p.deal.mod),"Guarde o PDF do edital em Documentos do imóvel.",1],
 ["processo","Processo consultado: recursos, embargos e intimação do devedor","Leilão",p=>p.deal.mod==="leilao_judicial","Falha de intimação pode anular a arrematação.",1],
 ["consolidacao","Consolidação da propriedade pelo banco averbada na matrícula","Leilão",p=>p.deal.mod==="leilao_extra","Lei 9.514/97. Confira se o devedor foi intimado das datas dos leilões.",1],
 ["auto","Auto de arrematação assinado e guias pagas","Leilão",p=>p.deal.mod==="leilao_judicial","Depois vem a expedição da carta de arrematação.",1],
 ["carta","Carta de arrematação registrada","Leilão",p=>p.deal.mod==="leilao_judicial","No leilão judicial não há escritura.",1],
 ["imissao","Imissão ou reintegração de posse concluída","Leilão",p=>!!p.deal.ocup,"Extrajudicial: reintegração com liminar para desocupar em 60 dias (Lei 9.514, art. 30).",1],
 ["escritura","ITBI pago, escritura lavrada e registrada","Aquisição",p=>p.deal.mod!=="leilao_judicial",p=>p.city==="DF"?"ITBI de 2% (usado) ou 1% (novo) sobre o valor de mercado declarado.":p.city==="SP"?"ITBI de 3% sobre o maior valor entre preço e valor venal de referência.":"Confira alíquota e base na prefeitura.",1],
 ["nbr16280","Plano de reforma (NBR 16280) entregue ao síndico","Obra",p=>p.type!=="casa","Obrigatório em condomínio antes de começar.",1],
 ["art","ART (CREA) ou RRT (CAU) emitida","Obra",ALL,"Exigida com responsável técnico e para o plano da NBR 16280.",1],
 ["licenca","Licença ou alvará de reforma verificado","Obra",ALL,p=>p.city==="DF"?"No DF, reforma sem mudar área nem estrutura dispensa licença (Lei 6.138/2018, art. 23). Confira na administração regional.":p.city==="SP"?"Em São Paulo, alvará quando mudar estrutura, área ou fachada.":"Consulte a prefeitura.",0],
 ["tombamento","Restrições de tombamento verificadas","Obra",p=>p.city==="DF","O Plano Piloto é tombado (IPHAN): fachadas e esquadrias externas seguem regras.",0],
 ["contratos","Contratos com empreiteiros e fornecedores assinados","Obra",ALL,"Escopo, prazo, multa e garantia por escrito.",1],
 ["seguro","Seguro de obra ou de responsabilidade civil","Obra",ALL,"",0],
 ["nfs","Notas e recibos guardados para o custo do imóvel","Fiscal",ALL,"Na PF, a reforma só abate do ganho de capital com nota e declarada no IRPF.",1],
 ["estoque","Imóvel lançado como estoque, não imobilizado","Fiscal",p=>p.structure!=="PF","Solução de Consulta Cosit 95/2026.",1],
 ["ibs","Enquadramento no IBS/CBS verificado","Fiscal",p=>p.structure==="PF"&&(+p.deal.soldPrev||0)>=3,"PF com mais de 3 imóveis vendidos no ano anterior vira contribuinte a partir de 2027 (LC 214/2025, art. 251).",1],
 ["vistoria","Laudo de entrega e termo de vistoria assinados pelo comprador","Venda",ALL,"",0],
 ["darf","IR do ganho de capital pago","Venda",p=>p.structure==="PF","DARF até o último dia útil do mês seguinte à venda, apurado no GCAP.",1]];
const checkFor=p=>CHECK.filter(c=>c[3](p));
const checkDesc=(c,p)=>typeof c[4]==="function"?c[4](p):c[4];

/* ================= factories ================= */
function newRoom(type,name){const d=ROOM_DEF[type]||ROOM_DEF.sala;const r={id:uid(),type,name:name||ROOM_TYPES[type],w:d.w,l:d.l,h:2.6,wet:!!d.wet,revH:d.revH||0,finish:"herdar",state:"regular",openings:[],c:{t:d.t||0,i:d.i||0,lz:d.lz||0,ag:d.ag||0,es:d.es||0,mc:d.mc||0,bc:d.bc||0},svc:{},photos:[],notes:""};
 if(!["fachada","circulacao","varanda"].includes(type))r.openings.push({id:uid(),kind:"porta",w:(type==="banheiro"||type==="servico")?.7:.8,h:2.1,qty:1});
 if(["quarto","sala","cozinha"].includes(type))r.openings.push({id:uid(),kind:"janela",w:type==="sala"?2:1.5,h:1.2,qty:1});
 if(type==="banheiro")r.openings.push({id:uid(),kind:"janela",w:.6,h:.6,qty:1});
 if(type==="varanda")r.openings.push({id:uid(),kind:"vao",w:2.4,h:2.2,qty:1});
 return r}
function mkItem(key,code,roomId){const c=catItem(key);return{id:uid(),roomId:roomId||null,key,cat:c.cat,desc:c.desc,uom:c.unit,mode:"composicao",qtyCode:code,autoCode:code}}
function tplItems(room){return tplFor(room.type).filter(([k])=>catItem(k)).map(([k,code])=>mkItem(k,code,room.id))}
function genItems(){return GEN_TPL.filter(([k])=>catItem(k)).map(([k,code])=>mkItem(k,code,null))}
function defaultTasks(p){const cats=[...new Set((p.items||[]).map(i=>i.cat))];const seq=[["13",5,0],["01",7,0],["03",10,0],["04",10,.6],["02",5,0],["05",7,0],["06",15,0],["10",20,.6],["07",10,0],["08",5,0],["09",5,.5],["11",4,0],["12",3,0]];let d=p.obraStart||today();const t=[];
 seq.forEach(([c,dur,par])=>{if(!cats.includes(c))return;const prev=t[t.length-1];const st=prev&&par?addDays(prev.start,Math.round(prev.dur*(1-par))):d;const task={id:uid(),name:CATN[c],cat:c,roomId:null,start:st,dur,pct:0,deps:prev?[prev.id]:[],resp:""};if(par&&prev)task.deps=prev.deps.slice();t.push(task);d=addDays(st,dur)>d?addDays(st,dur):d});return t}
function recalcDates(p){const byId=Object.fromEntries(p.tasks.map(t=>[t.id,t]));let changed=0;for(let k=0;k<p.tasks.length;k++){p.tasks.forEach(t=>{const ends=(t.deps||[]).map(id=>byId[id]).filter(Boolean).map(x=>addDays(x.start,x.dur));if(ends.length){const mx=ends.sort().slice(-1)[0];if(t.start<mx){t.start=mx;changed++}}})}return changed}
const ROOM_SETS={apartamento:[["sala","Sala"],["cozinha","Cozinha"],["servico","Área de serviço"],["quarto","Quarto 1"],["quarto","Quarto 2"],["banheiro","Banheiro social"],["banheiro","Banheiro suíte"],["circulacao","Circulação"]],casa:[["sala","Sala"],["cozinha","Cozinha"],["servico","Área de serviço"],["quarto","Quarto 1"],["quarto","Quarto 2"],["quarto","Suíte"],["banheiro","Banheiro social"],["banheiro","Banheiro suíte"],["varanda","Varanda"],["circulacao","Circulação"],["fachada","Fachada"]],compacto:[["sala","Sala e cozinha"],["quarto","Quarto"],["banheiro","Banheiro"]]};
function newProject(f){const p={id:uid(),orgId,name:f.name||"Novo projeto",type:f.type||"apartamento",city:f.city||"DF",cidade:f.cidade||"",bairro:f.bairro||"",address:f.address||"",area:+f.area||0,quartos:+f.quartos||0,suites:+f.suites||0,banheiros:+f.banheiros||0,vagas:+f.vagas||0,andar:f.andar||"",matricula:f.matricula||"",condoNome:f.condoNome||"",ano:f.ano||"",
 status:f.status||"Prospecção",structure:f.structure||"PF",partners:f.partners||[],createdAt:Date.now(),createdBy:me.id,obraStart:f.obraStart||addDays(today(),30),params:{},rooms:[],items:genItems(),quotes:[],orders:[],invoices:[],tasks:[],diary:[],files:[],check:{},log:[],
 deal:{mod:f.mod||"mercado",vend:f.vend||"PF",novo:!!f.novo,ocup:!!f.ocup,askPrice:+f.askPrice||0,price:+f.price||0,arv:+f.arv||0,valRef:+f.valRef||0,obraMonths:+f.obraMonths||3,vendaM:+f.vendaM||4,desocM:4,desocC:15000,finPct:0,iptu:Math.round(+prm(null,"iptuM")),condo:f.type==="casa"?0:Math.round(+prm(null,"condoM")),util:Math.round(+prm(null,"utilM")),seguro:0,socios:Math.max(1,(f.partners||[]).length),mesesDist:1,soldPrev:0,corrC:0,deb:0},
 sale:{comps:[],proposals:[]}};
 (f.rooms||[]).forEach(([t,n])=>{const r=newRoom(t,n);p.rooms.push(r);p.items.push(...tplItems(r))});
 if(!p.area)p.area=Math.round(sum(p.rooms,r=>geo(r).A));p.tasks=defaultTasks(p);logp(p,"Projeto criado");return p}
function dupOf(src){const p=clone(normP(clone(src)));const map={};p.id=uid();p.createdAt=Date.now();p.createdBy=me.id;p.rooms.forEach(r=>{const n=uid();map[r.id]=n;r.id=n;r.photos=[];(r.openings||[]).forEach(o=>o.id=uid())});p.items.forEach(i=>{i.roomId=i.roomId?map[i.roomId]:null;i.id=uid()});p.quotes=[];p.orders=[];p.invoices=[];p.diary=[];p.files=[];p.check={};p.ai=null;p.log=[];p.status="Prospecção";p.sale={comps:[],proposals:[]};delete p.deal.acqDate;p.tasks=defaultTasks(p);logp(p,"Projeto criado como cópia de "+src.name);return p}
