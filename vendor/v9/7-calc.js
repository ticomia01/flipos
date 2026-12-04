/* ================= módulo: calculadora de orçamento (plug-in) ================= */
const CQ_UF={DF:{n:"Brasília/DF",cub:2416.66,itbi:2,itbiNovo:1},SP:{n:"São Paulo/SP",cub:0,itbi:3,itbiNovo:3},Outra:{n:"Outra UF",cub:0,itbi:3,itbiNovo:3}};
const CQ_OBJ={flip:"Comprar, reformar e vender",comprar_morar:"Comprar e reformar para morar",reformar_morar:"Só reformar para morar"};
const CQ_MOD={mercado:"Mercado (particular ou imobiliária)",venda_direta:"Venda direta de banco",leilao_extra:"Leilão extrajudicial (banco, Lei 9.514)",leilao_judicial:"Leilão judicial"};
const CQ0={nome:"",obj:"flip",mod:"mercado",vend:"PF",comp:"PF",uf:"DF",novo:false,tipo:"apartamento",area:100,preco:500000,valRef:null,vMenor:null,vMaior:null,venda:800000,vAtual:null,
 refMet:"cub",cub:null,rel:1.5,tipol:"residencial",padrao:"medio",turno:"diurno",seca:60,molhada:20,refManual:0,refProj:"",
 obraM:3,vendaM:3,condo:800,extra:0,iptuA:2400,util:150,
 leil:null,itbi:null,cart:null,adv:null,deb:0,ocup:false,desocC:15000,desocM:4,corrC:0,serv:15000,contab:3000,outras:1000,
 finPct:0,jurosA:11,finPrazo:360,corrV:5,comprov:100,isUnico:false,is180:false,oppM:0.9,aluguel:0};
let CQ=(()=>{try{return{...CQ0,...JSON.parse(localStorage.getItem("flipos-calc")||"{}")}}catch(e){return{...CQ0}}})();
let cqSel=[];
function cqSave(){try{localStorage.setItem("flipos-calc",JSON.stringify(CQ))}catch(e){}}
function cqDef(c){const uf=CQ_UF[c.uf]||CQ_UF.Outra;return{
 leil:isLeil(c.mod)?5:0,
 itbi:c.novo?uf.itbiNovo:uf.itbi,
 cart:Math.round((+c.preco||0)*(c.mod==="leilao_judicial"?0.008:0.015)),
 adv:isLeil(c.mod)?10000:c.mod==="venda_direta"?4000:3000,
 cub:uf.cub||2416.66}}
