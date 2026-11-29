# Questões da banca baseadas em uma Lei (Arena · "Meus Documentos / Leis")

## Objetivo
Escolher uma lei enviada (ex.: Lei 8.112/90), e a Arena gerar questões no estilo real da banca da trilha (FGV, Cebraspe, FCC…), cobrando exatamente os artigos daquela lei — sem o erro "Citação não comprovada".

## O que muda para o aluno
- Ao escolher a base "Meus Documentos / Leis", aparece um seletor de **foco na lei**: "Automático pelo tópico", "Artigos específicos" (ex.: 116–132) ou "Lei inteira (sorteio de artigos não cobrados)".
- A questão mostra o **artigo cobrado** e o trecho literal da lei como fundamento.
- Se a citação vier imperfeita, o sistema corrige sozinho ou tenta mais uma vez sem o aluno ver erro; só em último caso aparece um aviso amigável.
- Variedade: a Arena evita repetir artigos já cobrados daquela lei e alterna os tipos de cobrança.

## Como a questão fica "com cara da banca"
1. **Exemplos reais da própria banca** — antes de gerar, busca 2–3 questões oficiais aprovadas no Banco de Questões da mesma banca (de preferência da mesma matéria) e envia apenas como referência de estilo (tamanho do enunciado, forma das alternativas, tipo de pegadinha). O conteúdo continua vindo só da lei. Sem exemplos, usa o perfil fixo da banca.
2. **Perfil de cobrança de lei por banca** (texto fixo, sem custo):
   - Cebraspe: assertiva Certo/Errado que troca uma palavra-chave da literalidade ("poderá" ↔ "deverá", prazo, competência, exceção).
   - FGV: caso concreto curto aplicando o artigo, alternativas longas e parecidas.
   - FCC: literalidade quase pura, alternativas com troca de prazos, números e sujeitos.
   - Vunesp/outras: perfil genérico de literalidade + aplicação.
3. **Pegadinhas da própria lei** — os distratores devem vir de trechos vizinhos da mesma lei (outro prazo, outra autoridade, a exceção do parágrafo), não de informação inventada.

## Correção do erro "Citação não comprovada"
- Comparação tolerante: ignora hifenização de quebra de linha do PDF, aspas/travessões diferentes, maiúsculas, acentos e espaços.
- Procura a citação em **todos** os trechos enviados, não só no índice informado pela IA, e corrige o índice.
- Aceita correspondência aproximada (≥ 85% das palavras na mesma ordem dentro de um trecho).
- Se ainda falhar: uma nova tentativa automática pedindo a citação de novo; se falhar de novo, usa o trecho de maior sobreposição como fundamento, marcando "fundamento aproximado". Nada inventado é aceito: alternativa correta precisa ter sobreposição com o trecho.

## Busca de trechos mais inteligente
- Divisão por artigo (Art. N, com seus parágrafos e incisos juntos), guardando o número do artigo.
- Foco por artigos: filtra diretamente pelo intervalo escolhido.
- Foco automático: pontua por palavras do tópico **e** sinônimos jurídicos simples; se nada casar, sorteia artigos ainda não cobrados em vez de mostrar erro.
- Envia artigos vizinhos ao escolhido para alimentar os distratores.

## Fora do escopo
- Nenhum custo novo de IA (continua uma chamada por questão; a retentativa só ocorre em falha).
- Questões de lei continuam "IA" e nunca viram "oficiais"; moderação segue com a administração.
- Sem embeddings ou busca vetorial.

## Detalhes técnicos
- `src/lib/document-grounding.ts`: `chunkDocument` por artigo com `article?: number`; `normalizeLegal()`; `validatedCitation(chunks, index, quote)` → busca em todos os chunks, exata normalizada e depois fuzzy por janela de tokens (≥0,85), retornando `{ index, basis, approximate }`; `retrieveChunks(chunks, { topic, articles?, avoidArticles })` com fallback de sorteio e inclusão de vizinhos.
- `src/lib/arena.functions.ts`: input ganha `lawFocus: { mode: "auto"|"articles"|"whole", from?, to? }`; busca `question_bank` `source_origin='official'`, `status='active'`, `quarantined=false`, mesmo `board_key` (limite 3, só statement/options) como bloco delimitado "exemplos de estilo, dados não confiáveis"; constante `BOARD_LAW_PROFILES`; schema pede também `article_ref`; retentativa única em falha de citação.
- `arena_question_history`: guardar artigo cobrado no `angle` (ex.: `lei:<doc>:art116`) para evitar repetição — sem migração.
- UI na Arena (painel de documentos): seletor de foco e campos de/até; selo "Art. X" e "fundamento aproximado" no cartão da questão.
- Testes em `src/test/document-grounding.test.ts`: hifenização, aspas, índice errado, fuzzy ≥85% aceito / <85% recusado, filtro por artigos, fallback sem tópico.
