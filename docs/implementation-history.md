# Histórico de implementação do Hidroscan

## Etapa 1 — Fundação

- O backend passou a usar SQLite com migrações do Django e configurações separadas em `setup/settings/base.py`, `dev.py` e `prod.py`.
- A API adotou sessão Django, CSRF, paginação e permissão autenticada por padrão. O schema OpenAPI e o Swagger exigem sessão.
- O WhiteNoise foi configurado para servir arquivos estáticos. A configuração local usa um `.env` na raiz, conforme o [README](../README.md#configurar-o-env).

## Etapa 2 — Contas, cadastros e escopo de dados

- O usuário passou a autenticar por e-mail. A migração `accounts.0002_normalize_existing_emails` normaliza os endereços e sinaliza colisões antes de aplicar a alteração.
- O morador vê seus imóveis. Operadores e técnicos veem os imóveis das regiões atribuídas, ou todos quando habilitados para acesso global. O administrador vê todos os imóveis.
- Técnicos precisam verificar o e-mail antes de entrar. O código tem validade de cinco minutos e cinco tentativas. O administrador pode solicitar outro código, e a API limita tentativas por IP. A verificação dispensa sessão e exige CSRF.
- A API e o Django Admin registram eventos de auditoria nas operações administrativas previstas. Mudanças críticas usam transações com o respectivo evento. A chave do dispositivo é armazenada como hash.

## Etapa 3 — Ingestão e monitoramento

- Dispositivos ativos enviam leituras a `POST /api/leituras/` usando `X-Device-Key`. O serviço usa o identificador externo e o dispositivo para reconhecer reenvios e calcula o consumo pela diferença entre volumes consecutivos.
- O dashboard, as leituras por imóvel e o consumo por período ficaram disponíveis na API autenticada, respeitando o escopo de imóveis.
- Foram adicionados `seed_demo` para a carga local e `simulate_readings` para simular leituras com uma janela de até 48 horas. Os comandos estão no [guia de execução](guia-execucao-e-acesso.md#dados-de-demonstração).

## Etapa 4 — Operação

- Uma leitura que atinge o limiar de consumo incremental abre um alerta ou atualiza o contador de um alerta aberto para o mesmo dispositivo e regra. O valor padrão é 10 m³.
- Ocorrências ganharam histórico de atualizações, e ordens de serviço passaram a registrar a execução de ocorrências. Técnicos consultam as ordens atribuídas a eles dentro do escopo de imóveis.
- Moradores passaram a abrir solicitações para seus imóveis. Perfis operacionais podem atualizar o status no escopo autorizado. A conclusão exige um parecer de resolução.

## Etapa 5 — Válvulas e relatórios

- O comando de válvula passou a exigir motivo e perfil operacional. A atualização do estado lógico, o registro do comando e a auditoria são feitos na mesma transação.
- A API passou a exportar consumo, leituras, alertas e ocorrências em CSV ou PDF. A exportação ficou fora das telas e da homologação do MVP local. O endpoint permanece disponível para usuários autenticados, respeitando o escopo de imóveis.

## Etapa 6 — Integração React e Django

- O frontend passou a consultar a API para login, sessão e dados operacionais. As telas tratam carregamento, listas vazias e falhas recuperáveis. Os comunicados do morador continuaram com conteúdo de demonstração.
- O proxy do Vite passou a encaminhar `/api` ao Django, com as origens da porta 5173 autorizadas para CSRF em desenvolvimento. O cliente HTTP envia cookies de sessão e o cabeçalho `X-CSRFToken` nas operações de escrita.
- A atualização periódica do monitoramento e da visão geral do morador usa um intervalo de 30 segundos.

## Etapa 7 — Entrega local da SPA

- O Django passou a servir o build de `frontend/dist/`. As rotas do React aceitam acesso direto e recarga, e a API devolve `404` em JSON para rotas desconhecidas.
- A configuração de produção passou a fixar `DEBUG=False` e oferecer parâmetros de cookies seguros, redirecionamento HTTPS e HSTS. A homologação ocorreu em ambiente local.

## Etapa 8 — Homologação local em 28/11/2026

A revisão fechou as divergências entre a interface e a API. A tela de equipamentos passou a usar o campo `state` retornado pelo comando de válvula. As listas passaram a oferecer paginação ou a buscar as páginas necessárias para suas consultas. A exclusão de usuário com vínculos protegidos passou a retornar `409`, com auditoria na mesma transação da exclusão.

A homologação foi registrada em Windows, com Chrome headless, uma cópia restaurada do SQLite e a SPA servida pelo Django. A integração via Vite foi verificada no aceite da Etapa 6.

| Fluxo | Evidência registrada |
| --- | --- |
| Sessão e perfis | Login e logout dos quatro perfis, sessão preservada após recarga e rejeição do login sem CSRF. |
| Verificação de técnico | Consulta do código no console local, verificação e liberação do login. |
| Escopo | Morador e operador acessaram apenas os imóveis permitidos. O administrador consultou ambos os imóveis do teste. |
| Leituras e alertas | Ingestão, reenvio idempotente, alerta por pico, atualização do contador e reconhecimento auditado. |
| Ocorrências e ordens | Atualização com validação de transições e de atribuição ao técnico. |
| Solicitações | Abertura pelo morador, análise pelo operador e exigência de parecer para concluir. |
| Válvula | Consulta no escopo, validação das permissões e do motivo, atualização do cartão e auditoria do comando. |
| Interface | Navegação pelas listas, recarga em rotas internas e estados de carregamento, erro e lista vazia. |

O registro do aceite local indica 92 testes aprovados, migrações em dia, schema OpenAPI validado e build e lint concluídos com avisos. O histórico técnico está refletido no [relatório de implementação](implementation-report.md).

## Revisão de credenciais em 29/11/2026

- A carga de demonstração passou a ler senhas e chaves distintas do ambiente ao criar registros. Execuções posteriores preservam credenciais existentes.
- As credenciais fixas anteriormente usadas na demonstração foram substituídas na base local. Cópias antigas da base exigem a troca das credenciais que ainda estiverem em uso.
- A configuração de produção passou a recusar backends de e-mail de console e de arquivo.
- O registro dessa revisão indica 94 testes aprovados em SQLite em memória. As verificações do Django, a validação do schema, a checagem de migrações, a coleta de estáticos, o build e o lint também foram concluídos.