const cqV=(c,k)=>{const v=c[k];return v===null||v===undefined||v===""?cqDef(c)[k]:+v};
function cqCalc(c,o={}){
 c={...c,...o};const n=k=>+c[k]||0;const flip=c.obj==="flip",buy=c.obj!=="reformar_morar";
 const preco=buy?n("preco"):0,area=Math.max(1,n("area"));
 const mult={residencial:1,comercial:1.25}[c.tipol]*{baixo:.8,medio:1,alto:1.2}[c.padrao]*{diurno:1,noturno:1.2}[c.turno];
 const cubM2=cqV(c,"cub")*n("rel")*mult;
 let reforma=c.refMet==="cub"?(n("seca")*0.8+n("molhada")*1.2)*cubM2:c.refMet==="projeto"&&P(c.refProj)?projCalc(P(c.refProj)).obra:n("refManual");
 if(o.refF)reforma*=o.refF;
 const leil=preco*cqV(c,"leil")/100,itbiBase=c.uf==="SP"?Math.max(preco,n("valRef")):preco,itbi=buy?itbiBase*cqV(c,"itbi")/100:0;
 const cart=buy?cqV(c,"cart"):0,adv=buy?cqV(c,"adv"):0,deb=buy?n("deb"):0,corrC=preco*n("corrC")/100,desoc=buy&&c.ocup?n("desocC"):0;
 const acq=preco+leil+itbi+cart+adv+deb+corrC+desoc;
 const M=(buy&&c.ocup?n("desocM"):0)+n("obraM")+(flip?n("vendaM"):0);
 const holdM=n("condo")+n("extra")+n("iptuA")/12+n("util");
 const hold=c.obj==="reformar_morar"?0:holdM*M;
 const fin=preco*n("finPct")/100,jur=fin*n("jurosA")/1200*M;
 const outros=n("serv")+(flip?n("contab"):0)+n("outras");
 const aluguel=flip?0:n("aluguel")*((buy&&c.ocup?n("desocM"):0)+n("obraM"));
 const total=acq+reforma+hold+jur+outros+aluguel;
 const equity=Math.max(1,total-fin);
 const r={c,flip,buy,preco,area,cubM2,reforma,leil,itbi,cart,adv,deb,corrC,desoc,acq,M,holdM,hold,fin,jur,outros,aluguel,total,equity};
 if(flip){const venda=o.venda??n("venda");const corr=venda*n("corrV")/100;const bruto=venda-corr-total;
  let tax=0,ganho=0,isento="";
  if(c.comp==="PF"){const custoFiscal=preco+itbi+cart+leil+corrC+deb+(reforma+n("serv"))*n("comprov")/100;ganho=Math.max(0,venda-corr-custoFiscal);
   if(c.isUnico&&venda<=440000)isento="Único imóvel vendido por até R$ 440 mil";else if(c.is180)isento="Reinvestimento em residência em 180 dias";tax=isento?0:irPF(ganho)}
  else{const bIR=venda*.08;tax=venda*.0365+bIR*.15+Math.max(0,bIR-60000)*.10+venda*.12*.09}
  const net=bruto-tax,opp=equity*(Math.pow(1+n("oppM")/100,M)-1);
  Object.assign(r,{venda,corr,bruto,ganho,tax,isento,net,opp,res:net-opp,roi:net/equity,roiA:M>0?Math.pow(Math.max(1e-9,1+net/equity),12/M)-1:0,margin:venda?net/venda:0,bank:opp/equity})}
 else if(c.obj==="comprar_morar"){const venda=n("venda");const i=n("jurosA")/1200,N=Math.max(1,n("finPrazo"));
  Object.assign(r,{venda,ganho:venda-total,desc:venda?(venda-total)/venda:0,m2:total/area,m2Mkt:venda/area,sac:fin?fin/N+fin*i:0,price:fin?(i?fin*i/(1-Math.pow(1+i,-N)):fin/N):0})}
 else{const vA=n("vAtual"),vD=n("venda");Object.assign(r,{vA,venda:vD,valoriz:vD-vA,roiRef:total?(vD-vA)/total:0,m2:total/area})}
 return r}
