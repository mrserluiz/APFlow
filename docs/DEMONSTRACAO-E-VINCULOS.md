# Demonstração e vínculos de agendas

## Conta de demonstração

A conta já vinculada à ficha Dr.Teste tem exemplos fictícios exclusivos: agendamentos para hoje e dias próximos, horários livres e travados, presença e relatórios em quatro etapas. As alterações ficam no navegador, em uma chave própria da conta e do dia, sem leitura ou gravação nas coleções de atendimentos e relatórios reais. Cada navegador começa com seus próprios exemplos.

Use **Limpar demonstração** para esvaziar os exemplos locais ou **Reiniciar demonstração** para recriá-los. Os relatórios impressos recebem a marca de demonstração. A conta de demonstração não pode receber vínculos com outras agendas pela interface administrativa.

O antigo gerador global de demonstração foi substituído por uma indicação da conta Dr.Teste; ele deixa de inserir exemplos nas agendas de outros profissionais.

## Uma conta, várias agendas

Em **Administração → Usuários e cargos → Vincular agendas**, selecione os setores que a pessoa poderá acessar. O vínculo principal é preservado. Ao salvar, o acesso passa a ser individual, limitado às agendas selecionadas. No próximo acesso, o profissional encontrará o seletor **Agenda / setor**. O resumo de boas-vindas reúne pacientes do dia e relatórios pendentes de todos os setores atribuídos.

A operação atualiza os vínculos de acesso da conta; não altera atendimentos ou relatórios existentes. As regras de `firestore.rules` precisam estar publicadas para liberar os vínculos adicionais. Contas antigas com uma só agenda continuam compatíveis.
