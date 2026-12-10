# Entrevista inicial e Guia de estudo ativo

## Objetivo

Receber o estudante com uma entrevista curta, por perguntas guiadas, e transformar suas respostas em orientações práticas para estudar melhor. A experiência não usará IA, não consumirá cotas e não alterará automaticamente plano, Arena, revisões, metas ou XP.

## Experiência do estudante

### 1. Entrevista somente no primeiro acesso

- Exibir a entrevista após o primeiro acesso autenticado, inclusive em contas criadas com Google.
- Usar um diálogo curto, com indicador de etapas, botões de resposta, voltar e avançar; não exigir textos longos.
- Oferecer **“Pular entrevista”** de forma visível. Pular ou concluir impede que ela reapareça nos próximos acessos.
- Contas que já existem antes desta novidade não serão interrompidas; elas poderão fazer a entrevista voluntariamente pelas Configurações.

### 2. Perguntas guiadas

1. **Experiência de estudo:** estou começando; estudo com alguma regularidade; tenho uma rotina consolidada.
2. **Recordação ativa:** não conheço; conheço, mas quase não uso; uso às vezes; uso com frequência.
3. **Revisão espaçada:** não conheço; reviso quando dá; tenho revisões ocasionais; sigo uma rotina de revisões.
4. **Principal dificuldade:** esquecer o conteúdo; manter constância; transformar leitura em aprendizado; errar questões; organizar por onde começar. Permitir mais de uma escolha.
5. **Resumo personalizado:** mostrar as recomendações escolhidas e permitir revisar as respostas antes de concluir.

### 3. Guia personalizado, sem IA

Criar uma página **Guia de estudo ativo** com recomendações determinísticas baseadas nas respostas:

- **Recordação ativa:** explicar o conteúdo sem consultar o material, comparar com a fonte e registrar o que aprendeu; atalho para registrar uma atividade e iniciar sua Arguição.
- **Revisão espaçada:** revisar em intervalos crescentes e recuperar o conteúdo antes de reler; atalho para a Revisão.
- **Aprender com questões e erros:** responder antes de consultar o gabarito, explicar por que cada alternativa está certa ou errada e salvar o aprendizado; atalhos para Arena e Caderno.
- **Constância possível:** começar com blocos realistas e reconhecer o esforço sem cobrança excessiva; atalho para o Plano, apenas como orientação, sem mudar sua configuração.
- **Ciclo de estudo ativo:** uma sequência simples de estudar, recuperar, praticar, revisar e registrar aprendizados.

O guia priorizará até três mini-aulas mais úteis para o perfil, sem esconder as demais. Cada mini-aula terá explicação curta, exemplo concreto, um pequeno exercício e um botão para praticar no recurso correspondente. O estudante poderá marcar lições como concluídas e refazer a entrevista sem perder esse histórico.

### 4. Acesso contínuo

- Adicionar em **Configurações → Guia de estudo ativo** os botões **“Abrir meu guia”** e **“Refazer entrevista”**.
- Ao refazer, preencher as respostas anteriores e atualizar somente as recomendações do guia.
- Manter a identidade visual Sapiens/Homo Deus, navegação por teclado, foco visível, textos ampliáveis e funcionamento no celular.

## Implementação técnica

- Criar uma tabela de preferências de aprendizagem por usuário, com estado da entrevista (`concluída` ou `pulada`), respostas validadas e lições concluídas.
- Proteger a tabela com RLS: somente o próprio usuário autenticado pode ler, criar ou alterar seus dados; aplicar os grants necessários.
- Marcar as contas existentes como não pendentes na migração, para não apresentar a entrevista como obrigatória a quem já usa o app.
- Adicionar uma porta no contexto de planejamento para consultar e salvar o perfil de aprendizagem, mantendo as fronteiras DDD.
- Criar um módulo puro que converte respostas em recomendações ordenadas; nenhum texto será gerado por modelo de IA.
- Integrar o controle de primeiro acesso ao layout autenticado, sem interferir na seleção de trilhas ou no carregamento do Painel.
- Criar a rota autenticada `/guia`, com metadados próprios, e reutilizar o mesmo formulário na entrevista inicial e em Configurações.

## Validação

- Testar as regras de recomendação para iniciantes, estudantes experientes e diferentes combinações de dificuldades.
- Testar que concluir ou pular não reabre a entrevista e que refazer preserva as lições concluídas.
- Conferir permissões: um usuário não pode acessar nem alterar o perfil de outro.
- Validar em conta nova: primeiro acesso, conclusão, reabertura do guia, refazer entrevista e ausência de repetição após recarregar ou entrar novamente.
- Conferir celular, teclado e texto em 140%, além dos testes existentes e do build.