function cqMao(c){const meta=+prm(null,"meta")/100;if(c.obj!=="flip"||!+c.venda)return null;return solve(x=>cqCalc(c,{preco:x}).net-meta*c.venda,0,+c.venda*1.5)}
function cqBE(c){if(c.obj!=="flip")return null;return solve(x=>cqCalc(c,{venda:x}).net,0,Math.max(+c.venda*3,1e6))}
function cqNotes(c){const N=[];const m=c.mod;
 if(c.obj!=="reformar_morar"){
 if(m==="leilao_judicial")N.push(["Leilão judicial","Comissão do leiloeiro definida no edital (normalmente 5%). Débitos de IPTU anteriores se sub-rogam no preço (CTN art. 130, parágrafo único); condomínio depende do edital. Dá para parcelar (CPC art. 895: 25% de entrada e até 30 parcelas). Sem escritura: o registro é da carta de arrematação. Conte o prazo de imissão na posse."]);
 if(m==="leilao_extra")N.push(["Leilão extrajudicial","Imóvel retomado por alienação fiduciária (Lei 9.514/97). Comissão de 5% paga pelo comprador. Em leilões da Caixa, condomínio e IPTU atrasados ficam com o comprador. Se ocupado, a desocupação é do comprador, por reintegração de posse (liminar em 60 dias, art. 30)."]);
 if(m==="venda_direta")N.push(["Venda direta de banco","Sem leiloeiro. Na Caixa, o imóvel é vendido no estado em que está, a desocupação é do comprador e débitos seguem o edital. Financiamento e FGTS dependem do imóvel e exigem análise de crédito antes da proposta."]);
 if(m==="mercado")N.push(["Mercado","Corretagem da compra normalmente é paga pelo vendedor. Verifique matrícula, ônus e débitos de condomínio e IPTU antes de assinar."]);
 N.push(["Vendedor "+c.vend,c.vend==="PJ"?"Peça CNDs da empresa (federal, trabalhista, FGTS) e o contrato social de quem assina. Venda por PJ pode ter IBS/CBS embutido no preço a partir de 2027.":"Peça certidões do vendedor e do cônjuge (cíveis, fiscais, trabalhistas, protestos) para evitar fraude contra credores."]);
 N.push(["Comprador "+c.comp,c.comp==="PJ"?"O imóvel entra como estoque (Cosit 95/2026) e a venda é tributada no lucro presumido, cerca de 6,7% da receita. Integralizar imóvel de PF numa empresa imobiliária não tem imunidade de ITBI (CF art. 156, §2º, I).":"Na venda paga IR sobre ganho de capital de 15% a 22,5%. Reforma só abate com nota fiscal e declaração no IRPF. A partir de 2027, mais de 3 imóveis vendidos no ano anterior tornam a PF contribuinte de IBS/CBS."]);
 if(c.uf==="DF")N.push(["ITBI DF","2% para usados e 1% para novos na primeira transmissão. Desde dez/2025 a base é o valor de mercado declarado, não a tabela do GDF."]);
 if(c.uf==="SP")N.push(["ITBI São Paulo","3% sobre o maior valor entre o preço e o valor venal de referência."]);}
 if(c.refMet==="cub")N.push(["Estimativa por CUB","Método da sua planilha: CUB × relação custo/CUB × tipologia × padrão × turno, com peso 0,8 na área seca e 1,2 na molhada. CUB-DF R8-N out/2026: R$ 2.416,66 (Sinduscon-DF). É uma ordem de grandeza; o orçamento por cômodo do projeto é o número para decidir."]);
 return N}
