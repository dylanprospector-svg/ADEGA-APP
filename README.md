# ADEGA "SEM NOME"

Sistema completo de e-commerce e delivery para adega — vinhos, espumantes, cervejas
especiais e destilados. Cardápio digital público, checkout que monta o pedido no
WhatsApp da loja, e painel administrativo com gestão de pedidos, estoque, catálogo,
promoções, cupons, entrega e equipe.

`SEM NOME` é um **placeholder**. O nome real, o logo e as cores são trocados em um
único lugar — `/admin/configuracoes` — sem tocar em código.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres + RLS)

---

## Colocando de pé

### 1. Dependências

```bash
npm install
```

### 2. Banco de dados (Supabase)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Abra **SQL Editor** e rode o arquivo `supabase/schema.sql` inteiro. Ele cria
   tabelas, tipos, índices, políticas de RLS, o bucket de imagens e um catálogo de
   exemplo. É idempotente — pode rodar de novo sem quebrar.
3. Em **Project Settings › API**, copie a URL do projeto, a chave `anon` e a
   `service_role`.

### 3. Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...          # nunca exposta ao navegador

OWNER_MASTER_PASSWORD=...              # senha mestre do dono
AUTH_SESSION_SECRET=...                # segredo do cookie de sessão

GEMINI_API_KEY=                        # opcional: liga o assistente de IA
GEMINI_MODEL=gemini-2.5-flash
```

Gere o segredo da sessão com:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### 4. Rodar

```bash
npm run dev      # desenvolvimento
npm run build    # build de produção
npm run start    # servir o build
npm run typecheck
```

O site abre em `http://localhost:3000` e o painel em `http://localhost:3000/admin`.

> **Sem Supabase configurado o projeto ainda abre.** O site público cai em um
> catálogo de demonstração e o painel avisa o que falta, em vez de estourar erro.
> É útil para ver o design antes de ligar o banco.

---

## Trocando o nome, o logo e as cores

Tudo vive na linha única da tabela `settings`, editada em **`/admin/configuracoes`**:

| O que | Onde aparece |
|---|---|
| Nome da loja | Título da aba, cabeçalho, rodapé, metadados, comprovante impresso, mensagem do WhatsApp |
| Assinatura | Abaixo do nome, no cabeçalho e no rodapé |
| Logo (URL) | Cabeçalho, rodapé, login do painel. Em branco, o site desenha um monograma em SVG com a inicial |
| 5 cores da paleta | Todo o site, via variáveis de CSS (`--brand-*`), com pré-visualização ao vivo no formulário |

Nenhuma dessas trocas exige deploy nem alteração de código.

### Arte do hero

A capa da landing page usa, na ordem de prioridade:

1. `public/hero.mp4` ou `public/hero.webm` — vídeo de fundo
2. `public/hero.jpg` / `.png` / `.webp` — imagem de fundo
3. Sem nenhum dos dois: uma composição de garrafas em SVG, desenhada no código

Basta soltar o arquivo em `public/` — o código detecta sozinho.

---

## Acesso ao painel

Dois caminhos de login, na mesma tela (`/admin/login`):

- **Dono** — senha mestre de `OWNER_MASTER_PASSWORD`. Sempre entra com acesso total.
  Funciona mesmo sem banco configurado.
- **Funcionário** — usuário e senha próprios, com hash bcrypt na tabela `staff`.
  A conta é criada pela aba "Criar conta" e fica **pendente** até o dono aprovar em
  `/admin/equipe`, onde também define o nível de acesso.

### Níveis de acesso

| Nível | Alcance |
|---|---|
| **Dono** | Tudo, incluindo gestão de contas da equipe |
| **Gerente** | Toda a operação: pedidos, PDV, catálogo, promoções, cupons, cadastros, configurações |
| **Estoque** | Somente `/admin/estoque` — estoque e disponibilidade. Sem acesso a pedidos, preços, custos, cupons ou configurações |

