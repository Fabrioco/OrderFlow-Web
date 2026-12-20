# Objetivo do Projeto — The Order Flow

## 1. Visão em uma frase

**The Order Flow** é uma plataforma SaaS que transforma a operação de uma lanchonete ou restaurante em um fluxo digital único: o cliente pede pelo celular, o pedido cai em tempo real na cozinha e o dono acompanha tudo — cardápio, atendimento, entrega e resultados — em um só lugar, sem instalar nada.

---

## 2. Objetivo geral

Digitalizar e organizar a operação de pequenos e médios negócios de alimentação, substituindo a bagunça de WhatsApp, telefone, comandas de papel e cardápios em PDF por um sistema web acessível, multiusuário e em tempo real.

O projeto existe para que o dono de uma lanchonete consiga:

1. **Vender melhor** — ter um cardápio digital próprio, sempre atualizado e acessível por um link.
2. **Operar melhor** — receber e acompanhar pedidos sem perder nenhum, com status claros do início ao fim.
3. **Gerir melhor** — enxergar faturamento, volume de pedidos e ticket médio sem planilhas manuais.
4. **Gastar menos** — pagar uma assinatura acessível em vez de montar e manter uma estrutura de TI.

---

## 3. Objetivos específicos

### 3.1 Para o dono / gestor do estabelecimento

- Centralizar cardápio, pedidos, entregas e configurações em um painel próprio.
- Reduzir erros de anotação, precificação e repasse de pedido para a cozinha.
- Ter visão do dia: pedidos ativos, faturamento, ticket médio e itens mais vendidos.
- Controlar a operação mesmo fora do balcão, pelo celular (PWA).
- Começar sem custo, com 14 dias de teste e sem cartão de crédito.

### 3.2 Para a equipe (atendimento, cozinha e caixa)

- Ver a fila de pedidos em tempo real, com alerta sonoro quando chega um novo.
- Avançar o pedido por etapas claras: aguardando confirmação → aceito → na cozinha → saiu para entrega → entregue.
- Usar o PDV para consumo no local, com mesas, comandas, adicionais, observações e fechamento de conta com gorjeta.
- Imprimir pedidos e contas sem redigitar dados.

### 3.3 Para o cliente final

- Pedir pelo celular, sem baixar aplicativo, por um link direto do estabelecimento.
- Montar o pedido com adicionais e observações, vendo preços e taxa de entrega atualizados.
- Pagar na entrega ou retirada (PIX, dinheiro ou cartão) conforme a configuração da loja.
- Acompanhar o status do próprio pedido em tempo real.

### 3.4 Para o administrador da plataforma (dono do SaaS)

- Gerir todos os estabelecimentos cadastrados em um único dashboard.
- Acompanhar tenants, planos, bloqueios e receita recorrente mensal (MRR).
- Operar um modelo de negócio escalável: uma infraestrutura, vários clientes, dados isolados por loja.

---

## 4. Como o projeto ajuda lanchonetes e restaurantes

### 4.1 Problema real → solução entregue

| Dor do dia a dia | Como o The Order Flow resolve |
|---|---|
| Pedidos espalhados entre WhatsApp, telefone e balcão | Um único canal de pedidos, com fila centralizada e status |
| Cardápio impresso desatualizado e sem adicionais | Cardápio digital editável em segundos (preço, foto, disponibilidade) |
| Pedido anotado errado ou esquecido | Pedido estruturado, item a item, com adicionais e observações |
| Cliente ligando para saber "onde está meu pedido" | Acompanhamento do pedido em tempo real pelo próprio cliente |
| Falta de controle de entrega e taxa por bairro | Zonas de entrega com taxa configurada por bairro |
| Caixa conferido na mão, sem visão do dia | Histórico com faturamento, pedidos entregues e ticket médio |
| Mesas e comandas controladas em papel | PDV com mesas, comandas e fechamento de conta |
| Necessidade de equipe de TI para manter um sistema | SaaS pronto, na nuvem, acessível pelo navegador e instalável como app |

### 4.2 Ganhos operacionais

- **Menos retrabalho:** o pedido entra uma vez e segue o fluxo até a entrega.
- **Menos erros:** valores, adicionais e taxas são calculados pelo sistema; o servidor recalcula os preços no checkout.
- **Mais velocidade:** alerta sonoro e atualização em tempo real reduzem o tempo entre pedido e preparo.
- **Padronização:** todo pedido passa pelas mesmas etapas, independentemente de quem está atendendo.
- **Continuidade:** se a conexão em tempo real cair, o painel usa polling como fallback para não perder pedidos.

### 4.3 Ganhos comerciais

- **Canal próprio:** o estabelecimento tem seu link/cardápio, sem depender só de marketplaces e suas comissões.
- **Mais conversão:** cardápio com fotos, descrições, adicionais e disponibilidade atualizada reduz dúvida na hora da compra.
- **Recorrência:** cliente pode repetir pedidos e acompanhar seu histórico.
- **Profissionalismo:** identidade visual própria (logo, cores, redes sociais) e experiência de pedido comparável à de grandes redes.
- **Alcance:** cardápio acessível por link, que pode ser divulgado no Instagram, WhatsApp ou convertido em QR Code.

### 4.4 Ganhos de gestão e financeiros