const QF=(k,l,o={})=>{const id="cq_"+k,v=CQ[k],t=o.t||"n";
 if(t==="sel")return`<div class="${o.full?"full":""}"><label for="${id}">${l}</label><select id="${id}" data-cq="${k}">${o.opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?"selected":""}>${esc(b)}</option>`).join("")}</select></div>`;
 if(t==="chk")return`<div style="align-self:end"><label style="display:flex;align-items:center;color:var(--ink);font-size:14px"><input type="checkbox" id="${id}" data-cq="${k}" ${v?"checked":""}>${l}</label></div>`;
 if(t==="txt")return`<div class="${o.full?"full":""}"><label for="${id}">${l}</label><input id="${id}" data-cq="${k}" data-txt="1" value="${esc(v??"")}" placeholder="${esc(o.ph||"")}"></div>`;
 return`<div><label for="${id}">${l}</label><input id="${id}" data-cq="${k}" type="number" step="any" inputmode="decimal" value="${v??""}" placeholder="${esc(o.ph??"")}"></div>`};
function vCalc(){const c=CQ,d=cqDef(c),flip=c.obj==="flip",buy=c.obj!=="reformar_morar";const saved=Object.values(S.calcs||{}).filter(x=>x.orgId===orgId).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 return`<section class="view"><div class="head"><div><p class="eyebrow">[ calculadora · módulo ]</p><h1>Calculadora<b>de orçamento</b></h1><p class="sub">Uma ideia rápida do negócio antes de abrir um projeto: compra (mercado, banco ou leilão), reforma por m² e resultado para vender ou para morar.</p></div><div class="acts"><button class="ghost" type="button" data-act="cqReset">Limpar</button><button class="ghost edit-only" type="button" data-act="cqSaveSc">Salvar cenário</button><button class="btn edit-only" type="button" data-act="cqProject">Criar projeto</button></div></div>
 <div class="seg" style="margin-bottom:28px">${Object.entries(CQ_OBJ).map(([k,l])=>`<button type="button" data-act="cqObj" data-v="${k}" aria-pressed="${c.obj===k}">${l}</button>`).join("")}</div>
 <div class="grid2" style="margin-top:0;align-items:start"><div style="display:grid;gap:34px">
 ${buy?`<section class="sec"><h2>Compra</h2><div class="form" style="margin-top:14px">${QF("mod","Modalidade",{t:"sel",opts:Object.entries(CQ_MOD),full:1})}${QF("vend","Vendedor",{t:"sel",opts:[["PF","Pessoa física"],["PJ","Pessoa jurídica"]]})}${QF("comp","Comprador",{t:"sel",opts:[["PF","Pessoa física"],["PJ","Pessoa jurídica"]]})}${QF("uf","Local",{t:"sel",opts:Object.entries(CQ_UF).map(([k,v])=>[k,v.n])})}${QF("tipo","Tipo",{t:"sel",opts:[["apartamento","Apartamento"],["casa","Casa"]]})}${QF("novo","Imóvel novo (1ª transmissão)",{t:"chk"})}${QF("ocup","Imóvel ocupado",{t:"chk"})}</div></section>`:""}
 <section class="sec"><h2>Imóvel e valores</h2><div class="form" style="margin-top:14px">${QF("nome","Nome ou endereço",{t:"txt",full:1,ph:"Ex.: SQN 710, bloco A"})}${QF("area","Área (m²)")}${buy?QF("preco",isLeil(c.mod)?"Lance (R$)":"Preço de compra (R$)"):QF("vAtual","Valor atual do imóvel (R$)")}${buy&&c.uf==="SP"?QF("valRef","Valor venal de referência (R$)"):""}${QF("venda",flip?"Preço de venda (R$)":"Valor de mercado após a reforma (R$)")}${flip?QF("vMenor","Valor comercial menor (R$)",{ph:"opcional"})+QF("vMaior","Valor comercial maior (R$)",{ph:"opcional"}):""}</div>
 <p class="fine">R$/m²: ${buy?"compra "+R(c.preco/(c.area||1))+" · ":""}${flip?"venda":"mercado"} ${R(c.venda/(c.area||1))}</p></section>
 <section class="sec"><h2>Reforma</h2><div class="seg" style="margin-top:12px">${[["cub","Por m² (CUB)"],["manual","Valor fechado"],["projeto","De um projeto"]].map(([k,l])=>`<button type="button" data-act="cqRef" data-v="${k}" aria-pressed="${c.refMet===k}">${l}</button>`).join("")}</div><div class="form" style="margin-top:14px">
 ${c.refMet==="cub"?`${QF("seca","Área seca a reformar (m²)")}${QF("molhada","Área molhada a reformar (m²)")}${QF("padrao","Padrão",{t:"sel",opts:[["baixo","Baixo (0,8)"],["medio","Médio (1,0)"],["alto","Alto (1,2)"]]})}${QF("tipol","Tipologia",{t:"sel",opts:[["residencial","Residencial (1,0)"],["comercial","Comercial (1,25)"]]})}${QF("turno","Turno",{t:"sel",opts:[["diurno","Diurno (1,0)"],["noturno","Noturno (1,2)"]]})}${QF("cub","CUB R$/m²",{ph:N(d.cub,2)})}${QF("rel","Relação custo/CUB")}`:c.refMet==="manual"?QF("refManual","Valor total da reforma (R$)"):QF("refProj","Projeto",{t:"sel",opts:[["","Escolha…"],...projs().map(p=>[p.id,p.name])],full:1})}
 ${QF("obraM","Tempo de obra (meses)")}${QF("serv","Projetos, ART e serviços (R$)")}</div></section>
 ${buy?`<section class="sec"><h2>Custos da compra</h2><p class="fine" style="margin-top:4px">Campos vazios usam o valor automático da modalidade e do local, mostrado em cinza.</p><div class="form" style="margin-top:10px">${isLeil(c.mod)?QF("leil","Comissão do leiloeiro (%)",{ph:d.leil}):""}${QF("itbi","ITBI (%)",{ph:d.itbi})}${QF("cart",c.mod==="leilao_judicial"?"Carta de arrematação e registro (R$)":"Escritura e registro (R$)",{ph:d.cart})}${QF("adv",isLeil(c.mod)?"Advogado e assessoria (R$)":"Certidões e assessoria (R$)",{ph:d.adv})}${QF("deb","Débitos assumidos: condomínio, IPTU (R$)")}${c.mod==="mercado"?QF("corrC","Corretagem na compra (%)"):""}${c.ocup?QF("desocC","Custo de desocupação (R$)")+QF("desocM","Prazo de desocupação (meses)"):""}</div></section>`:""}
 <section class="sec"><h2>${c.obj==="reformar_morar"?"Durante a obra":"Carregamento"}</h2><div class="form" style="margin-top:14px">${flip?QF("vendaM","Tempo até vender após a obra (meses)"):""}${c.obj!=="reformar_morar"?QF("condo","Condomínio/mês (R$)")+QF("extra","Taxa extra/mês (R$)")+QF("iptuA","IPTU anual (R$)")+QF("util","Água, luz e gás/mês (R$)"):""}${!flip?QF("aluguel","Aluguel pago enquanto não mora (R$/mês)"):""}${QF("outras","Outras despesas (R$)")}${flip?QF("contab","Contador e IR (R$)"):""}</div></section>
 ${buy?`<section class="sec"><h2>Financiamento</h2><div class="form" style="margin-top:14px">${QF("finPct","Financiado (% do preço)")}${QF("jurosA","Juros (% a.a.)")}${!flip?QF("finPrazo","Prazo (meses)"):""}</div></section>`:""}
 ${flip?`<section class="sec"><h2>Venda e impostos</h2><div class="form" style="margin-top:14px">${QF("corrV","Corretagem na venda (%)")}${c.comp==="PF"?QF("comprov","Reforma comprovada com nota (%)")+QF("isUnico","Único imóvel, venda até R$ 440 mil",{t:"chk"})+QF("is180","Vai reinvestir em residência em 180 dias",{t:"chk"}):""}${QF("oppM","Custo de oportunidade (% a.m.)")}</div></section>`:""}
 </div><div id="cqOut" style="position:sticky;top:16px">${cqOut()}</div></div>
 <section style="margin-top:48px"><div class="acts" style="justify-content:space-between;margin-bottom:14px"><h2>Cenários salvos</h2><span class="c" style="font-size:12px">Marque até 4 para comparar</span></div>
 ${saved.length?`<div class="scroll"><table><thead><tr><th></th><th>Cenário</th><th>Objetivo</th><th>Compra</th><th class="num">Investimento</th><th class="num">Resultado</th><th>Salvo em</th><th></th></tr></thead><tbody>${saved.map(s=>{const r=cqCalc({...CQ0,...s.data});return`<tr><td><input type="checkbox" data-act="cqPick" data-id="${s.id}" ${cqSel.includes(s.id)?"checked":""} aria-label="Comparar"></td><td class="w"><b style="font-weight:600">${esc(s.name)}</b></td><td>${esc(CQ_OBJ[s.data.obj])}</td><td class="c">${r.buy?esc(CQ_MOD[s.data.mod])+" · "+esc(s.data.vend)+"→"+esc(s.data.comp):"—"}</td><td class="num">${R(r.total)}</td><td class="num ${(r.net??r.ganho??r.valoriz)<0?"lo":""}">${R(r.net??r.ganho??r.valoriz)}</td><td class="c">${new Date(s.createdAt).toLocaleDateString("pt-BR")}</td><td><button class="mini" type="button" data-act="cqLoad" data-id="${s.id}">Abrir</button> <button class="x edit-only" type="button" data-act="cqDel" data-id="${s.id}" aria-label="Excluir">×</button></td></tr>`}).join("")}</tbody></table></div>${cqCompare(saved)}`:`<p class="c">Nenhum cenário salvo. Ajuste os números e clique em “Salvar cenário”.</p>`}</section></section>`}
function cqCompare(saved){const xs=cqSel.map(id=>saved.find(s=>s.id===id)).filter(Boolean);if(xs.length<2)return"";const rs=xs.map(s=>cqCalc({...CQ0,...s.data}));
 const rows=[["Objetivo",r=>esc(CQ_OBJ[r.c.obj])],["Modalidade",r=>r.buy?esc(CQ_MOD[r.c.mod]):"—"],["Compra",r=>R(r.preco)],["Custos da compra",r=>R(r.acq-r.preco)],["Reforma",r=>R(r.reforma)],["Carregamento e juros",r=>R(r.hold+r.jur)],["Investimento total",r=>R(r.total)],["Prazo",r=>r.M+" meses"],["Impostos na venda",r=>r.flip?R(r.tax):"—"],["Resultado",r=>`<b>${R(r.net??r.ganho??r.valoriz)}</b>`],["Margem / desconto",r=>r.flip?PC(r.margin):r.desc!=null?PC(r.desc):PC(r.roiRef)],["Depois do custo de oportunidade",r=>r.flip?R(r.res):"—"]];
 return`<div class="scroll" style="margin-top:24px"><table><thead><tr><th>Comparação</th>${xs.map(s=>`<th class="num">${esc(s.name)}</th>`).join("")}</tr></thead><tbody>${rows.map(([l,f])=>`<tr><td>${l}</td>${rs.map(r=>`<td class="num">${f(r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
function cqOut(){const r=cqCalc(CQ),c=CQ;const parts=[["Compra e custos",r.acq],["Reforma",r.reforma],["Carregamento e juros",r.hold+r.jur],["Outros",r.outros+r.aluguel]].filter(x=>x[1]>0);const tot=sum(parts,x=>x[1])||1;
 const bar=`<div style="display:flex;height:6px;margin:16px 0 8px;gap:2px">${parts.map(([,v],i)=>`<i style="flex:${v/tot};background:${i===1?"var(--teal)":i===0?"var(--ink)":"var(--line2)"}"></i>`).join("")}</div><div class="legend" style="margin-top:6px">${parts.map(([l,v],i)=>`<span style="--x:1">${l} ${PC(v/tot)}</span>`).join("")}</div>`;
 const L=(a,b,cls="")=>`<div class="ln ${cls}"><span>${a}</span><span>${b}</span></div>`;
 let h=`<section class="sec ${r.flip?(r.net>=0?"t":"c"):""}"><header><h2>Resultado</h2><span>${r.M} meses</span></header>`;
 if(r.flip){const mao=cqMao(c),be=cqBE(c),meta=+prm(null,"meta")/100;
  h+=`<div class="kpis" style="border-top:0">${kpi("Lucro líquido",R(r.net),c.comp==="PF"?"após IR de pessoa física":"após impostos da PJ",r.net<0?"lo":"",true)}${kpi("Margem",PC(r.margin),"meta "+PC(meta),r.margin<meta?"lo":"hi")}${kpi("ROI",PC(r.roi),PC(r.roiA)+" ao ano")}${kpi("Contra aplicar",R(r.res),"lucro − rendimento "+R(r.opp),r.res<0?"lo":"")}</div>${bar}
  <div style="margin-top:14px">${L(isLeil(c.mod)?"Lance":"Compra",R(r.preco))}${r.leil?L("Comissão do leiloeiro",R(r.leil)):""}${L("ITBI",R(r.itbi))}${L(c.mod==="leilao_judicial"?"Carta de arrematação e registro":"Escritura e registro",R(r.cart))}${L("Assessoria e certidões",R(r.adv))}${r.deb?L("Débitos assumidos",R(r.deb)):""}${r.corrC?L("Corretagem na compra",R(r.corrC)):""}${r.desoc?L("Desocupação",R(r.desoc)):""}${L("Reforma",R(r.reforma)+(c.refMet==="cub"?` <span class="c">(${R(r.cubM2)}/m²)</span>`:""))}${L(`Carregamento (${R(r.holdM)}/mês × ${r.M})`,R(r.hold))}${r.jur?L("Juros do financiamento",R(r.jur)):""}${L("Serviços e outras",R(r.outros))}${L("Investimento total",R(r.total),"t")}${L("Venda",R(r.venda))}${L("Corretagem",`− ${R(r.corr)}`)}${L("Lucro antes de impostos",R(r.bruto))}${L(c.comp==="PF"?(r.isento?"IR isento: "+esc(r.isento):`IR sobre ganho de ${R(r.ganho)}`):"PIS, COFINS, IRPJ e CSLL (presumido)",`− ${R(r.tax)}`)}${L("Lucro líquido",R(r.net),"t")}</div>
  <h3 style="margin-top:22px">Se vender pelo valor comercial</h3>${[["Menor",c.vMenor],["Médio",c.vMenor&&c.vMaior?(+c.vMenor+ +c.vMaior)/2:null],["Maior",c.vMaior],["Seu preço",c.venda]].filter(x=>+x[1]).map(([l,v])=>{const x=cqCalc(c,{venda:+v});return L(`${l} · ${R(v)}`,`${R(x.net)} · ${PC(x.margin)}`)}).join("")}
  ${[["Reforma 20% mais cara",{refF:1.2}],["Venda 10% menor",{venda:r.venda*.9}]].map(([l,o])=>{const x=cqCalc(c,o);return L(l,`${R(x.net)} · ${PC(x.margin)}`)}).join("")}
  <div class="kpis" style="margin-top:18px">${kpi(isLeil(c.mod)?"Lance máximo":"Oferta máxima",mao==null?"—":R(mao),"para a meta de margem",mao!=null&&r.preco>mao?"lo":"")}${kpi("Venda de equilíbrio",be==null?"—":R(be),"lucro zero")}</div>`}
 else if(c.obj==="comprar_morar"){
  h+=`<div class="kpis" style="border-top:0">${kpi("Custo total para morar",R(r.total),R(r.m2)+"/m²","",true)}${kpi("Valor de mercado",R(r.venda),R(r.m2Mkt)+"/m²")}${kpi("Ganho patrimonial",R(r.ganho),PC(r.desc)+" abaixo do mercado",r.ganho<0?"lo":"hi")}${r.fin?kpi("1ª parcela",R(r.sac),"SAC · Price "+R(r.price)):""}</div>${bar}
  <div style="margin-top:14px">${L("Compra",R(r.preco))}${L("Custos da compra",R(r.acq-r.preco))}${L("Reforma",R(r.reforma))}${L(`Condomínio, IPTU e contas até mudar (${r.M} meses)`,R(r.hold))}${r.aluguel?L("Aluguel pago até mudar",R(r.aluguel)):""}${r.jur?L("Juros até mudar",R(r.jur)):""}${L("Serviços e outras",R(r.outros))}${L("Custo total",R(r.total),"t")}${r.fin?L("Valor financiado",R(r.fin))+L("Entrada e custos à vista",R(r.total-r.fin)):""}</div>`}
 else{h+=`<div class="kpis" style="border-top:0">${kpi("Custo da reforma",R(r.total),R(r.m2)+"/m²","",true)}${kpi("Valorização",R(r.valoriz),r.vA?R(r.vA)+" → "+R(r.venda):"informe o valor atual",r.valoriz<r.total?"lo":"hi")}${kpi("Retorno da reforma",PC(r.roiRef),"valorização ÷ custo")}</div>${bar}
  <div style="margin-top:14px">${L("Reforma",R(r.reforma))}${L("Serviços e outras",R(r.outros))}${r.aluguel?L("Aluguel durante a obra",R(r.aluguel)):""}${L("Custo total",R(r.total),"t")}</div>`}
 h+=`</section><section class="sec" style="margin-top:28px"><h2>Pontos de atenção</h2>${cqNotes(c).map(([t,x])=>`<div class="ai"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join("")}<p class="fine">Estimativa para decisão inicial, não substitui contador nem advogado. Abra um projeto para orçar por cômodo e acompanhar a obra.</p></section>`;
 return h}
function cqToProject(c){const r=cqCalc(c);const t=c.tipo==="casa"?"casa":"apartamento";
 const p=newProject({name:c.nome||(CQ_OBJ[c.obj]+" "+new Date().toLocaleDateString("pt-BR")),type:c.tipo,city:c.uf,area:c.area,price:r.preco,arv:+c.venda||0,valRef:+c.valRef||0,mod:c.mod,vend:c.vend,novo:c.novo,ocup:c.ocup,structure:c.comp==="PJ"?"PJ":"PF",obraMonths:+c.obraM||3,vendaM:c.obj==="flip"?(+c.vendaM||0):0,status:"Em análise",rooms:ROOM_SETS[t]});
 Object.assign(p.deal,{desocM:+c.desocM||0,desocC:+c.desocC||0,finPct:+c.finPct||0,juros:+c.jurosA||"",iptu:Math.round((+c.iptuA||0)/12),condo:(+c.condo||0)+(+c.extra||0),util:+c.util||0,deb:+c.deb||0,corrC:+c.corrC||0,calcRef:Math.round(r.reforma),isUnico:!!c.isUnico,is180:!!c.is180});
 if(has(c.leil))p.deal.leil=+c.leil;if(has(c.cart))p.deal.cart=+c.cart;if(has(c.adv))p.deal.adv=+c.adv;
 p.area=+c.area||p.area;p.notes=`Criado pela calculadora: ${CQ_OBJ[c.obj]}${r.buy?", "+CQ_MOD[c.mod]+", "+c.vend+" → "+c.comp:""}. Reforma estimada ${R(r.reforma)}; o orçamento por cômodo substitui essa estimativa.`;p.calc=clone(c);logp(p,"Criado a partir da calculadora");return p}
document.addEventListener("input",e=>{const el=e.target;if(!el.dataset||el.dataset.cq==null||el.type==="checkbox"||el.tagName==="SELECT")return;const k=el.dataset.cq;CQ[k]=el.dataset.txt?el.value:(el.value===""?(k in cqDef(CQ)||["valRef","vMenor","vMaior","vAtual"].includes(k)?null:0):+el.value);cqSave();const o=$("cqOut");if(o)o.innerHTML=cqOut()});
document.addEventListener("change",e=>{const el=e.target;if(!el.dataset||el.dataset.cq==null)return;if(el.type==="checkbox")CQ[el.dataset.cq]=el.checked;else if(el.tagName==="SELECT")CQ[el.dataset.cq]=el.value;else return;if(el.dataset.cq==="mod"){CQ.leil=null;CQ.adv=null;CQ.cart=null}if(el.dataset.cq==="uf"||el.dataset.cq==="novo")CQ.itbi=null;cqSave();render()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act;
 if(a==="cqObj"){CQ.obj=b.dataset.v;cqSave();render()}
 else if(a==="cqRef"){CQ.refMet=b.dataset.v;cqSave();render()}
 else if(a==="cqReset"){CQ={...CQ0};cqSave();render()}
 else if(a==="cqSaveSc"){const name=CQ.nome||(CQ_OBJ[CQ.obj]+(CQ.obj!=="reformar_morar"?" · "+CQ_MOD[CQ.mod]:""));put("calcs",{id:uid(),orgId,name,data:clone(CQ),createdAt:Date.now(),by:me.id});toast("Cenário salvo")}
 else if(a==="cqLoad"){const s=S.calcs[b.dataset.id];if(s){CQ={...CQ0,...clone(s.data)};cqSave();render();window.scrollTo(0,0)}}
 else if(a==="cqDel"){del("calcs",b.dataset.id);cqSel=cqSel.filter(x=>x!==b.dataset.id);toast("Cenário excluído",1)}
 else if(a==="cqPick"){const id=b.dataset.id;cqSel=b.checked?[...cqSel,id].slice(-4):cqSel.filter(x=>x!==id);render()}
 else if(a==="cqProject"){if(!can("obra"))return;const p=cqToProject(CQ);p.orgId=orgId;put("projects",p);go("p",p.id,"viabilidade");toast("Projeto criado a partir da calculadora")}
});