A restrição é aplicada em duas camadas: no `proxy.ts` (roteamento) e em cada página e
server action (`requireSession` / `requireFullAccess` / `requireOwner`).

---

## O que tem no sistema

### Site público

- **Verificação de idade 18+** bloqueante na entrada, com aviso legal e memória em
  `localStorage`. Uma cortina opaca cobre a página até a resposta — nenhum produto
  aparece antes, nem por um quadro.
- **Landing page** com hero, pilares, destaques, chamada de encomendas e avaliações.
- **Cardápio** por categorias, com busca sem acento por nome, uva, origem ou
  harmonização; navegação por âncora com scroll suave, scroll spy e entrada animada
  dos produtos (fade + deslocamento, com atraso escalonado).
- **Ficha de produto** com origem, uva, teor alcoólico, volume e harmonização;
  complementos por produto (embalagem presente, gravação de rótulo) e observação
  por item.
- **Carrinho persistente** em gaveta lateral, com observação e quantidade por item.
- **Checkout** com entrega por bairro (taxa e pedido mínimo próprios) ou retirada,
  pagamento em Pix / cartão na entrega / dinheiro com troco, cupom de desconto,
  e mensagem formatada aberta no WhatsApp da loja.
- **Acompanhamento do pedido** por código curto, com linha do tempo de status. O
  telefone do cliente aparece mascarado.
- **Encomendas especiais** para eventos e atacado, sem pagamento imediato.
- **Avaliações** com nota e comentário, publicadas só após moderação.
- **Faixa promocional** configurável no topo, com cupom copiável.
- **Aviso de consumo responsável** fixo no rodapé.

### Painel administrativo

- **Visão geral** — faturamento de hoje e da semana, ticket médio, gráfico de sete
  dias, alerta de estoque baixo, pendências e pedidos recentes.
- **Pedidos** — fila filtrada por situação, fluxo `novo → aceito → preparando →
  pronto → saiu para entrega → concluído`, atribuição de entregador, comprovante
  para impressão e **alerta sonoro de pedido novo** (toque sintetizado, sem arquivo
  de áudio).
- **PDV / Balcão** — lançamento manual de venda presencial ou por telefone, com
  busca de cliente por histórico de telefone ou nome.
- **Produtos** — CRUD completo com preço, custo, margem, ficha técnica, foto,
  disponibilidade e controle de estoque.
- **Estoque** — reposição rápida, ajuste por diferença ou por contagem, e histórico
  de movimentos com responsável. Única área liberada ao nível restrito.
- **Categorias, promoções (preço "de/por"), cupons, bairros e taxas, entregadores.**
- **Encomendas** e **avaliações** com moderação.
- **Equipe** — aprovação de contas, nível de acesso, redefinição de senha.
- **Configurações** — marca, cores, contatos, Pix, horários (manual ou automático)
  e liga/desliga de recursos.
- **Assistente de IA** — ver abaixo.

---

## Assistente de IA

Chat no painel que conversa com o Gemini e executa ações reais no sistema. Fica
desativado até `GEMINI_API_KEY` ser definida; a arquitetura está pronta em qualquer
caso.

O desenho de segurança:

1. O modelo **propõe**, nunca executa. Ele devolve uma chamada de função.
2. O painel traduz a proposta para português claro e pede confirmação humana.
3. Só então o executor roda — e **revalida tudo no banco**. A proposta da IA é
   tratada como entrada não confiável, igual a um formulário.
4. Nome de produto ambíguo faz a ação falhar em vez de adivinhar.
5. Toda execução, com sucesso ou falha, é registrada em `ai_actions` com quem
   confirmou e quando.

Ações disponíveis: ajustar estoque, definir disponibilidade, alterar preço, criar
cupom, abrir/fechar a loja.

Para adicionar uma ação: declare em `src/lib/ai/tools.ts` e implemente o executor no
mesmo arquivo. Confirmação e auditoria já cobrem qualquer ação registrada ali.

---

## Segurança

