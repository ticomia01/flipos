<!-- Exportado de https://claude.ai/artifact/2GXqaYDDV59854vsYhzJxa em 2026-12-04 -->
Plano do app comercial FlipOS
 · 
Resumo
O FlipOS comercial é um único webapp que acompanha um imóvel do anúncio até a venda: achar, avaliar, comprar, reformar e vender, com o lucro projetado sempre à vista. Hoje esse caminho está espalhado entre o FlipOS ERP de obras (v9), o FlipOS Minimal, o app Flip — Análise de Imóveis e os dois códigos DeepSeek. A recomendação é reconstruir do zero numa base SaaS real e trazer de cada peça só o que já está provado: o motor de obra e as regras fiscais do v9, a diligência, os cenários e a busca do Flip, a linguagem visual aprovada e os fluxos de canteiro do DeepSeek.
O público são três perfis: o investidor (flip, renda, revenda), o construtor/empreiteiro (gestão de obra) e o arquiteto (projeto, orçamento e acompanhamento para clientes). O produto se apresenta para os três a partir do mesmo objeto, o Imóvel, que muda de fase.
Decisões recomendadas, para aprovar:
Stack: Next.js + Supabase (região São Paulo) + Vercel, cobrança pela Asaas (Pix Automático, cartão e boleto, com nota fiscal de serviço automática).
Plano grátis completo, limitado por volume: 1 usuário, 1 imóvel ativo em obra, todos os módulos. O pago cobra por usuário (mínimo 1) e libera vários imóveis, equipe simultânea e módulos novos.
IA só pela chave do próprio usuário (BYOK), com vários provedores ao mesmo tempo. A plataforma não paga IA de ninguém, o que mantém o grátis sustentável.
A "junta de especialistas" nasce das seis disciplinas da diligência do Flip (jurídico, leilão, mercado, obra, financeiro, governança): um agente de IA por disciplina responde o que dá para pesquisar, marca risco ou oportunidade e deixa para a equipe só o que exige gente. A IA nunca calcula o lucro; quem calcula é o motor testado.
MVP em cerca de 12 semanas: Calculadora, Avaliar e Obra no mesmo imóvel, com login, cobrança e BYOK. O Radar entra no MVP no formato do app Flip (buscas salvas que abrem as fontes oficiais já filtradas, mais triagem rápida); a coleta automática de anúncios fica para a fase 2.
Produto e módulos
Tudo gira em torno de um objeto só, o Imóvel, que avança por fases; cada módulo é uma tela dessa mesma ficha, e não um app separado. Assim o número calculado na Calculadora vira a base da Avaliação, que vira o orçamento da Obra, que vira o resultado real na Venda, sem redigitar nada.
O ciclo de vida do Imóvel:
Oportunidade: entrou pelo Radar, por um link colado ou cadastro manual.
Em análise: Calculadora rápida e depois Avaliação completa com a junta de IA.
Em negociação / arremate: proposta, lance máximo, documentos e prazos do edital.
Comprado: escritura, ITBI, registro, imissão na posse ou desocupação.
Em obra: orçamento por cômodo, compras, notas, cronograma, diário.
À venda: preço, anúncios, visitas, propostas.
Vendido: apuração do lucro real, impostos, comparação com o previsto.
Quem quer só vender (sem reforma) pula a fase 5. O arquiteto ou construtor que atende um cliente começa direto na fase 5.
Módulo
 | O que faz
 | Para quem
 | Origem
 | 
Radar (buscar oportunidades)
 | Lista imóveis de leilão, venda direta de banco e mercado por cidade, tipo (apto, casa, lote, sala, loja, galpão, rural), preço e desconto; alertas por filtro salvo; importa um anúncio por link ou PDF do edital (base: buscas e fontes do Flip)
 | Investidor
 | Novo
 | 
Calculadora
 | Especulação em 1 minuto: compra, reforma por CUB ou m², custos, venda, lucro, ROI, lance máximo; cenários lado a lado
 | Todos
 | v9 + Flip (cenários, metas, triagem) + DeepSeek (modo morar)
 | 
Avaliar e comprar
 | Viabilidade completa PF × PJ, due diligence (matrícula, ônus, débitos, ocupação), riscos do edital, parecer da junta de IA com nota de 0 a 10, checklist de compra por modalidade
 | Investidor, corretor
 | v9 (viabilidade) + Flip (diligência, teto de lance)
 | 
Obra
 | Cômodos com parâmetros, orçamento com orçado / comprometido / pago / previsto, fornecedores, cotações, compras, notas e recibos, cronograma, diário com fotos, checklist NBR 16280
 | Construtor, arquiteto, investidor
 | v9 + DeepSeek (propostas A/B/C, diário)
 | 
