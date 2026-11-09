# Entre o Hype e a Crítica — Central de Conteúdo

Para o veículo **Entre o Hype e a Crítica** (entretenimento e cultura pop). A assistente de IA se chama **Love**.

## Visual
- Paleta da marca em duplas: laranja #FF5C01 + amarelo #EEDE33, e magenta #EE30D0 + turquesa #40E1D1.
- Estilo editorial pop, fundo escuro, logo/nome do veículo no topo.

Painel privado (só você, com login) que monitora notícias de cinema/música/moda e posts de criadores no Instagram, aprende os formatos deles e sugere ideias e gera posts prontos.

## Páginas
1. **Login** — acesso só seu.
2. **Newsletter** — feed de notícias de Omelete, Variety, Deadline, THR, EW, Billboard, Rolling Stone e Vogue, agrupado por dia e ordenado por horário de publicação. Filtro por site e busca. Atualiza sozinho a cada 30 min.
3. **Criadores** — lista dos criadores e perfis grandes (Instagram). Cada post coletado é analisado pela IA e guardado com: formato (reels, carrossel, foto), estrutura/roteiro (gancho, desenvolvimento, CTA), estilo de edição e assunto. Atualiza a cada 30 min.
4. **Biblioteca de formatos** — padrões aprendidos (ex.: "ranking em 5 cortes rápidos", "reação + contexto") com exemplos.
5. **Ideias** — a IA cruza as notícias recentes com os formatos aprendidos e sugere ideias com roteiro, estrutura e formato prontos. Regra fixa: nunca copiar o mesmo vídeo/formato de um conteúdo que acabou de sair sobre o mesmo assunto — só reaproveitar a estrutura em assuntos posteriores. Botão "Adicionar à agenda" (Google Agenda opcional).
6. **Estúdio de posts** — gera post estático ou carrossel (até 10 slides). Prioridade nas imagens: (1) busca automática de fotos oficiais dos personagens, filmes, séries e pessoas citados (pôsteres, cenas e fotos de elenco via TMDB, mais busca de imagens na web); (2) foto da própria notícia; (3) imagem criada por IA só como último recurso. Você escolhe as fotos numa galeria antes de gerar. Calendário semanal para planejar as postagens e baixar as imagens.

## Serviços necessários
- **Lovable Cloud** — login, banco de dados, rotinas a cada 30 min.
- **Lovable AI** — análise dos posts, ideias, textos e imagens.
- **Instagram** — coleta via Apify (conector, custo próprio) OU via API oficial do Instagram (gratuita; exige sua conta profissional ligada a uma Página do Facebook e só lê contas profissionais). Fallback manual: colar o link do post para análise.
- **TMDB** (chave gratuita) — fotos de filmes, séries e pessoas.
- **Firecrawl** (conector) — leitura das notícias dos sites quando o RSS não bastar.
- **X (Twitter)** (conector) — busca de posts e imagens públicas sobre os assuntos (o plano gratuito do X tem limite baixo de leituras).
- Observação: Scrapy, webscraper.io e similares rodam fora do site (no seu computador ou em servidor próprio); o site não consegue executá-los. Posso aceitar importação dos resultados deles (CSV/JSON) se você quiser usá-los.
- **Google Agenda** (opcional, depois).

## Detalhes técnicos
- Tabelas: sources, articles (url única, published_at), creators, creator_posts (análise IA em jsonb), format_patterns, ideas, generated_posts, scheduled_posts, job_runs (trava e pausa).
- pg_cron → rotas `/api/public/cron/*` com segredo; lotes limitados, trava única, pausa em 402/403 do provedor.
- Notícias via RSS primeiro, Firecrawl como fallback.
- Imagens IA com o modelo padrão; carrossel renderizado no navegador e exportado como PNG.
- Tokens oklch derivados da paleta da marca; IA "Love" nomeada em toda a interface.

## Ordem de entrega
1. Login + Newsletter automática.
2. Coleta e análise dos criadores + biblioteca.
3. Ideias.
4. Estúdio de posts + calendário.
5. Google Agenda.