- **RLS ativa em todas as tabelas.** O público (`anon`) lê apenas a vitrine:
  configurações, categorias e produtos ativos, complementos, promoções vigentes,
  bairros atendidos e avaliações aprovadas. Escrita pública existe só em `reviews` e
  `special_orders`, e a política obriga o registro a entrar pendente.
- **Sem política = sem acesso.** `coupons`, `customers`, `orders`, `order_items`,
  `couriers`, `stock_movements`, `staff` e `ai_actions` não são expostas ao
  navegador. Cupom é validado no servidor; pedido é lido no servidor pelo código de
  acompanhamento; custo e dados de equipe nunca saem do painel.
- **A `service_role` só existe no servidor**, sempre atrás do login do painel.
- **Dinheiro é sempre recalculado no banco.** Preço do produto, promoção vigente,
  valor de complementos, taxa do bairro e desconto do cupom são refeitos no servidor
  no checkout e no PDV. O navegador envia apenas a intenção: o que, quanto, para onde.
- **Sessão** em cookie `httpOnly` assinado com HS256 (`jose`), validade de 12 horas.
- **Senhas de funcionário** com bcrypt (12 rounds). Login com mensagem genérica e
  tempo constante, para não revelar se o usuário existe.

---

## Estrutura

```
src/
├─ app/
│  ├─ (site)/              site público — landing, cardápio, checkout,
│  │                       acompanhamento, encomendas, server actions
│  ├─ admin/
│  │  ├─ login/            login e criação de conta
│  │  └─ (painel)/         painel autenticado (uma pasta por área) + actions.ts
│  ├─ api/admin/           contagem de pedidos novos (alerta sonoro)
│  ├─ layout.tsx           fontes, metadados e injeção da paleta da marca
│  └─ globals.css          design system, scroll reveal, estilos de impressão
├─ components/             UI compartilhada; components/admin/ para o painel
├─ lib/                    tipos, Supabase, sessão, preços, horários, catálogo,
│  └─ ai/                  declaração das ações, executores e cliente Gemini
└─ proxy.ts                portaria de /admin
supabase/schema.sql        schema, RLS, bucket e catálogo de exemplo
```

### Onde mexer

| Tarefa | Arquivo |
|---|---|
| Nome, logo, cores, horários | `/admin/configuracoes` (sem código) |
| Regras de preço, cupom, taxa | `src/lib/pricing.ts` |
| Formato da mensagem do WhatsApp | `src/lib/whatsapp.ts` |
| Fluxo de status do pedido | `STATUS_FLOW` em `src/lib/brand.ts` |
| Tokens visuais e animações | `src/app/globals.css` |
| Nova ação da IA | `src/lib/ai/tools.ts` |
| Schema do banco | `supabase/schema.sql` |

---

## Decisões de identidade visual

- Paleta escura: grafite como base, dourado/âmbar como destaque, bordô como apoio.
- Tipografia em contraste: Cormorant Garamond (serifada) nos títulos e números,
  Inter (sans) no corpo e nos formulários.
- **Nenhum emoji** em interface ou em mensagens do sistema. Ícones são
  `lucide-react` com traço fino, ou SVG desenhado à mão (monograma, garrafa,
  prateleira do hero, glifo do Instagram). Tom de voz sério do começo ao fim.
- `prefers-reduced-motion` desliga scroll reveal e animações de brilho.
- Mobile-first: a maioria dos clientes acessa pelo celular.

---

## Observações operacionais

- A baixa de estoque no fechamento do pedido é sequencial, sem lock de transação —
  adequado ao volume de uma adega. Todo movimento é registrado em `stock_movements`,
  e divergências aparecem no histórico de estoque.
- O código de acompanhamento tem 6 caracteres de um alfabeto sem `I`, `O`, `0` e `1`
  (~10⁹ combinações). Ele é a credencial da página pública do pedido, que por isso
  mascara o telefone.
- `revalidate = 30` no cardápio: preço e estoque não ficam presos em cache.