Venda
 | Preço de anúncio por comparáveis, funil de visitas e propostas, apuração final e dossiê do imóvel
 | Investidor
 | Novo (fase 3)
 | 
Carteira
 | Todos os imóveis, capital alocado, giro, ROI anualizado, acerto das previsões
 | Investidor (pago)
 | v9 (5-global)
 | 
Base de conhecimento
 | Parâmetros por cidade (ITBI, CUB, cartório, alíquotas), versionados com fonte e vigência
 | Todos
 | v9 (1-core, regras)
 | 
Os módulos são liga/desliga por conta, como a Calculadora já é no v9. É essa mesma chave que, no plano pago, libera módulos novos sem novo deploy.
Modelo comercial
O grátis tem tudo, mas para uma pessoa e um imóvel em execução; o pago cobra por usuário e libera escala e equipe. Limitar por volume, e não por função, deixa o usuário grátis provar o produto inteiro e esbarrar no limite justamente quando o negócio dele cresce.
Recurso
 | Grátis
 | Pro (por usuário/mês)
 | 
Usuários
 | 1
 | A partir de 1, quantos quiser, cobrados por assento
 | 
Imóveis ativos (em análise, obra ou venda)
 | 1
 | Ilimitados
 | 
Calculadora e triagem
 | Ilimitadas (não viram imóvel até salvar)
 | Ilimitadas
 | 
Radar: buscas salvas e alertas
 | 1 busca, sem alerta
 | Ilimitadas, com alerta por e-mail
 | 
Junta de IA (com a chave do usuário)
 | Sim
 | Sim, mais agentes personalizados
 | 
Equipe simultânea, papéis, convidados
 | Não
 | Sim
 | 
Convidado externo (cliente do arquiteto, sócio, empreiteiro)
 | Não
 | Sim, sem cobrar assento, só leitura ou acesso a um imóvel
 | 
Carteira multiprojeto, relatórios, exportação PDF/Excel
 | Exportação do 1 imóvel
 | Completo
 | 
Arquivos
 | 1 GB
 | 20 GB por usuário
 | 
Módulos novos
 | Não
 | Incluídos
 | 
Regras que evitam atrito:
Imóveis arquivados (vendidos ou descartados) não contam no limite do grátis. Assim o grátis guarda o histórico e continua útil.
Convidado não paga assento. O arquiteto convida o cliente; o investidor convida o sócio. Isso espalha o produto sem cobrar de quem só olha.
Preço de partida sugerido: R$ 89 por usuário/mês, ou R$ 890/ano (2 meses grátis). É abaixo do plano de entrada da Obra Prima (R$ 399,20 com 1 usuário) e o usuário não paga IA, porque usa a própria chave. O número deve ser testado com os primeiros 20 clientes.
Teste do Pro por 14 dias ao convidar o primeiro colega, sem cartão.
Ao cair do Pro para o grátis, nada é apagado: os imóveis extras ficam só leitura.
Cobrança por assento funciona assim: a assinatura tem uma quantidade igual ao número de membros ativos. Convidar alguém aumenta a quantidade, com valor proporcional no mês; remover reduz na próxima fatura.
Stack técnica
Next.js (TypeScript) na Vercel + Supabase em São Paulo + Asaas para cobrar. É a mesma base do plano anterior, agora com cobrança, tempo real e cofre de chaves. Custo fixo inicial de cerca de US$ 50–75/mês, sem gasto de IA, porque a IA é do usuário.
Peça
 | Escolha
 | Por quê
 | 
Front e API
 | Next.js + Tailwind + shadcn/ui, PWA
 | Os dois códigos DeepSeek já são React + Tailwind; PWA dá câmera e uso no canteiro sem app nativo
 | 
Banco
 | Supabase Postgres, região sa-east-1
 | Dados relacionais (imóvel → cômodo → item → proposta → nota); dado no Brasil; região não muda depois
 | 
Login
 | Supabase Auth: Google + link mágico por e-mail
 | Sem senha para guardar; convite por e-mail
 | 
Multi-tenant
 | org_id em toda tabela + RLS + project_members
 | Isola contas no banco, não só na tela; permite convidado por imóvel
 | 
Tempo real
 | Supabase Realtime: presença ("Ana está neste orçamento") + mudanças por linha
 | Edição simultânea por campo, última gravação vence com aviso; sem editor colaborativo pesado
 | 
Arquivos
 | Supabase Storage, pasta por conta/imóvel, links assinados
 | Notas, fotos do diário, editais, matrículas
 | 
