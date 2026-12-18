# Memória de contexto: APFlow

- ID: `APFLOW`
- Escopo: somente este projeto.
- Índice: [Manual Memory System](https://github.com/mrserluiz/MANUAL-MEMORY-SYSTEM/blob/main/memories/INDEX.md).

## Updates

UPDATE > 18/12/26 - horário não aferido (BRT) - M001B

SESSÃO: K-20261218-apflow-agendas-relatorios-continuidade
PROJETO E OBJETIVO: consolidar o trabalho desta conversa no APFlow, especialmente agendas, Avaliação, pesquisa, administração, relatórios, seleção e indicação de risco/bloqueios.

BASE E ATUALIDADE:
- Memória anterior M001A, de 02/12/2026: preservada abaixo. Estava desatualizada em relação ao trabalho desta sessão.
- Repositório: mrserluiz/APFlow, branch main. Código conferido no head 0e5a50aeea07b5c50281729b99a5a630398edbed.
- Última versão referenciada nesta conversa: index/script com identificador 20261217-15. Site: https://mrserluiz.github.io/APFlow/?v=20261217-15
- Os updates de código foram enviados por commits ao GitHub. Não confundir isso com teste visual em produção ou confirmação de término de cada execução do GitHub Pages.
- Esta gravação é apenas documental; não implanta novas regras Firebase nem modifica dados clínicos.

AUTORIA E ORIGEM:
- O usuário definiu os comportamentos e forneceu referências visuais; o assistente implementou alterações, executou verificações locais e enviou os commits.
- Não copiar dados, nomes de pacientes, credenciais ou capturas da clínica para esta memória pública.

DECISÕES E COMPORTAMENTO FINAL:

1. Agendas e Avaliação
- Avaliação aparece acima de Médico; pode usar listagem com botões Manhã/Tarde. Administração configura horários, intervalo e formato por agenda e pode vincular várias agendas a um profissional.
- Avaliação aceita reserva com nome e código 0, sem criar automaticamente um cadastro de paciente. Convênio é obrigatório em todas as agendas, incluindo provisórios; Particular é opção explícita.
- Identidade definitiva usa patientId/patientDocId ou código positivo. Código 0 e nome igual nunca devem unir pessoas. Provisórios são distinguidos pelo agendamento de origem, com data e hora; precisam de cadastro definitivo antes de transferência para outra categoria ou uso clínico que exija identidade.
- Na listagem, título/data e nomes de colunas ficam fixos; somente horários rolam. Posição vertical/horizontal e período são preservados por conta, agenda, dia e período, usando localStorage com fallback em memória; telas ocultas não devem sobrescrever a posição.
- Pacientes de Avaliação aparecem em roxo nas agendas/pesquisas. A pesquisa considera avaliações de outras datas para a equipe, com origem visível e sem mesclar homônimos provisórios. Contas individuais continuam limitadas às próprias agendas; não introduzir consulta global de pacientes/agendamentos nesses perfis.

2. Pesquisa e listas
- Nome digitado numa reserva provisória sugere cadastros abaixo do campo, sem substituir o texto ou vincular automaticamente mesmo quando existe só um resultado. O vínculo ocorre ao escolher.
- Convênios e procedimentos permitem filtrar por escrita e abrir a lista ao clicar no campo.
- Decisão FINAL: listas de sugestões compactas, flutuantes sobre outros campos, SEMPRE para baixo, com rolagem vertical. A proposta anterior de abrir para cima quando faltasse espaço foi substituída pelo pedido explícito do usuário.
- Implementação usa floating-lists.js; popover manual/top layer quando disponível, posicionamento fixo e fechamento ao clicar fora. Inclui pacientes, convênios, profissão, procedimentos e profissional da nova solicitação.
- Em Nova solicitação, profissional é pesquisável por digitação; precisa escolher opção válida. O select original mantém o valor canônico para salvar.
- Catálogo de procedimentos ampliado com os itens da referência: avaliações/reavaliações de especialidades, fisioterapia, hidroterapia, Pilates, RPG, massagens, drenagens, terapia manual, entre outros. Manter os rótulos do catálogo real; algumas abreviações vieram da imagem.
- Administração ganhou seção Procedimentos do agendamento para pesquisar, adicionar e editar tipos de tratamento. Persistência na coleção procedimentos com kind=appointment-treatment e baseName para substituir itens padrão; esses registros não criam grupos vazios de profissionais. Alterações de nomes não reescrevem o tratamento histórico dos agendamentos.

3. Seleção e ações da agenda
- Dois fluxos válidos: paciente -> botão usa imediatamente o selecionado; botão sem seleção -> aguarda escolher paciente. Isso vale para Confirmar, Desmarcar, Remarcar, Cadastro, Visualização e Cobrança.
- Clicar novamente no mesmo bloco ou fora remove a seleção. Cliques nos botões de ação preservam a seleção para aplicá-la; navegação necessária durante remarcação preserva a origem.
- Houve relato do usuário de que ainda precisava clicar outra vez no paciente. Foi centralizado o despacho em setAgendaMode/selectedAgendaPatient, incluído fallback para a seleção visível e preservada a seleção em reconexões da mesma agenda/data. Chamadas originadas na barra são diferenciadas do clique repetido no bloco.
- Confirmar abre confirmação de presença e só grava no dia do atendimento (America/Sao_Paulo), com present, presentDate, presentAt e presentBy. Desmarcar cancela/libera o bloco. A transação verifica se o agendamento mudou antes de gravar.
- Remarcar usa origem selecionada e permite escolher bloco livre em outro horário/dia/agenda, respeitando cadastro provisório. Consulta ocupação do destino, valida origem em transação e armazena rescheduleHistory com origem e autoria. Confirmados não podem ser remarcados.
- Visualização mostra hoje/futuro, passado e atendimentos sem confirmação. Sem confirmação não deve ser anunciado como falta comprovada. Histórico também mostra cancelamentos e origens de remarcações; não pesquisar pessoas apenas por nome/código 0.
- Imprimir abre lista compacta ABAIXO do botão, substituindo a janela modal inicial. Opções: Ficha de cadastro, Agenda do dia, Formulários adicionais e +. São botões provisórios inertes: não imprimir nem criar formulários ainda.

4. Relatórios entregues
- Ordem da barra de visualização: Entregue (azul claro), Editar relatório, Imprimir relatório, Fechar (verde); ações administrativas existentes preservadas.
- Editar respeita permissões e usa o editor existente. Correção de relatório entregue conserva o status entregue e registra a correção. O botão Entregue fica desabilitado como indicador quando já entregue.
- Novo Fechar inferior fecha a visualização; o fechamento superior continua disponível.

5. Classificação de risco
- Ao salvar a ficha, classificação de risco colore o TEXTO do nome nos blocos e na listagem: azul, verde, amarelo em tom legível, laranja e vermelho.
- Cor de risco tem prioridade sobre o roxo de Avaliação. Remover classificação restaura a apresentação padrão/roxa.
- patient-risk.js resolve a classificação por identidade canônica; nunca por código 0 ou apenas nome. Equipe recebe índice de classificações; conta individual usa a cópia do campo no agendamento.
- Salvar ficha sincroniza somente riskClassification/updatedAt nos agendamentos vinculados, sem modificar relatórios ou demais dados do atendimento. Novo agendamento copia a classificação. Falha parcial na sincronização deve informar que a ficha foi salva e a atualização das cores ficou pendente.

6. Calendário
- Dia totalmente travado fica cinza escuro no calendário do profissional selecionado, com descrição acessível de dia travado.
- Cálculo considera horários/colunas configurados, exige ao menos um bloqueio e nenhum espaço livre (pacientes já agendados são preservados). Bloqueio parcial não marca o dia inteiro.
- Liberar um horário remove a indicação; seleção do dia mantém contorno. Consulta cobre o mês visível e dias adjacentes, respeita profissional/conta e ignora callbacks antigos.

CONTEXTO ANTERIOR DESTA CONVERSA, A PRESERVAR:
- Demonstração isolada com dados fictícios locais e limpeza/reinício sem atingir produção; não ampliar escopo por conveniência.
- Ficha de evolução: corpo anatômico frente/costas independentes, regiões clicáveis que ficam azuis, novo clique desmarca; descrição regional exigida antes de salvar. Evoluções datadas com texto/EVA, EVA atual baseado no registro mais recente e possibilidade de correção.
- As imagens/requisitos do corpo incluíram transparência, cobertura azul precisa e correção de invasão tórax/braço. Não afirmar que há modelo 3D real: o histórico visível usa imagens frente/costas e áreas clicáveis. Revalidar a implementação atual antes de editar essas máscaras.
- O usuário relatou/publicou regras Firebase anteriormente e identificou duplicidade; as mudanças de UI documentadas aqui não exigiram nova publicação de regras. Publicação posterior em outro contexto não foi verificada.

VALIDADO NESTA CONVERSA:
- Verificação sintática de JavaScript e testes locais com Node/JSDOM e mocks das operações Firebase.
- Scroll por conta/data/período, restauração ao retornar e proteção contra tela oculta; identidades de Avaliação, homônimos código 0, pesquisa e escopo de assinaturas.
- Edição/correção de relatório entregue, ordem dos botões, permissões e fechamento.
- Pesquisa/seleção de paciente e convênio, catálogo/administração de tratamentos, proteção de provisórios, isolamento da demonstração e grade individual/múltiplas agendas.
- Seleção por clique/pointerdown e pelos ícones da barra, ambos os fluxos de ação, remarcação com histórico, data de confirmação, isolamento de identidade e opções inertes de impressão.
- Todas as cores de risco, prioridade sobre roxo, remoção da classificação, sincronização só dos agendamentos relacionados.
- Calendário: dia inteiro, parcial/destravar, manutenção de pacientes, destaque da seleção e isolamento entre profissionais.
- Os testes são evidência local de comportamento; não equivalem a homologação visual no navegador da clínica, regras emuladas para cada mudança ou execução ponta a ponta em produção.

REFERÊNCIAS TÉCNICAS:
- script.js, index.html, app-pages.css
- evaluation-agenda.js, evaluation-position.js, evaluation-patients.js
- floating-lists.js, patient-risk.js, agenda-settings.js
- tests/: pesquisas, provisórios, Avaliação, grade individual, múltiplas agendas, mobile e isolamento de demonstração.
- Commits de referência: d6120a6 (scroll/Avaliação); 2712bb2 (relatórios); aafbf5d (nome/convênios); bffe7af (catálogo); 6e2382a (listas/profissional); ebcad74 (ações/histórico); a976b1c (fluxos de seleção); be31ba7 (menu Imprimir); 6f2a7e8 (risco); 0e5a50a (calendário).

PENDENTE / LIMITES:
- Homologar desktop/mobile após atualização do Pages, especialmente seleção -> ação, listas junto ao limite inferior da tela e cores reais em agendamentos existentes.
- Os relatos de fluxo invertido motivaram mais de uma correção; não assumir confirmação do usuário após a última versão.
- Verificar concorrência de remarcação entre duas recepções: a origem é transacional, mas a checagem de destino é prévia e não constitui reserva atômica de uma célula livre.
- Confirmar permissões/volume de sincronização de risco em produção e comportamento com agendas personalizadas; não ampliar acesso de profissionais individuais para resolver visualização.
- Botões provisórios de formulários continuam deliberadamente sem funcionalidade.
- Não há autorização implícita deste registro para limpar dados, executar novas migrações ou publicar regras.

PRÓXIMO PASSO: abrir a versão atual com dados fictícios, confirmar visualmente seleção -> Confirmar/Desmarcar/Remarcar, cor de risco e dia travado por profissional; registrar somente resultados efetivamente observados antes de desenvolver os formulários.

VÍNCULOS: [índice canônico](https://github.com/mrserluiz/MANUAL-MEMORY-SYSTEM/blob/main/memories/INDEX.md), [código](https://github.com/mrserluiz/APFlow), [último commit desta etapa](https://github.com/mrserluiz/APFlow/commit/0e5a50aeea07b5c50281729b99a5a630398edbed).

<END UPDATE>

UPDATE > 02/12/26 - 23:02 - M001A

**Objetivo.** Interface web para organizar agendas, autorizações e o fluxo de relatórios: solicitação pela recepção, confecção pelo profissional responsável e entrega.

**Estado verificado no repositório.** A interface HTML/CSS/JavaScript possui telas de agendas, relatórios e portais de convênios. O manifesto configura a abertura independente como PWA; a configuração Firebase aponta para Cloud Functions e regras do Firestore. A presença dessa configuração não comprova a versão implantada nem o estado dos dados em produção.

**Decisão de continuidade.** O nome curto usado nas listas deve ser tratado separadamente do nome completo. Antes de mudar cadastros de profissionais, preserve os vínculos existentes com agendas e relatórios. Prefira inativar a apagar quando houver dependências.

**Próxima validação.** Exercitar, com dados fictícios, cadastro e inativação de profissionais, preservação de vínculos e o ciclo completo de um relatório, inclusive permissões de cada perfil. Não incluir dados de pacientes, credenciais, capturas de produção ou registros clínicos nesta memória pública.

**Fontes.** [README](../README.md), [interface](../index.html), [manifesto](../manifest.webmanifest), [configuração Firebase](../firebase.json) e [regras de acesso](../firestore.rules).

<END UPDATE>
