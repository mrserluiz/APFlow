# Avaliações e configuração das agendas

## Administração

Em Administração → Profissionais, cada profissional/agenda tem o botão **Configurar agenda**. O administrador pode escolher Colunas ou Listagem, intervalo de 5 a 180 minutos e até seis períodos. Os períodos não podem se sobrepor. Primeiro e último horário são horários de início de atendimento; a configuração vale para as datas dessa agenda, sem editor semanal por dia da semana.

Os padrões anteriores são preservados quando não existe configuração: intervalos de 40 minutos, manhã 08:00–11:20 e tarde 13:00–18:20, respeitando o setor de manhã/tarde. A nova agenda Avaliação usa listagem e intervalos de 20 minutos por padrão. O administrador pode mudar inclusive esse formato.

A categoria **Avaliações** aparece antes de Médico no diretório. A agenda Avaliação começa vazia; não há criação de pacientes, relatórios ou agendamentos de exemplo fora da conta demonstrativa.

## Listagem

Cada horário aparece como linha com paciente, presença, cobrança, convênio, tipo, última visita e prontuário. Dados indisponíveis aparecem como traço; códigos e datas não são inventados. Ao agendar, os metadados disponíveis no cadastro são copiados para o agendamento. Trocar o paciente não carrega o prontuário ou última visita do paciente anterior.

Agendar, encaixar, confirmar, cobrar, remarcar, travar e destravar continuam usando as ações existentes. Médicos/fisioterapeutas autorizados abrem a evolução do paciente. Horários antigos fora da configuração, encaixes e múltiplos agendamentos no mesmo horário continuam visíveis. Alterar a configuração não remarca nem apaga atendimentos. Travar um dia respeita os horários configurados e grava em lotes de até 400 operações.

## Contas vinculadas

A configuração fica em `profissionais/{id}.agendaConfig`. Ao salvar, o administrador também atualiza os dados de apresentação das contas já vinculadas, sem alterar cargos ou permissões. Novos vínculos copiam a configuração. No acesso individual, somente os documentos das agendas atribuídas são consultados para buscar a configuração atual; o profissional deve atualizar a página após uma alteração administrativa.

É necessário publicar a versão atualizada de `firestore.rules`: ela permite obter o documento de metadados de uma agenda atribuída ao profissional ativo. Não permite listar todos os profissionais, ler outras agendas ou ler fichas administrativas privadas. Só administradores alteram a configuração.

## Testes

Testes de interface e configuração cobrem horários padrão/personalizados, validação de períodos, mudança de formato, preservação de atendimentos, agendamento correto, navegação por teclado, falha ao salvar e sincronização restrita às contas vinculadas. O teste de regras usa somente o emulador e confirma leitura limitada à agenda atribuída, bloqueio de alterações pelo profissional e manutenção das restrições às fichas privadas.