Cobrança
 | Asaas: assinatura com Pix Automático, cartão e boleto, NFS-e automática
 | Meios de pagamento e nota fiscal brasileiros numa API só (Asaas Pix Automático); Stripe fica para venda fora do Brasil (Stripe Pix Automático)
 | 
Limites do plano
 | Tabela entitlements por conta + checagem no banco (função e gatilho)
 | O limite vale mesmo se alguém burlar a tela
 | 
IA
 | Camada única no servidor (Vercel AI SDK) com vários provedores: Anthropic, OpenAI, Google, DeepSeek, OpenRouter
 | O usuário escolhe qual modelo faz cada papel da junta
 | 
Cofre de chaves
 | Supabase Vault (criptografado), chave nunca volta ao navegador, só os 4 últimos dígitos aparecem
 | Chave de IA é dinheiro do usuário; vazamento é o pior incidente possível
 | 
Rotinas
 | Supabase Cron + fila para alertas do Radar e resumos semanais
 | Sem servidor extra
 | 
E-mail e erros
 | Resend (domínio próprio com SPF/DKIM) + Sentry
 | Convites, alertas, recibos; ver erro antes do cliente reclamar
 | 
Como a IA do usuário funciona
Em Configurações → IA, o usuário cola uma ou mais chaves (ou conecta o OpenRouter). O app testa a chave e grava no cofre.
Para cada papel da junta (jurídico, leilão, mercado, obra, financeiro, governança, e o relator que consolida) ele escolhe provedor e modelo. Há um padrão sugerido.
Quando pede um parecer, o servidor monta o contexto com os números do motor e os documentos do imóvel, chama os agentes em paralelo e grava cada resposta com modelo, data e custo estimado.
Sem chave cadastrada, tudo funciona, menos os botões de IA.
No plano Pro, a conta pode ter uma chave da empresa que todos usam, ou cada membro usa a sua.
Como fundir os códigos
Nenhum dos quatro vira a base: o app novo é escrito do zero e cada um contribui com regras, fluxos e telas já testados. Todos são arquivos HTML únicos que salvam no navegador ou no banco do artefato; nenhum tem login real, multi-tenant ou cobrança. O valor deles está no conhecimento embutido, não na arquitetura.
O critério para escolher o que entra, nesta ordem:
Está correto? Regra fiscal ou de cálculo só entra se bater com as regras revisadas (o v9 corrigiu IRPJ/CSLL em dobro, ITBI do DF e CUB).
É editável e granular? Ganha a versão em que cada número tem campo, fonte e histórico.
O Turchi já usa ou aprovou? Fluxo aprovado ganha de fluxo novo.
Encaixa no Imóvel com fases? O que não se liga ao mesmo Imóvel vira adaptação, não cópia.
Fonte
 | O que entra no app novo
 | O que fica de fora
 | 
FlipOS ERP de obras (v9)
 | Motor de cálculo e regras (geometria por cômodo, compras, ITBI DF/SP, PF × PJ), orçamento por cômodo com 4 colunas, parâmetros em cascata, fornecedores, carteira, calculadora com 3 objetivos e 4 modalidades, testes de clique e de campos como especificação
 | Persistência no banco do artefato, código de convite, modo "nuvem sem login"
 | 
Flip — Análise de Imóveis
 | Vários cenários por imóvel e comparador; custo de oportunidade (juros simples ou compostos) e preço de empate; gráfico resultado × prazo; metas que decidem o veredito ("Bate as metas", "Falta 1 meta", "Perde do banco"); diligência com perguntas por disciplina, peso, bloqueador, índice de risco e teto de lance; pauta copiável para a equipe; buscas salvas multi-cidade e multi-tipo; catálogo de fontes (bancos, leiloeiros, agregadores); triagem de guardanapo que vira projeto; status do funil (prospecto → vendido/descartado)
 | Visual neumórfico, laranja e vermelho (conflitam com o design aprovado); IR fixo de 15% e ITBI fixo de 3% (o motor do v9 substitui)
 | 
DeepSeek — Gestão de Obra Completa (04/12)
 | 3 propostas por item (A/B/C) com fornecedor, data, notas e anexos, e escolha da vencedora; versões de orçamento (Cenário A completo × B enxuto com meta); lançamentos de realizado com anexo; diário com fotos e equipe; calculadora com modo "morar" (aluguel equivalente, valorização) e financiamento; BDI e encargos como parâmetros; busca global; impressão
 | CUB "buscado" com número aleatório (precisa vir de fonte real com data); localStorage; Babel no navegador
 | 
