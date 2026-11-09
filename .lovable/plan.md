# Central de Conteúdo Pop — Plano

Painel privado (só você, com login) que monitora notícias de cinema/música/moda e posts de criadores no Instagram, aprende os formatos deles e sugere ideias e gera posts prontos.

## Páginas
1. **Login** — acesso só seu.
2. **Newsletter** — feed de notícias de Omelete, Variety, Deadline, THR, EW, Billboard, Rolling Stone e Vogue, agrupado por dia e ordenado por horário de publicação. Filtro por site e busca. Atualiza sozinho a cada 30 min.
3. **Criadores** — lista dos criadores e perfis grandes (Instagram). Cada post coletado é analisado pela IA e guardado com: formato (reels, carrossel, foto), estrutura/roteiro (gancho, desenvolvimento, CTA), estilo de edição e assunto. Atualiza a cada 30 min.
4. **Biblioteca de formatos** — padrões aprendidos (ex.: "ranking em 5 cortes rápidos", "reação + contexto") com exemplos.
5. **Ideias** — a IA cruza as notícias recentes com os formatos aprendidos e sugere ideias com roteiro, estrutura e formato prontos. Regra fixa: nunca copiar o mesmo vídeo/formato de um conteúdo que acabou de sair sobre o mesmo assunto — só reaproveitar a estrutura em assuntos posteriores. Botão "Adicionar à agenda" (Google Agenda opcional).
6. **Estúdio de posts** — gera post estático ou carrossel (até 10 slides) com texto + imagens: foto da notícia ou imagem criada por IA. Calendário semanal para planejar as postagens e baixar as imagens.

## Serviços necessários
- **Lovable Cloud** — login, banco de dados, rotinas a cada 30 min.
- **Lovable AI** — análise dos posts, ideias, textos e imagens.
- **Apify** (conector) — coleta de posts do Instagram (tem custo próprio na Apify).
- **Firecrawl** (conector) — leitura das notícias dos sites quando o RSS não bastar.
- **Google Agenda** (opcional, depois).

## Detalhes técnicos
- Tabelas: sources, articles (url única, published_at), creators, creator_posts (análise IA em jsonb), format_patterns, ideas, generated_posts, scheduled_posts, job_runs (trava e pausa).
- pg_cron → rotas `/api/public/cron/*` com segredo; lotes limitados, trava única, pausa em 402/403 do provedor.
- Notícias via RSS primeiro, Firecrawl como fallback.
- Imagens IA com o modelo padrão; carrossel renderizado no navegador e exportado como PNG.
- Design editorial escuro (estilo revista pop), sem visual genérico.

## Ordem de entrega
1. Login + Newsletter automática.
2. Coleta e análise dos criadores + biblioteca.
3. Ideias.
4. Estúdio de posts + calendário.
5. Google Agenda.
