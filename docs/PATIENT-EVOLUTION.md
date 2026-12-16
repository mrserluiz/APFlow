# Ficha de evolução do paciente

Ao tocar no paciente na agenda, médicos e fisioterapeutas abrem uma ficha com código, nome, EVA inicial e atual, mapa corporal de frente e costas e histórico por data. O corpo usa um atlas de imagens de frente e costas com canal alfa transparente, preparado a partir das ilustrações fornecidas. Botão, controle de rotação e gesto horizontal alternam as duas vistas. Regiões anatômicas selecionadas recebem uma sobreposição azul que preserva os detalhes musculares. Cada região tem uma descrição própria e pode ser desmarcada ou editada. A rotação alterna as duas vistas 2D, sem malha tridimensional.

“Nova evolução” usa a data do agendamento selecionado. O profissional informa narrativa e EVA inteira entre 0 e 10. Ao voltar ou fechar a edição, as alterações são salvas automaticamente. “Fechar e salvar” também retorna ao histórico. Se a gravação falhar, o editor permanece aberto com o texto preservado. Fechar a aba ou o navegador exige confirmação quando há alterações pendentes; não depende de uma gravação insegura durante o descarregamento da página. Não altera agendamento, presença ou relatório. Ao tocar em uma evolução existente, seu autor pode editá-la. A interface exibe a versão atual; cada salvamento cria uma revisão ligada ao original e as versões anteriores ficam no histórico de alterações. A EVA inicial mantém o valor da primeira evolução original; a EVA atual considera a evolução atualizada mais recentemente, inclusive uma edição feita em data posterior. Alterar somente o mapa corporal não cria uma EVA nem uma evolução fictícia.

Registros reais ficam em `evolucoesPacientes/{patientKey}/registros/{id}`. A chave usa o ID cadastral quando disponível e o código como alternativa, nunca somente o nome. Agendamentos sem ID/código devem ser vinculados a um cadastro. As regras conferem paciente, código, setor, data, autor e horário do servidor contra o agendamento. Registros do tipo `body-map` podem ser salvos sem narrativa/EVA e são separados das evoluções diárias. As descrições por região são transportadas em `painDetails` como JSON textual limitado a 120.000 caracteres, para manter a validação das regras dentro do limite de expressões. O cliente aceita apenas as 45 regiões distintas entre frente e costas conhecidas e descrições textuais de até 2.000 caracteres por região. Não se pode salvar em agendamento cancelado/travado. Para fichas históricas sem ID, mantenha o código original: uma troca posterior de identificador não migra registros automaticamente.

As contas individuais veem registros dos seus setores atribuídos; médicos/fisioterapeutas com os cargos de equipe e administradores têm acesso clínico. Recepção e financeiro não recebem acesso à nova coleção. A consulta usa o caminho do paciente e filtro somente por setor, sem novo índice composto.

Dr.Teste usa apenas o estado demonstrativo local, inclusive evoluções, correções e limpeza. O botão de ações do agendamento na ficha mantém confirmação e desmarcação demonstrativas. Nenhum registro demonstrativo é enviado ao Firebase.

## Publicação

Publicar o arquivo `firestore.rules` atualizado no projeto `apflow-clinic`. Esta versão acrescenta permissões da nova coleção e não migra nem altera registros existentes. A demonstração funciona sem essa publicação; as fichas reais exigem as novas regras. Atualizar a página para carregar a versão `20261216-09`.

## Validação

`npm run test:evolution-ui` e `npm run test:evolution-integration` em `tests/` verificam a ficha e o isolamento demonstrativo. `npm run test:evolution-rules` usa somente o emulador, projeto `demo-apflow-evolution`. Inclui negações de paciente, autor e setor falsificados, limites de EVA, recepção, anônimo e alteração/exclusão do histórico.


O destaque utiliza a transparência do próprio atlas como máscara, sem desenhar polígonos de seleção visíveis. Os contornos clicáveis usam as coordenadas do atlas. A seta abaixo dos pés e as bordas laterais alternam as faces. Cada face tem identificadores e descrições independentes; registros antigos sem face são preservados apenas na face anterior, exceto regiões que já eram exclusivamente posteriores.