DeepSeek — Gestão de Obra (03/12)
 | Checklist diário no diário de obra (EPI, limpeza etc.); área de arquivos por projeto (PDF, DWG, imagem); contatos
 | O resto foi superado pela versão de 04/12
 | 
FlipOS Minimal
 | Linguagem visual: Inter Tight, peso 200 × 700, grão, linhas 0,5/1/2 px, teal/sálvia/coral, claro/escuro/auto
 | Telas fixas sem dados
 | 
Design. A base é o FlipOS Minimal (o mesmo base.css aprovado do v9), traduzido para tokens do Tailwind. Os códigos DeepSeek já usam a mesma paleta teal/coral e o seletor Claro/Escuro/Auto, então seus componentes React se adaptam com pouco esforço: troca-se Inter por Inter Tight e adiciona-se o grão. Do Flip vêm padrões de interação, não o visual: campo numérico com máscara brasileira, botões + / − e barra deslizante nos números que mais pesam, e chip de veredito no cartão. Alertas sempre em coral, nunca vermelho.
Os pontos onde as fontes se sobrepõem e como se resolvem:
Calculadora: três versões (v9, Flip, DeepSeek). Fica uma só, com o motor do v9, os cenários e metas do Flip e o modo "morar" e financiamento do DeepSeek.
Orçamento: o v9 organiza por cômodo com 4 colunas; o DeepSeek tem 3 propostas por item e versões. Juntos: cômodo → item → até N propostas, com a escolhida alimentando o "comprometido".
Cenário: no Flip é hipótese de negócio; no DeepSeek é versão do orçamento. No app novo, o cenário do negócio aponta para uma versão do orçamento, e trocar a versão recalcula o lucro.
Roadmap
Cinco fases (0 a 4); o MVP fica pronto em cerca de 12 semanas e já cobra. As durações supõem 1 desenvolvedor em tempo integral trabalhando com IA e devem ser revistas ao fim da fase 0.
Fase
 | Semanas
 | Entrega
 | Pronto quando
 | 
0. Fundação
 | 1–2
 | Repositório, Supabase em São Paulo, login Google + e-mail, contas e membros com RLS, design system (tokens do Minimal em Tailwind), motor de cálculo do v9 portado para TypeScript com testes
 | Testes do motor batem com o v9 e com a planilha do Turchi
 | 
1. MVP
 | 3–12
 | Imóvel com fases; Calculadora unificada com cenários, metas e comparador; Avaliar com diligência por disciplina e teto de lance; Obra (cômodos, orçamento com propostas A/B/C e 4 colunas, fornecedores, realizado com anexo, diário com fotos); Radar com buscas salvas e fontes; junta de IA com BYOK multi-provedor; plano grátis e Pro com Asaas; termos e privacidade
 | O Apto 402 real e um leilão real cadastrados do zero, de ponta a ponta, por 5 usuários de teste, e uma assinatura paga cobrada
 | 
2. Equipe e Radar
 | 13–20
 | Edição simultânea com presença; papéis (dono, gestor, obra, financeiro, convidado); importação de anúncio por link e de edital em PDF com leitura por IA; alertas do Radar; leitura de NF por XML e foto; cronograma ligado ao prazo do cenário; relatório para sócio
 | Uma equipe de 3 pessoas toca uma obra no celular por 1 mês sem planilha paralela
 | 
3. Venda e escala
 | 21–30
 | Módulo Venda (comparáveis, funil, apuração final, dossiê do imóvel); portal do cliente para arquitetos; checklist legal DF/SP dinâmico; IBS/CBS a partir de 2027
 | 50 contas pagantes
 | 
4. Módulos novos (só Pro)
 | depois
 | Candidatos: coleta automática de leilões com parceiro de dados, captura de NF-e por CNPJ, financiamento e crédito, marketplace de fornecedores, app de obra offline
 | Cada módulo entra quando 10 clientes pedirem
 | 
O que fica de fora do MVP de propósito: coleta automática de sites de leilão, captura automática de NF-e, Gantt completo, portal do sócio, app nativo. Nenhum deles é necessário para provar que o ciclo achar → avaliar → reformar fecha num só lugar.
Ordem de implantação prática para o Turchi: criar as contas (domínio, GitHub, Supabase, Vercel, Asaas, Resend) na semana 1; abrir o MVP a 5 investidores conhecidos na semana 10; ligar a cobrança na semana 12.
Riscos legais
Os três riscos que podem parar o produto são: copiar dados de sites de leilão sem autorização, o app parecer consultoria jurídica ou de investimento, e vazar dados ou chaves de clientes. Todos têm mitigação barata se entrarem desde o MVP. Esta seção não substitui um advogado; a revisão dos termos por um é item da lista do que falta.
Risco
 | O que pode dar errado
 | Como o plano trata
 | 
