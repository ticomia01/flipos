/**
 * Diligência de compra: perguntas por disciplina (origem: app "Flip — Análise de Imóveis").
 * p = peso (1 a 3); b = bloqueador (não se dá lance com ela em aberto); w = por que importa.
 * Os ids (q1…q44) ficam fixos: as respostas salvas apontam para eles.
 */

export const DISCIPLINES = {
  juridico: { label: "Jurídico", who: "advogado" },
  leilao: { label: "Leilão", who: "leiloeiro" },
  mercado: { label: "Mercado", who: "imobiliária" },
  obra: { label: "Obra", who: "engenheiro ou arquiteto" },
  financeiro: { label: "Financeiro", who: "financeiro" },
  governanca: { label: "Governança", who: "sócios" },
} as const;
export type Discipline = keyof typeof DISCIPLINES;

export type Question = {
  id: string;
  d: Discipline;
  p: 1 | 2 | 3;
  b?: boolean;
  q: string;
  w: string;
};

const RAW: Omit<Question, "id">[] = [
  // jurídico
  {
    d: "juridico",
    p: 3,
    b: true,
    q: "Matrícula atualizada dos últimos 30 dias, lida inteira?",
    w: "Penhora, hipoteca, usufruto, inalienabilidade e indisponibilidade só aparecem aqui. Nenhum portal mostra.",
  },
  {
    d: "juridico",
    p: 3,
    b: true,
    q: "Qual o rito: judicial (CPC), extrajudicial (Lei 9.514) ou venda direta?",
    w: "Muda prazo, risco de anulação e quem responde pelas dívidas. O edital manda, não o anúncio.",
  },
  {
    d: "juridico",
    p: 3,
    b: true,
    q: "Há ação anulatória, embargos à arrematação ou recurso pendente?",
    w: "Arremate anulado devolve o dinheiro, mas depois de meses e sem corrigir o custo de oportunidade.",
  },
  {
    d: "juridico",
    p: 3,
    q: "O credor hipotecário ou fiduciário foi intimado do leilão?",
    w: "Falta de intimação é a causa mais comum de anulação.",
  },
  {
    d: "juridico",
    p: 2,
    q: "O devedor mora no imóvel com a família?",
    w: "Bem de família e criança em casa alongam a desocupação. Entra no prazo do cenário.",
  },
  {
    d: "juridico",
    p: 3,
    b: true,
    q: "Dívida de condomínio: quanto é e o edital transfere ao arrematante?",
    w: "Dívida propter rem acompanha o imóvel. Peça declaração ao síndico, não confie no edital.",
  },
  {
    d: "juridico",
    p: 2,
    q: "IPTU e taxas em aberto: quem paga, segundo o edital?",
    w: "Em leilão da Caixa muitas vezes o vendedor quita; em judicial, nem sempre.",
  },
  {
    d: "juridico",
    p: 2,
    q: "A construção está averbada e a área bate com a matrícula?",
    w: "Área a mais sem averbar vira custo de regularização e trava o financiamento do comprador.",
  },
  {
    d: "juridico",
    p: 2,
    q: "Existe locação averbada com cláusula de vigência, posse de terceiro ou usucapião em curso?",
    w: "Locação averbada obriga a respeitar o contrato. Posse de terceiro é briga longa.",
  },
  {
    d: "juridico",
    p: 2,
    q: "Se o proprietário é empresa: fraude à execução, recuperação judicial ou sucessão trabalhista?",
    w: "Passivo de PJ pode alcançar o bem mesmo depois da arrematação.",
  },
  {
    d: "juridico",
    p: 2,
    q: "Em quanto tempo sai a carta de arrematação e o registro?",
    w: "Sem carta registrada você não vende. Esse prazo é parte do prazo do cenário.",
  },
  // leilão
  {
    d: "leilao",
    p: 3,
    b: true,
    q: "O leiloeiro está na lista oficial do tribunal ou do banco?",
    w: "Site clonado de leiloeiro é o golpe mais comum do setor. Confira na fonte oficial.",
  },
  {
    d: "leilao",
    p: 3,
    b: true,
    q: "Edital lido inteiro, com datas e lance mínimo de 1ª e 2ª praça?",
    w: "O que vale é o edital. Portal e anúncio erram e não respondem por isso.",
  },
  {
    d: "leilao",
    p: 2,
    q: "Comissão do leiloeiro: percentual, sobre o quê, e devolve se anular?",
    w: "5% é o padrão, pago pelo arrematante, por fora do lance.",
  },
  {
    d: "leilao",
    p: 2,
    q: "Aceita parcelamento (art. 895 do CPC) e compensa usar?",
    w: "25% à vista e o resto em até 30 meses muda o custo de oportunidade do negócio inteiro.",
  },
  {
    d: "leilao",
    p: 2,
    q: "Alguém tem direito de preferência: condômino, locatário, ex-mutuário?",
    w: "Você ganha o leilão e perde o imóvel depois. Descubra antes.",
  },
  {
    d: "leilao",
    p: 3,
    q: "O edital diz ocupado ou desocupado, e dá imissão na posse?",
    w: "Ocupado sem imissão prevista pode custar de 6 a 24 meses.",
  },
  {
    d: "leilao",
    p: 1,
    q: "Caução para habilitar, prazo de pagamento e forma?",
    w: "Prazo curto com dinheiro preso em outro lugar derruba o lance.",
  },
  {
    d: "leilao",
    p: 1,
    q: "Quantos habilitados no lote?",
    w: "Termômetro de disputa. Define o teto que vale a pena levar.",
  },
  // mercado
  {
    d: "mercado",
    p: 3,
    b: true,
    q: "R$/m² de fechamento no mesmo edifício ou quadra nos últimos 6 meses?",
    w: "Fechamento, não anúncio. Em Brasília o anúncio costuma vir 10 a 15% acima.",
  },
  {
    d: "mercado",
    p: 2,
    q: "Quantos imóveis iguais estão à venda agora na mesma quadra?",
    w: "Concorrência na saída alonga o prazo, e prazo é o que mais come resultado.",
  },
  {
    d: "mercado",
    p: 2,
    q: "Tempo médio de venda nessa faixa de preço e produto?",
    w: "É o número que alimenta o prazo do cenário. Peça o real, não o otimista.",
  },
  {
    d: "mercado",
    p: 2,
    q: "Quem compra esse imóvel na saída, e ele financia?",
    w: "Se o comprador depende de financiamento, documentação e averbação viram gargalo.",
  },
  {
    d: "mercado",
    p: 1,
    q: "O que este tem a mais ou a menos: andar, vista, sol, vaga, reformado?",
    w: "É o que justifica preço acima ou abaixo do R$/m² da quadra.",
  },
  {
    d: "mercado",
    p: 2,
    q: "O condomínio é caro demais para o público-alvo?",
    w: "Condomínio alto derruba o preço de venda mais do que qualquer reforma levanta.",
  },
  {
    d: "mercado",
    p: 2,
    q: "Há obra, rateio ou assembleia aprovada que cai no novo dono?",
    w: "Fachada e elevador aprovados viram conta sua. Peça a última ata.",
  },
  // obra
  {
    d: "obra",
    p: 3,
    b: true,
    q: "Alguém entrou no imóvel? Se não, quem deu a informação de estado?",
    w: "A Caixa não deixa visitar. Porteiro, síndico e vizinho são a fonte possível.",
  },
  {
    d: "obra",
    p: 3,
    q: "O que é reforma e o que é retrofit: estrutura, hidráulica, elétrica, esquadria?",
    w: "Trocar prumada e quadro é outro orçamento e outro prazo.",
  },
  {
    d: "obra",
    p: 3,
    b: true,
    q: "O custo por m² veio de fornecedor real ou é chute?",
    w: "Reforma estourada come o desconto do leilão inteiro. Orce antes do lance.",
  },
  {
    d: "obra",
    p: 2,
    q: "Precisa de projeto, ART/RRT ou aprovação do condomínio e do órgão (NBR 16280)?",
    w: "Aprovação é prazo parado com o capital correndo.",
  },
  {
    d: "obra",
    p: 2,
    q: "O prazo de obra tem folga, e o fornecedor tem multa por atraso?",
    w: "Obra atrasada empurra a venda e some com o resultado.",
  },
  {
    d: "obra",
    p: 2,
    q: "A mudança de layout levanta o preço de venda ou só o custo?",
    w: "Nem toda planta nova volta em R$/m². Teste contra o comparável.",
  },
  {
    d: "obra",
    p: 2,
    q: "Qual a reserva para achado: infiltração, estrutura, instalação antiga?",
    w: "Imóvel de leilão vem fechado há tempo. 10 a 15% de contingência é o mínimo.",
  },
  // financeiro
  {
    d: "financeiro",
    p: 3,
    b: true,
    q: "De onde vem o dinheiro e qual o custo real dele ao mês?",
    w: "É a taxa que entra no cenário. Capital de sócio também tem custo.",
  },
  {
    d: "financeiro",
    p: 3,
    q: "O caixa aguenta lance + ITBI + comissão + obra sem apertar a operação?",
    w: "O risco não é o imóvel, é faltar dinheiro no meio da obra.",
  },
  {
    d: "financeiro",
    p: 2,
    q: "Qual o carrego mensal total e por quantos meses o grupo aguenta pagar?",
    w: "Condomínio, IPTU, seguro e luz. É o relógio do negócio.",
  },
  {
    d: "financeiro",
    p: 2,
    q: "IR na saída: pessoa física ou PJ, cabe redução ou isenção?",
    w: "A estrutura muda o número: PF paga ganho de capital de 15% a 22,5%, PJ no presumido cerca de 6,7% da receita.",
  },
  {
    d: "financeiro",
    p: 3,
    q: "No stress (vender 10% abaixo e levar 6 meses a mais) ainda ganha do banco?",
    w: "Se só fecha no cenário bom, não é negócio, é aposta. Teste no comparador de cenários.",
  },
  {
    d: "financeiro",
    p: 3,
    b: true,
    q: "Qual o teto de lance que ainda bate a meta?",
    w: "Decidido antes, por escrito. No dia do leilão ninguém calcula direito.",
  },
  // governança
  {
    d: "governanca",
    p: 3,
    b: true,
    q: "Quem dá o lance no dia e até quanto? A procuração está pronta?",
    w: "Sem limite escrito e sem procuração, o leilão decide por você.",
  },
  {
    d: "governanca",
    p: 2,
    q: "Como se divide o resultado e quem cobre aporte extra se estourar?",
    w: "Combinado antes vale; combinado depois vira briga de sócio.",
  },
  {
    d: "governanca",
    p: 2,
    q: "Plano B se não vender no prazo: alugar, baixar preço ou permutar?",
    w: "Plano B definido antes evita venda de desespero no mês 18.",
  },
  {
    d: "governanca",
    p: 2,
    q: "Por quanto tempo o grupo aceita o capital parado?",
    w: "Esse número é o prazo máximo do cenário, não o desejável.",
  },
  {
    d: "governanca",
    p: 2,
    q: "Em nome de quem arremata e registra, e qual o efeito tributário?",
    w: "Trocar o titular depois custa ITBI de novo.",
  },
];

export const QUESTIONS: Question[] = RAW.map((x, i) => ({
  id: "q" + (i + 1),
  ...x,
}));
