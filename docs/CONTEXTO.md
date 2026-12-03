# Memória de contexto: APFlow

- ID: `APFLOW`
- Escopo: somente este projeto.
- Índice: [Manual Memory System](https://github.com/mrserluiz/MANUAL-MEMORY-SYSTEM/blob/main/memories/INDEX.md).

## Updates

UPDATE > 02/12/26 - 23:02 - M001A

**Objetivo.** Interface web para organizar agendas, autorizações e o fluxo de relatórios: solicitação pela recepção, confecção pelo profissional responsável e entrega.

**Estado verificado no repositório.** A interface HTML/CSS/JavaScript possui telas de agendas, relatórios e portais de convênios. O manifesto configura a abertura independente como PWA; a configuração Firebase aponta para Cloud Functions e regras do Firestore. A presença dessa configuração não comprova a versão implantada nem o estado dos dados em produção.

**Decisão de continuidade.** O nome curto usado nas listas deve ser tratado separadamente do nome completo. Antes de mudar cadastros de profissionais, preserve os vínculos existentes com agendas e relatórios. Prefira inativar a apagar quando houver dependências.

**Próxima validação.** Exercitar, com dados fictícios, cadastro e inativação de profissionais, preservação de vínculos e o ciclo completo de um relatório, inclusive permissões de cada perfil. Não incluir dados de pacientes, credenciais, capturas de produção ou registros clínicos nesta memória pública.

**Fontes.** [README](../README.md), [interface](../index.html), [manifesto](../manifest.webmanifest), [configuração Firebase](../firebase.json) e [regras de acesso](../firestore.rules).

<END UPDATE>