Dados de leilão e anúncios
 | Raspar sites de bancos, leiloeiros e portais pode violar termos de uso e direito sobre a base de dados
 | MVP só abre a fonte oficial já filtrada (como o Flip faz) e importa o que o usuário cola ou envia; coleta automática só com parceiro licenciado ou fonte que permita (fase 4)
 | 
Golpe de leiloeiro falso
 | Usuário perde dinheiro em site clonado achado pelo app
 | Toda fonte com link oficial verificado; aviso fixo "confira o leiloeiro na lista do tribunal ou do banco", que já é pergunta bloqueadora da diligência
 | 
Aconselhamento
 | Parecer da IA ou nota de 0 a 10 tratado como recomendação jurídica, tributária ou de investimento
 | Texto fixo "estimativa, não é consultoria"; todo parecer mostra os números e a fonte usados; a decisão é sempre do usuário; perguntas jurídicas apontam para o advogado da equipe
 | 
Captação de investidores (CVM)
 | Usar o app para juntar dinheiro de terceiros em flips vira oferta pública
 | Só sócios conhecidos e relatório de leitura; nada de vitrine de retorno
 | 
Intermediação (CRECI)
 | Anunciar ou intermediar venda exige corretor
 | O módulo Venda organiza a venda do próprio usuário, não anuncia para terceiros
 | 
LGPD
 | Dados de vendedores, ocupantes, fornecedores e sócios; documentos com CPF; envio para IA fora do Brasil
 | Banco no Brasil; política, termos e contrato de operação de dados; lista de suboperadores; exportação e exclusão pelo titular; a IA recebe o mínimo (sem CPF) e o usuário é avisado de que usa o próprio provedor
 | 
Chaves de IA
 | Vazamento gasta o dinheiro do cliente
 | Cofre criptografado, uso só no servidor, limite de gasto por chave configurável, registro de cada chamada
 | 
Regras fiscais erradas
 | ITBI, IR, PJ e IBS/CBS mudam e o lucro sai errado
 | Parâmetros versionados com fonte e vigência; revisão por contador antes do lançamento
 | 
O que falta o Turchi fornecer
Para começar a fase 0 faltam três coisas: aprovar este plano, um repositório GitHub e o nome do produto. O resto pode chegar durante o MVP, na ordem abaixo.
Para começar:
Aprovar ou ajustar: stack, limites do grátis, preço de partida e o que entra no MVP
Nome comercial definitivo (FlipOS ou outro) e domínio
Um repositório GitHub privado ligado a este projeto (Connect GitHub)
Contas em nome da empresa: Supabase, Vercel, Asaas (exige CNPJ), Resend; eu guio a criação de cada uma
Durante o MVP:
A planilha de cálculo atual (CUB e reforma) e um leilão real já analisado, para servirem de teste de aceitação
Confirmação de um contador para as regras PF × PJ, ITBI DF/SP e ganho de capital
Um advogado para revisar termos de uso, política de privacidade e os avisos de "não é consultoria"
As perguntas da diligência revisadas por quem atua (o Flip já tem cerca de 40; ver se faltam disciplinas como condomínio ou ambiental para lote e área rural)
Cinco usuários de teste: 2 investidores, 2 construtores ou empreiteiros, 1 arquiteto
Logo e, se quiser, uma imagem de capa no estilo dos pôsteres P&B com grão
Lista das cidades prioritárias além de Brasília e São Paulo, para os parâmetros (ITBI, CUB, cartório)
Decisões que só o Turchi pode tomar, com a recomendação:
Decisão
 | Recomendação
 | 
Limite do grátis: 1 imóvel ativo ou 1 imóvel no total
 | Ativo, com arquivados livres
 | 
Preço do Pro
 | R$ 89/usuário/mês, revisto após 20 clientes
 | 
IA: só BYOK ou também uma IA da plataforma paga à parte
 | Só BYOK no lançamento
 | 
Quem desenvolve: Claude em sessões com o Turchi revisando, ou um dev contratado com Claude
 | Claude constrói em PRs pequenos no GitHub, o Turchi testa cada fase; contratar alguém só para revisão de segurança antes de cobrar
 | 
Fontes
Material do projeto: Plano ERP de obras FlipOS e notas (arquitetura, concorrentes, legal e tributário), app FlipOS ERP de obras v9, app Flip — Análise de Imóveis, códigos DeepSeek de 03 e 04/12/2026
Asaas: Pix Automático e assinaturas
Stripe: Pix Automático
Obra Prima: planos (preço de referência, via nota de concorrentes)
