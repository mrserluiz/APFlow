# Ficha de evolução do paciente

Ao tocar no paciente na agenda, médicos e fisioterapeutas abrem uma ficha com código, nome, EVA inicial e atual, mapa corporal de frente e costas e histórico por data. O mapa é esquemático, com regiões selecionáveis por toque, teclado ou caixas de seleção, e permite descrever a dor. Não é um modelo anatômico 3D.

“Nova evolução” usa a data do agendamento selecionado. O profissional informa narrativa e EVA inteira entre 0 e 10. “Fechar e salvar” salva o registro e retorna ao histórico. Não altera agendamento, presença ou relatório. O registro salvo é imutável; “Complementar / corrigir” cria uma nova entrada ligada ao original, do mesmo autor e atendimento. EVA inicial e atual são os valores da primeira e última evolução visível, respectivamente.

Registros reais ficam em `evolucoesPacientes/{patientKey}/registros/{id}`. A chave usa o ID cadastral quando disponível e o código como alternativa, nunca somente o nome. Agendamentos sem ID/código devem ser vinculados a um cadastro. As regras conferem paciente, código, setor, data, autor e horário do servidor contra o agendamento. Não se pode salvar em agendamento cancelado/travado. Para fichas históricas sem ID, mantenha o código original: uma troca posterior de identificador não migra registros automaticamente.

As contas individuais veem registros dos seus setores atribuídos; médicos/fisioterapeutas com os cargos de equipe e administradores têm acesso clínico. Recepção e financeiro não recebem acesso à nova coleção. A consulta usa o caminho do paciente e filtro somente por setor, sem novo índice composto.

Dr.Teste usa apenas o estado demonstrativo local, inclusive evoluções, correções e limpeza. O botão de ações do agendamento na ficha mantém confirmação e desmarcação demonstrativas. Nenhum registro demonstrativo é enviado ao Firebase.

## Publicação

Publicar o arquivo `firestore.rules` atualizado no projeto `apflow-clinic`. Esta versão acrescenta permissões da nova coleção e não migra nem altera registros existentes. A demonstração funciona sem essa publicação; as fichas reais exigem as novas regras. Atualizar a página para carregar a versão `20261216-07`.

## Validação

`npm run test:evolution-ui` e `npm run test:evolution-integration` em `tests/` verificam a ficha e o isolamento demonstrativo. `npm run test:evolution-rules` usa somente o emulador, projeto `demo-apflow-evolution`. Inclui negações de paciente, autor e setor falsificados, limites de EVA, recepção, anônimo e alteração/exclusão do histórico.
