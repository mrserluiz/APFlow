# Testes de acesso individual

Requer Node.js 20+ e Java 21+.

```sh
cd tests
npm install
npm test
```

Usa exclusivamente o projeto fictício `demo-apflow-invites` no emulador local. Executa o resgate de código da aplicação e verifica permissões, isolamento por profissional, expiração, substituição, concorrência e uso único. Não acessa dados de produção.

## Agenda individual e correções de relatórios

Após `npm install`, execute `npm run test:mobile` para validar os controles de data, o carregamento independente e a preservação da entrega ao corrigir. Execute `npm run test:reports` para validar permissões de edição no emulador, inclusive bloqueios de acesso a relatórios de outros profissionais e de alteração da entrega original.

## Demonstração isolada e múltiplas agendas

`npm run test:demo` verifica a conta de teste exata, persistência local, ciclo dos relatórios, agendamento fictício e limpeza sem chamadas ao banco. `npm run test:multi-ui` verifica os vínculos administrativos e a troca de setor. `npm run test:multi-rules` valida leitura e edição somente das agendas atribuídas, bloqueio de autoatribuição e compatibilidade dos vínculos antigos.