- **Visibilidade do negócio:** faturamento, número de pedidos e ticket médio sem montar planilha.
- **Decisão baseada em dados:** identificar itens mais vendidos, horários de pico e comportamento de compra.
- **Controle de custos:** assinatura previsível em vez de desenvolvimento sob medida, servidor próprio e manutenção.
- **Precificação segura:** preços e taxas são validados no servidor, reduzindo fraude e erro humano.
- **Escalabilidade do modelo:** o mesmo sistema atende dezenas de lojas com isolamento de dados por estabelecimento (multitenancy + Row Level Security).

### 4.5 Ganhos para o cliente final

- Pedido rápido, sem instalar app, com interface pensada para celular.
- Transparência de preço: subtotal, adicionais e taxa de entrega aparecem antes de finalizar.
- Acompanhamento em tempo real, com notificações sonoras e visuais de mudança de status.
- Instalação opcional como aplicativo (PWA), com ícone na tela inicial.

---

## 5. Funcionalidades que sustentam esses benefícios

| Área | Recurso | Benefício direto |
|---|---|---|
| Cardápio | Produtos, categorias, adicionais, fotos e disponibilidade | Cardápio sempre correto e atraente |
| Pedidos | Fila ao vivo com Supabase Realtime e alerta sonoro | Nenhum pedido esquecido |
| Status | Fluxo pendente → aceito → preparo → entrega → entregue | Clareza para a cozinha e para o cliente |
| Checkout | Cálculo de subtotal, adicionais, taxa por bairro e total | Preço confiável e sem discussão |
| Pagamento | PIX manual, dinheiro e cartão na entrega/retirada | Flexibilidade para a realidade da loja |
| PDV | Mesas, comandas, itens, gorjeta de 10% e fechamento | Atende consumo no local |
| Histórico | Filtros, totais e faturamento dos pedidos entregues | Gestão sem planilha |
| Configurações | Identidade, horário aberto/fechado, contato, redes, zonas de entrega | Operação ajustada à realidade da loja |
| Impressão | Impressão de pedido e de conta | Integração com a operação física |
| Acesso | Login, papéis (dono, equipe, admin), trial de 14 dias e planos | Segurança e monetização |
| Mobile | PWA instalável e layout responsivo | Gestão de qualquer lugar |
| Plataforma | Multitenancy, RLS e dashboard do admin | Escala com isolamento e controle |

---

## 6. Fluxo completo de um pedido

1. **Cadastro:** o dono cria a conta, informa os dados da loja e recebe um link único (`/{slug}`).
2. **Configuração:** cadastra produtos, categorias, adicionais, zonas de entrega, formas de pagamento e identidade visual.
3. **Pedido:** o cliente abre o link, monta o carrinho e informa nome, WhatsApp e endereço.
4. **Checkout:** o servidor recalcula preços, adicionais e taxa de entrega antes de gravar o pedido.
5. **Cozinha:** o pedido aparece na fila em tempo real, com alerta sonoro.
6. **Preparo e entrega:** a equipe avança o status; o cliente acompanha cada etapa.
7. **Fechamento:** o pedido concluído entra no histórico e nos totais de faturamento e ticket médio.

---

## 7. Para quem o projeto faz mais sentido

- Lanchonetes e hamburguerias de bairro que hoje pedem por WhatsApp.
- Cafeterias, pizzarias, açaíterias, food trucks e cozinhas artesanais.
- Restaurantes pequenos que querem cardápio digital e controle de salão sem sistema caro.
- Negócios em crescimento que precisam de histórico, indicadores e base para múltiplas unidades.
- Empreendedores que estão abrindo o primeiro estabelecimento e querem começar profissionalmente.

---

## 8. Indicadores de sucesso

- **Operacionais:** tempo médio entre pedido e aceite; pedidos perdidos ou esquecidos; tempo de preparo.
- **Comerciais:** número de pedidos por dia; ticket médio; itens mais vendidos; reincidência de clientes.
- **Financeiros:** faturamento diário/mensal; receita recorrente da plataforma (MRR); inadimplência e churn de assinaturas.
- **Produto:** adoção do cardápio digital; uso do PDV; instalação do PWA; tempo de configuração até o primeiro pedido.

---

## 9. Escopo atual e evolução

**Já implementado no produto:** cardápio digital, checkout com pagamento na entrega/retirada, fila de pedidos em tempo real, acompanhamento pelo cliente, PDV com mesas e comandas, histórico com totais, configurações da loja, zonas de entrega, impressão, planos com trial de 14 dias, PWA e dashboard administrativo.

**Caminhos naturais de evolução:**

- Pagamento online no pedido do cliente (PIX/cartão), com confirmação automática.
- Relatórios mais profundos e comparativos por período.
- Recursos de IA para sugestões de cardápio, preços e campanhas.
- Múltiplas unidades e gestão de funcionários por loja.
- Integrações com marketplaces e emissão fiscal.
- Programa de fidelidade e cupons.

> O objetivo do roadmap é aprofundar o que já funciona, sem aumentar a complexidade para o dono da lanchonete: cada nova função deve reduzir trabalho manual, não criar outro painel para cuidar.

---

## 10. Resumo executivo

O The Order Flow não é apenas um cardápio online: é o **sistema operacional da lanchonete**. Ele organiza a demanda, dá velocidade à cozinha, transparência ao cliente e clareza ao dono. Para o estabelecimento, isso significa vender mais, errar menos e gerir com informação. Para o negócio SaaS, significa uma base escalável, recorrente e com espaço claro para crescer junto com os clientes.
