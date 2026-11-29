# Hidroscan — Implementações e plano da Etapa 6

Este documento consolida as decisões e entregas verificadas das etapas 1 a 5 e define a estratégia da etapa 6: integrar o frontend React/Vite à API Django. O backend já possui os domínios principais; o frontend ainda utiliza autenticação e conjuntos de dados simulados.

O estado atual da integração e da entrega local está nos registros de aceite das etapas 6 e 7 e na homologação de 28/11/2026.

## Visão do estado atual

```text
Frontend React/Vite
  └── /api/* — sessão e CSRF
        └── Django REST Framework
              ├── serviços e transações
              ├── regras puras de alertas
              └── ORM Django → SQLite

Sensor/simulador
  └── POST /api/leituras/ — X-Device-Key
        └── serviço de leituras → motor de alertas
```

- Banco: SQLite em `db.sqlite3`, ignorado pelo Git.
- Schema: models e migrations Django são a fonte de verdade.
- Contrato: `GET /api/schema/`; documentação interativa: `GET /api/docs/`.
- Autenticação web: sessão Django e token CSRF.
- Autenticação de dispositivo: somente `X-Device-Key` no endpoint de ingestão.

## Etapa 1 — fundação

### Implementado

- Settings separados em `setup/settings/base.py`, `dev.py` e `prod.py`.
- SQLite fixado como banco da aplicação; MySQL e `mysqlclient` foram removidos da configuração do projeto.
- Django REST Framework configurado com `SessionAuthentication`, paginação e permissão autenticada padrão.
- `drf-spectacular` configurado para schema e documentação OpenAPI.
- WhiteNoise configurado para arquivos estáticos de produção.
- DRF atualizado para `3.18.3`, compatível com Django `6.1.2`.

### Configuração de ambiente

A sintaxe pendente de `SECRET_KEY` no `.env` foi corrigida manualmente na etapa 1. O backend agora pode ler a variável com `django-environ` no formato `CHAVE=valor`.

O `.env.example` continua sendo o modelo versionado de variáveis suportadas. No ambiente local, apenas `SECRET_KEY` é obrigatória no código atual; `DEBUG`, `ALLOWED_HOSTS`, `TIME_ZONE`, `EMAIL_BACKEND`, `DEFAULT_FROM_EMAIL` e `ALERT_CONSUMPTION_THRESHOLD` possuem valores padrão, mas devem ser declarados explicitamente no `.env` de cada ambiente para tornar o comportamento previsível.

### Resultado técnico da etapa

- `manage.py`, WSGI e ASGI selecionam settings de desenvolvimento de forma explícita.
- `base.py` concentra configurações comuns, `dev.py` mantém `DEBUG=True` e `prod.py` inicia com `DEBUG=False`.
- A conexão é sempre `django.db.backends.sqlite3`, com arquivo em `BASE_DIR / db.sqlite3`.
- O middleware contém sessão, CSRF, autenticação Django e WhiteNoise na ordem necessária para autenticação web e arquivos estáticos.
- O DRF usa `SessionAuthentication`, paginação por página e `IsAuthenticated` como permissão padrão.
- `/api/schema/` e `/api/docs/` usam `SERVE_PERMISSIONS = IsAuthenticated`; isso substitui o padrão `AllowAny` do drf-spectacular e evita expor a descrição dos endpoints anonimamente.
- `USE_TZ=True` e UTC são adotados no backend; a conversão para horário de Recife será responsabilidade do frontend.

## Etapa 2 — usuários, escopo e cadastros

### Correções posteriores à revisão técnica

- Schema e documentação OpenAPI agora exigem usuário autenticado por meio de `SPECTACULAR_SETTINGS["SERVE_PERMISSIONS"]`. O padrão do `drf-spectacular` seria `AllowAny` e deixaria `/api/schema/` e `/api/docs/` públicos.
- O cadastro administrativo de usuário exige `role`; a ausência retorna validação `400`, em vez de gerar erro interno no serviço.
- A verificação de e-mail passou a receber `email + code` sem exigir sessão, permitindo que técnicos ainda não verificados concluam o fluxo. A escrita continua protegida por CSRF e respostas inválidas são genéricas.
- Tentativas inválidas de verificação são persistidas antes da resposta de erro. Após cinco falhas, novos códigos, inclusive corretos, são recusados até o envio de novo código.
- A auditoria genérica por `post_save` de usuário foi removida. Ela registrava mudanças internas, como `last_login`, e atribuía a alteração ao usuário afetado. Criação e edição administrativas são agora auditadas no endpoint com o administrador autenticado como ator; login e logout permanecem eventos explícitos.
- Na criação de dispositivo, `active` é aceito e persistido. `valve_state` é somente leitura e qualquer tentativa de defini-lo pela API é recusada; o estado só muda pelo comando de válvula auditado.

### Entidades

| App | Entidades/responsabilidades |
| --- | --- |
| `accounts` | `User` por e-mail, perfis, verificação de técnico e sessão. |
| `hidroscan` | `Region`, `Property`, `Device`, `RegionAccess` e `AuditLog`. |

O usuário customizado possui os perfis `morador`, `operador`, `tecnico` e `administrador`. Técnicos só autenticam após e-mail verificado. O código de verificação possui hash, validade de cinco minutos, limite de cinco tentativas e uso único.

### Escopo de dados

`imoveis_visiveis(usuario)` é o ponto central de autorização:

- administrador: todos os imóveis;
- morador: imóveis em que é proprietário;
- operador/técnico com `todas_regioes`: todos;
- operador/técnico comum: imóveis nas regiões cadastradas em `RegionAccess`;
- operador/técnico sem região: nenhum imóvel.

Recursos fora do escopo retornam `404`, não confirmação de existência.

### Endpoints

| Endpoint | Método | Finalidade |
| --- | --- | --- |
| `/api/auth/csrf/` | GET | Emite cookie CSRF. |
| `/api/auth/login/` | POST | Inicia sessão; exige CSRF. |
| `/api/auth/logout/` | POST | Encerra sessão. |
| `/api/auth/me/` | GET | Retorna usuário da sessão. |
| `/api/auth/verificacao-email/` | POST | Confirma código do técnico. |
| `/api/usuarios/` | CRUD | Administração de usuários. |
| `/api/regioes/` | CRUD | Regiões. |
| `/api/imoveis/` | CRUD | Imóveis, com escopo. |
| `/api/dispositivos/` | CRUD | Dispositivos; chave só é recebida, nunca retornada. |
| `/api/acessos-regiao/` | CRUD | Vínculos de região. |
| `/api/auditoria/` | GET | Auditoria administrativa. |

`AuditLog` é imutável. Login, logout e mudanças críticas registram ator, ação, recurso, detalhes e data.

### Fluxos internos implementados

#### Cadastro administrativo de usuário

1. Um administrador envia e-mail, senha, nome opcional, perfil e `todas_regioes` para `/api/usuarios/`.
2. `UserCreateSerializer` exige senha com ao menos oito caracteres e `role` explícito.
3. O serviço usa os hashers do Django; senha nunca é retornada nem armazenada em texto puro.
4. Para morador, operador e administrador, `email_verificado` é marcado como verdadeiro no serviço. Para técnico, é criado código de verificação com hash, expiração de cinco minutos e contador zerado.
5. A criação é auditada com o administrador autenticado como `actor` e o novo usuário como recurso afetado.

#### Verificação de técnico

1. O técnico recebe um código numérico por e-mail — console em desenvolvimento, SMTP quando configurado para produção.
2. Sem sessão, o cliente obtém CSRF em `/api/auth/csrf/` e envia `email + code` para `/api/auth/verificacao-email/`.
3. O serviço bloqueia a linha de verificação durante a conferência, impede código usado, vencido ou com cinco tentativas anteriores.
4. Cada código incorreto incrementa e persiste `attempts`; após a quinta falha, inclusive um código correto é recusado até o reenvio de novo código.
5. Código válido marca a verificação como usada, atualiza `email_verificado=True` e gera evento auditado `user.email_verified`.
6. As respostas inválidas são genéricas, para não revelar se um e-mail possui código pendente.

#### Dispositivos e chaves

1. Administrador cria dispositivo com imóvel, nome, número de série, `device_key` e, opcionalmente, `active`.
2. A chave recebida é transformada em hash por `Device.set_device_key()`; a API nunca devolve a chave original.
3. `valve_state` não pode ser definido por cadastro/edição genérica. Ele só muda pelo serviço de comando da válvula, que exige motivo e auditoria.
4. A criação do dispositivo e sua auditoria ocorrem na mesma transação.

### Ajustes e resolução das pendências da etapa 2

- **Reenvio de código de verificação**: implementado endpoint `POST /api/auth/reenvio-verificacao/` acessível por administrador autenticado, permitindo emitir novo código para técnicos não verificados, com cooldown de 60 segundos entre reenvios e auditoria da ação (`user.verification_resent`).
- **Throttling e proteção contra spoofing**: adicionado `VerificationRateThrottle` limitando em 10 requisições por minuto por IP no endpoint público de conferência de código e configurado `NUM_PROXIES` em `REST_FRAMEWORK` (padrão 0 em desenvolvimento para uso direto de `REMOTE_ADDR`), impedindo contorno de throttle por forjamento de cabeçalho `X-Forwarded-For`.
- **Normalização e tratamento de e-mail**: padronizado o salvamento de e-mails em caixa baixa tanto em `clean()` e `save()` no model `User`, quanto em `LoginSerializer`, `UserCreateSerializer`, `UserSerializer` e `authenticate_user`. Criada migração de dados `accounts.0002_normalize_existing_emails` com detecção proativa e bloqueio com mensagem detalhada em caso de colisões prévias. A validação de e-mail na API rejeita duplicidades case-insensitive com `400 Bad Request` antes do banco, prevenindo `IntegrityError` (500).
- **Unificação de constantes de verificação**: `VERIFICATION_TTL` centralizado em `accounts.models` e reutilizado em `services.py` (`send_verification_code` e `resend_verification_code`) e `verification_expiry`.
- **Auditoria explícita em login e logout**: os endpoints `login_view` e `logout_view` em `accounts.views` registram explicitamente as ações `auth.login` e `auth.logout` via `register_audit`. A interceptação genérica por signals em `hidroscan.signals` foi desativada para manter a decisão arquitetural de auditoria explícita em endpoints sem redundância.
- **Auditoria na exclusão de usuário via API**: adicionado `perform_destroy` em `UserViewSet` (`accounts.views`) registrando `user.deleted` na auditoria com o administrador autenticado como ator antes de efetivar a remoção.
- **Formulários e operações no Django Admin**:
  - `UserAdmin` agora conta com `UserCreationForm` e `UserChangeForm` dedicados, adaptados ao modelo sem `username` e com campos `password_confirm`, `role` e `todas_regioes`. O formulário de edição inclui link funcional `<a href="../password/">` para alteração de senha.
  - Novos usuários criados no Admin recebem `email_verificado=True` automaticamente, com exceção de técnicos, que recebem código de verificação disparado no cadastro.
  - `DeviceAdmin` utiliza `DeviceAdminForm`, formalmente estruturado em `hidroscan/forms.py` (pertencente ao domínio de `hidroscan` e reexportado em `accounts/admin.py` para total compatibilidade retroativa), com campo seguro para inserção/redefinição de chave (`device_key`), gerando o hash correto no salvamento.
  - Sobrescrito `delete_queryset` em todos os `ModelAdmin`s para garantir auditoria em exclusões em massa, e operações de salvamento/exclusão envolvidas em `transaction.atomic()` para evitar registros órfãos de auditoria caso ocorra falha de banco.
- **Configuração de Proxy e Throttle**: `.env.example` atualizado documentando `NUM_PROXIES` para ambientes atrás de proxy reverso e direto.
- **Cobertura de Testes**: suíte de `accounts` expandida para 32 testes (cobrindo formulários de criação/edição do Admin, detecção de colisão na migração, fieldsets, validações de senha, bloqueio de throttle mesmo com falsificação de `X-Forwarded-For`, duplicidades case-insensitive na API, auditoria explícita de login/logout e exclusão auditada de usuário via API) e `hidroscan` com 6 testes (cobrindo escopo regional, isolamento de morador, chave confidencial e `DeviceAdminForm`).
- **Link "Esqueceu a senha?"**: removido do formulário de login no frontend React para não induzir fluxo inexistente antes de sua especificação.
- **Registro no Django Admin com auditoria**: criados registros de models em `accounts/admin.py` e `hidroscan/admin.py` com auditoria em `save_model`, `delete_model`, `delete_queryset` e `user_change_password`.

### Decisões consolidadas e pendências da etapa 2

- **Recuperação de senha**: Não haverá recuperação de senha no MVP. Não existe código conflitante ou em aberto no backend (rotas inexistentes retornam 404, validado por teste). O link visual no frontend já foi removido. A troca de senha de usuários é realizada diretamente pelo administrador no Django Admin via formulário padrão (`user_change_password`), agora com auditoria explícita (`user.password_changed`) e validação de login com a nova credencial comprovada por teste automatizado.
- **Acoplamento entre apps**: Definido manter o acoplamento atual entre `accounts` e `hidroscan` (com `accounts.views` e `accounts.admin` utilizando `register_audit` de `hidroscan`). Em uma aplicação monolítica executada localmente, essa dependência não gera impacto operacional nem import circular em runtime, conforme comprovado por verificação do sistema (`check`) e testes integrados.
- **Auditoria por shell**: Mantida a limitação conhecida de que comandos diretos via `manage.py shell` não geram logs de auditoria de aplicação. Teste automatizado confirma que operações diretas de ORM em `User` não disparam auditorias implícitas espúrias.
- **Tentativas de verificação**: Esgotamento por terceiros permanece como decisão de desenho mitigada pelo throttle de IP e desbloqueio/reenvio exclusivo por administrador autenticado. O ciclo de vida completo (ataque por força bruta -> esgotamento -> bloqueio por IP throttle -> intervenção e reenvio por administrador -> validação bem-sucedida pelo técnico -> autenticação com sucesso) foi validado de ponta a ponta por teste automatizado.

## Etapa 3 — monitoramento

### Modelo e serviço

`monitoring.Reading` armazena dispositivo, UUID externo, instante medido, volume acumulado, consumo incremental e instante de recebimento.

O serviço `registrar_leitura()` é transacional e:

1. rejeita instante futuro ou volume negativo;
2. é idempotente por `device + external_id`;
3. bloqueia o dispositivo na transação;
4. bloqueia leituras fora de ordem cronológica e volume acumulado regressivo;
5. calcula consumo pela diferença de volume;
6. atualiza `Device.last_reading_at`;
7. dispara a avaliação de alertas após criação.

### API e simulador

| Endpoint | Método | Acesso |
| --- | --- | --- |
| `/api/leituras/` | POST | Dispositivo, por `X-Device-Key`. |
| `/api/dashboard/` | GET | Sessão autenticada e escopo. |
| `/api/imoveis/{id}/leituras/` | GET | Sessão com acesso ao imóvel. |
| `/api/imoveis/{id}/consumo/` | GET | Sessão com acesso ao imóvel. |

O comando `simulate_readings` cria leituras crescentes pelo mesmo serviço da API:

```powershell
.\venv\Scripts\python.exe manage.py simulate_readings HIDRO-001 --count 24 --start-volume 100.000 --increment 0.100 --interval-minutes 60
```

### Respostas e regras de ingestão

- `201 Created`: leitura nova persistida.
- `200 OK`: mesmo `external_id` recebido novamente para o mesmo dispositivo; não cria duplicata.
- `400 Bad Request`: payload inválido, data futura, leitura fora de ordem, volume negativo ou regressivo.
- `401 Unauthorized`: chave ausente ou inválida.

O cálculo de consumo parte de zero para a primeira leitura do dispositivo. Cada leitura posterior guarda a diferença já calculada, permitindo consultas e relatórios sem recalcular toda a série em cada requisição.

### Ajustes e resolução das pendências da etapa 3

- **Limitação de volume e janela de simulação**: o comando `simulate_readings` valida programaticamente e bloqueia parâmetros que excedam o horizonte temporal de 48 horas de leituras históricas (`interval_minutes * (count - 1) > 2880`), prevenindo sobrecarga de simulação e preservando a leveza do SQLite local. Testado com casos válidos e de rejeição por limite.
- **Carga de dados de demonstração (`seed_demo`)**: implementado comando idempotente `python manage.py seed_demo` em `hidroscan/management/commands/seed_demo.py`. Ele inicializa a base local com os 4 perfis de usuários (`admin@hidroscan.local`, `operador@hidroscan.local`, `tecnico@hidroscan.local` e `morador@hidroscan.local`), cria a Região Central com acessos vinculados, o imóvel de exemplo "Condomínio das Águas", o hidrômetro "HIDRO-001" com chave armazenada como hash e gera 12 leituras horárias via `registrar_leitura`.
- **Cobertura de Testes**: suíte de `monitoring` expandida para 7 testes (incluindo validações do comando `simulate_readings` e bloqueio de janela > 48h) e comando `seed_demo` validado em `hidroscan/tests.py`, totalizando 54 testes automatizados 100% aprovados em todo o projeto.

### Decisões consolidadas e pendências da etapa 3

- **Falhas de telemetria**: Cenários de perda de bateria ou sinal permanecem fora do escopo do model `Device` no MVP, uma vez que todos os dados de sensores são simulados e fictícios.

## Etapa 4 — operação

### Alertas

- Regras puras estão em `alerts/rules.py`.
- A regra atual detecta consumo incremental maior ou igual a `ALERT_CONSUMPTION_THRESHOLD`, padrão `10.000` m³.
- O engine cria ou atualiza um único alerta aberto por dispositivo e regra, aumentando `occurrences_count` sem duplicação.
- `POST /api/alertas/{id}/reconhecer/` registra usuário, data e auditoria.

### Ocorrências, ordens e solicitações

| Domínio | Regras/rotas |
| --- | --- |
| Ocorrências | `GET/POST /api/ocorrencias/`; histórico em `GET/POST /api/ocorrencias/{id}/atualizacoes/`; transições abertas → em andamento → resolvidas. |
| Ordens | `GET/POST /api/ordens-servico/`; status em `POST /api/ordens-servico/{id}/status/`; ordem é vinculada à ocorrência e pode ser atribuída somente a técnico. |
| Solicitações | `GET/POST /api/solicitacoes/`; status em `POST /api/solicitacoes/{id}/status/`; morador cria somente para imóvel próprio; conclusão exige resolução. |

Técnicos, operadores e administradores atuam somente no escopo regional. Técnicos visualizam apenas ordens atribuídas a eles dentro desse escopo.

### Detalhes dos estados operacionais

| Entidade | Estados implementados | Transições aceitas |
| --- | --- | --- |
| Alerta | `open`, `acknowledged`, `resolved` | Reconhecimento transforma aberto em reconhecido; alerta resolvido não pode ser reconhecido. |
| Ocorrência | `open`, `in_progress`, `resolved` | Aberta → em andamento/resolvida; em andamento → resolvida. |
| Ordem | `pending`, `in_progress`, `completed`, `canceled` | Pendente → em andamento/cancelada; em andamento → concluída/cancelada. |
| Solicitação | `open`, `under_review`, `completed`, `canceled` | Aberta → em análise/cancelada; em análise → concluída/cancelada. |

Toda transição validada cria auditoria. A atualização de ocorrência também registra uma linha em `OccurrenceUpdate`, preservando o histórico textual e o status aplicado.

### Ajustes e validações da etapa 4

- **Correção nas fixtures de testes de Alertas e Ocorrências**: corrigida a instanciação de `Property` nos testes de API (`alerts/tests.py` e `occurrences/tests.py`), fornecendo o vínculo obrigatório de `owner` (morador) em conformidade com a restrição `NOT NULL` de integridade do banco SQLite e a modelagem de domínio.
- **Cobertura de Testes**: suíte da Etapa 4 (`alerts`, `occurrences`, `workorders` e `resident_requests`) com 28 testes automatizados aprovados com `pytest`, e suíte global do projeto com 77 testes 100% aprovados.

### Decisões consolidadas e pendências da etapa 4

- **Escopo e responsabilidade do Frontend**: O desenvolvimento e as telas do frontend são de responsabilidade exclusiva de outro integrante da equipe. O backend manterá estritamente as regras de negócio, endpoints e validações sem realizar alterações no código de interface.
- **Regras de anomalia e alertas**: Mantida a regra existente de pico de consumo incremental como critério suficiente para o MVP local com dados simulados. A conversão de Alerta para Ocorrência permanece manual via endpoint explícito.
- **Anexos e dados operacionais extras**: Comentários com fotos, anexos pesados e agenda externa não farão parte do backend no MVP, simplificando o escopo operacional.

## Etapa 5 — válvulas e relatórios

### Controle de válvula

O app `control` introduz `ValveCommand`. O serviço executa uma única transação para criar o comando, mudar `Device.valve_state` e registrar `valve.commanded` na auditoria.

| Endpoint | Método | Acesso |
| --- | --- | --- |
| `/api/dispositivos/{id}/valvula/` | GET | Qualquer usuário autenticado no escopo. |
| `/api/dispositivos/{id}/valvula/` | POST | Técnico, operador ou administrador. |

O corpo do POST exige `action` (`open` ou `close`) e `reason`. O frontend deverá manter uma confirmação explícita antes desse POST.

### Relatórios

O endpoint implementado na etapa 5 permanece disponível para os consumidores da API. A exportação ficou fora do escopo das telas e da homologação do MVP.

```text
GET /api/relatorios/{tipo}/?formato=csv|pdf
```

Tipos suportados: `consumo`, `leituras`, `alertas` e `ocorrencias`. Filtros opcionais: `imovel`, `regiao`, `inicio`, `fim` e `status`.

- CSV é entregue em streaming.
- PDF é produzido com ReportLab e entregue como anexo.
- O escopo é aplicado antes de montar querysets e cada exportação registra `report.exported` na auditoria.

### Detalhes de controle de válvula

- `GET` retorna o estado conhecido persistido: `open`, `closed` ou `unknown`.
- `POST` bloqueia o dispositivo na transação, cria `ValveCommand`, muda o estado persistido e registra `valve.commanded`.
- A implementação representa o estado aceito pelo software. Ainda não existe protocolo de confirmação com hardware físico; portanto, “aplicado” significa que o comando foi gravado e o estado lógico foi atualizado, não que uma válvula remota confirmou a execução.

### Ajustes e validações da etapa 5

- **Tratamento de dispositivo inativo no comando de válvula**: no endpoint `POST /api/dispositivos/{id}/valvula/` e no serviço `command_valve`, foi adicionado bloqueio com exceção controlada `InactiveDeviceError` ao tentar enviar comando para dispositivos inativos (`active=False`), retornando resposta amigável `400 Bad Request` em vez de erro interno não tratado (`Device.DoesNotExist` / 500).
- **Registro no Django Admin com auditoria**: criado `control/admin.py` registrando o modelo `ValveCommand` no Django Admin (`ValveCommandAdmin`), com listagem, busca, filtros e auditoria explícita em transação atômica (`valve_command.created`, `valve_command.updated`, `valve_command.deleted`), mantendo a consistência arquitetural com os demais módulos do sistema.
- **Cobertura de Testes**: suíte do app `control` expandida de 2 para 10 testes automatizados, cobrindo todos os perfis autorizados (operador, técnico e administrador), isolamento por escopo regional (404), restrição para moradores (403), bloqueio para não autenticados (401/403), validação de payload (motivo obrigatório e ação válida), bloqueio de dispositivo inativo (400) e auditoria de ações no Django Admin. A suíte global do projeto alcançou 85 testes automatizados 100% aprovados com `pytest`.

### Decisões consolidadas e pendências da etapa 5

- **Controle de válvula com resposta lógica imediata**: Aprovada a Sugestão 1. Como a aplicação é um MVP local com sensores fictícios e sem atuadores IoT reais, o acionamento de válvula é considerado concluído com a atualização lógica imediata no banco de dados (`Device.valve_state`) e seu registro de auditoria (`valve.commanded`). Nenhuma alteração no frontend será realizada por este agente.
- **Descontinuação de relatórios PDF e CSV**: Decidido retirar a geração de PDF e CSV do escopo do MVP, mantendo a aplicação focada em visualização direta em tela e dados simulados leves.
- **Hardware físico e fila assíncrona**: Protocolos de reconciliação com atuadores físicos e mensageria/filas assíncronas permanecem oficialmente fora do escopo do MVP.

## Migrations e validações

Migrations iniciais foram criadas para `accounts`, `hidroscan`, `monitoring`, `alerts`, `occurrences`, `workorders`, `resident_requests` e `control`.

Elas não foram aplicadas ao `db.sqlite3` local. Os testes aplicaram migrations apenas em banco temporário. A criação real das tabelas exige autorização específica e:

```powershell
.\venv\Scripts\python.exe manage.py migrate
```

Validações executadas após as correções posteriores à etapa 5:

- 25 testes de API e serviço aprovados;
- `manage.py check` sem problemas;
- validação OpenAPI sem erros ou avisos;
- `makemigrations --check --dry-run` sem mudanças pendentes;
- diff sem erro de whitespace.

O aviso do WhiteNoise sobre ausência de `staticfiles/` não bloqueia testes. Esse diretório será gerado por `collectstatic` na entrega/produção.

## Etapa 6 — integração React ↔ Django

### Objetivo

Eliminar autenticação e dados simulados do frontend, mantendo os componentes visuais que já existem. O React passará a consumir a API autenticada e mostrará carregamento, vazio e erros de forma explícita.

### Escopo técnico

1. Configurar proxy `/api` em `frontend/vite.config.ts` para Django em desenvolvimento.
2. Criar cliente HTTP com `fetch`, JSON, `credentials: 'include'`, CSRF e normalização de erros.
3. Integrar `AuthContext.tsx` a CSRF, login, logout e `me`.
4. Substituir dados em `frontend/src/data/` progressivamente por consultas reais.
5. Atualizar cabeçalho/menu com usuário e perfil reais.
6. Adicionar estados de carregamento, vazio, erro e polling de dashboard.
7. Validar build TypeScript/Vite e fluxos ponta a ponta.

### Cliente HTTP e CSRF

Arquivos previstos, respeitando a estrutura atual:

```text
frontend/src/api/client.ts
frontend/src/api/auth.ts
frontend/src/api/monitoring.ts
frontend/src/api/operations.ts
frontend/src/api/types.ts
```

O cliente comum deverá:

- chamar `GET /api/auth/csrf/` antes do primeiro login ou método de escrita;
- enviar cookie com `credentials: 'include'`;
- extrair `csrftoken` e enviar `X-CSRFToken` em POST, PUT, PATCH e DELETE;
- converter `detail` da API em erro apresentado pela interface;
- tratar `401` como sessão ausente e `403` como falta de permissão;
- nunca colocar senha, sessão, CSRF persistente ou chave de dispositivo no `localStorage`.

O proxy Vite evita CORS no MVP: o navegador usa caminhos relativos `/api/*`, enquanto o Vite encaminha para Django local.

### Autenticação real

`AuthContext.tsx` será modificado para remover `demoUsers` e:

1. consultar `/api/auth/me/` ao iniciar;
2. manter `isLoading` até a checagem de sessão terminar;
3. chamar `/api/auth/login/` após obter CSRF;
4. chamar `/api/auth/logout/` e limpar estado local;
5. fornecer dados reais para `Header` e `NavigationMenu`.

O comportamento evita um flash da tela de login durante restauração de sessão válida.

### Ordem de integração de telas

| Bloco | Arquivos/telas | API principal |
| --- | --- | --- |
| Sessão e shell | `AuthContext`, `App`, `Header`, `MainLayout`, menu | `/api/auth/csrf/`, login, logout, me. |
| Monitoramento | `MonitoringPage`, visão geral, consumo e histórico | dashboard, leituras e consumo por imóvel. |
| Operação técnica | alertas, ordens, equipamentos e histórico técnico | alertas, ordens, dispositivos, válvula, ocorrências. |
| Morador | solicitações e conta | solicitações e me. |

`ResidentNoticesPage` continuará demonstrativa até que exista model/endpoint de comunicados; a etapa 6 não criará funcionalidade inexistente no backend.

### Monitoramento e polling

O dashboard chamará `/api/dashboard/` e as consultas associadas somente enquanto a tela estiver montada e a sessão existir. A primeira configuração proposta é intervalo de 30 segundos; o valor será centralizado e poderá ser ajustado sem alterar cada página.

### Mapeamento de ações de interface

| Ação visual | Requisição |
| --- | --- |
| Reconhecer alerta | `POST /api/alertas/{id}/reconhecer/` |
| Alterar ordem | `POST /api/ordens-servico/{id}/status/` |
| Criar solicitação | `POST /api/solicitacoes/` |
| Atualizar solicitação | `POST /api/solicitacoes/{id}/status/` |
| Comandar válvula | `POST /api/dispositivos/{id}/valvula/` com confirmação prévia |

### Estados obrigatórios de UX

Cada tela integrada deve ter carregamento inicial, lista vazia, erro recuperável e dados reais. Uma falha não poderá ser encoberta por mocks. Recurso fora do escopo (`404`) será exibido como indisponível, sem tentar inferir se existe em outra região.

### Pré-requisitos para visualização local

Para uma demonstração prática após a etapa 6, será necessário aplicar as migrations e criar dados persistentes. Essas operações ainda exigem autorização específica porque alteram o `db.sqlite3` local.

#### Preparação inicial, executada uma única vez

```powershell
# No diretório raiz do projeto: C:\Users\USUARIO\Documents\GlauberProgramacao\Hidroscan

# 1. Cria/atualiza as tabelas SQLite pelas migrations versionadas.
.\venv\Scripts\python.exe manage.py migrate

# 2. Cria o primeiro administrador. O comando solicitará e-mail e senha.
.\venv\Scripts\python.exe manage.py createsuperuser

# 3. Instala dependências do frontend se node_modules ainda não existir.
Set-Location frontend
npm install
Set-Location ..
```

O superusuário criado pelo manager customizado recebe o perfil `administrador`. Ele permite autenticar na aplicação; porém, sem região, imóvel e dispositivo, o dashboard mostrará estado vazio/zero, o que é esperado.

#### Execução para visualizar backend e frontend

Abra **dois terminais** no diretório raiz do projeto.

**Terminal 1 — Django/API**

```powershell
.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Resultados esperados:

- API em `http://127.0.0.1:8000/api/`;
- documentação autenticada em `http://127.0.0.1:8000/api/docs/`;
- admin Django em `http://127.0.0.1:8000/admin/`, quando seus models estiverem registrados;
- terminal exibindo requisições e erros do backend.

**Terminal 2 — Vite/React**

```powershell
Set-Location frontend
npm run dev
```

O Vite deverá exibir uma URL semelhante a:

```text
Local: http://localhost:5173/
```

Abra **`http://localhost:5173/` no navegador**. A interface React será carregada nessa URL. Após a integração da etapa 6, o login usará a API do Terminal 1 por meio do proxy `/api`; assim, os gráficos, listas e dashboard virão do Django, e não dos arquivos de dados simulados.

#### Dados para enxergar conteúdo real

Para visualizar mais do que a tela de login ou estados vazios, serão necessários dados mínimos: região, morador, imóvel, dispositivo, acesso regional e leituras. No estado atual, o projeto não possui `seed_demo` aprovado e os models de domínio ainda não foram registrados no Django Admin. Portanto, há uma pendência operacional: definir e autorizar uma das alternativas abaixo antes da demonstração completa.

1. criar um comando idempotente `seed_demo`, com dados e credenciais de demonstração aprovados;
2. registrar models no Django Admin e cadastrar dados manualmente;
3. criar os dados por chamadas autenticadas da API/documentação.

Depois de existir um dispositivo ativo, o comando abaixo pode preencher histórico de consumo:

```powershell
.\venv\Scripts\python.exe manage.py simulate_readings HIDRO-001 --count 24 --start-volume 100.000 --increment 0.100 --interval-minutes 60
```

`HIDRO-001` deve ser substituído pelo número de série real. Sem dados iniciais, o comando falhará corretamente informando que o dispositivo não foi encontrado.

### Sequência visual prevista na etapa 6

1. Abrir `http://localhost:5173/` no navegador.
2. O `AuthContext` chama `/api/auth/me/`; sem sessão, a tela de login é exibida sem erro técnico.
3. Ao enviar e-mail/senha, o cliente busca CSRF, envia login e recebe cookie de sessão do Django.
4. Após autenticar, cabeçalho e menu passam a refletir o perfil retornado (`morador`, `operador`, `tecnico` ou `administrador`).
5. A tela inicial chama o dashboard e demais endpoints do perfil. Enquanto a API responde, a interface exibe carregamento; sem registros, exibe estado vazio; com falha, exibe mensagem recuperável.
6. Para acompanhar o backend, manter o Terminal 1 aberto: cada requisição do frontend aparecerá nos logs do `runserver`.
7. Para conferir contrato e respostas manualmente, autenticar-se no frontend e abrir `/api/docs/` na mesma origem do Django, ou usar as ferramentas do navegador para inspecionar Network/Fetch.

### Critérios de aceite da etapa 6

1. Login, restauração de sessão e logout funcionam contra Django.
2. Header e menu refletem o perfil retornado pela API.
3. Dashboard, consumo, leituras, alertas, ordens e solicitações exibem dados reais.
4. Ações operacionais tratam erros e atualizam a tela a partir da resposta do servidor.
5. A visualização de dados funciona nas telas integradas, com exportação CSV/PDF fora do escopo do MVP.
6. `npm run build` passa.
7. Nenhuma tela integrada usa dados simulados como fallback silencioso.

### Decisões consolidadas e pendências da etapa 6

- **Seleção automática do primeiro imóvel**: Aprovada a Sugestão 2. O backend fornece a lista de imóveis por usuário/escopo em `GET /api/imoveis/`; a interface do cliente assume automaticamente o primeiro imóvel da listagem como o ativo para exibição de consumo e gráficos.
- **Integração completa do Frontend**: Concluída a integração de todas as telas (`MonitoringPage`, `ResidentOverviewPage`, `ResidentConsumptionPage`, `ResidentHistoryPage`, `ResidentRequestsPage`, `ResidentAccountPage`, `TechnicianAlertsPage`, `TechnicianOrdersPage`, `TechnicianEquipmentPage`, `TechnicianHistoryPage` e `TechnicianProfilePage`) com a API Django, com eliminação de dados simulados em memória, cliente HTTP com credenciais de sessão e CSRF, e estados de carregamento, vazio e erro.
- **Telas não cobertas no backend**: Páginas como Comunicados (`ResidentNoticesPage`) permanecem com dados estáticos de demonstração, sem criação de endpoints não planejados no backend.
- **Chave de dispositivo**: Confirmado que a chave permanece confidencial e não é exposta pela API web.
- **Validação de Build**: `npm run build` (`tsc -b && vite build`) validado com código 0 e geração de artefatos em `frontend/dist/`.


### Registro de execução — 28/11/2026

- O React passou a aceitar os quatro perfis retornados pelo Django. Operador e administrador abrem a tela de Monitoramento existente. A saída só retorna à tela de login após a confirmação do Django, e falhas de CSRF ou de sessão exibem feedback.
- A visão geral do morador e o monitoramento atualizam os dados a cada 30 segundos. A tela Meu consumo usa o total calculado pelo backend para o primeiro imóvel e identifica a média calculada pelas leituras exibidas. Uma consulta de leitura com falha no Monitoramento exibe erro com opção de repetir.
- No ambiente local, Python 3.14.7, Django 6.1.2 e Node.js 24.21.0, o build foi aprovado com aviso de tamanho do bundle. O lint terminou com código zero e 10 avisos. Os 79 testes selecionados de contas, cadastros, monitoramento, alertas, ordens, solicitações e válvulas passaram em banco de teste. Uma verificação adicional no SQLite em memória confirmou para os quatro perfis o bloqueio de login sem CSRF (`403`), o login e a restauração de sessão (`200`), as consultas de leituras e consumo (`200`) e o logout (`204`).
- O aceite visual e ponta a ponta da etapa permanece pendente. O navegador integrado não alcançou as portas locais `5173` e `8000`, e a ferramenta de controle do Chrome encerrou a tentativa por não conseguir identificar a URL da janela. O `db.sqlite3` do workspace foi preservado.
- A retirada de CSV/PDF está registrada nas decisões consolidadas das etapas 5 e 8. Os critérios anteriores de exportação foram preservados no histórico como texto original, sem execução nesta etapa.

### Aceite local da Etapa 6 — 28/11/2026

- A restauração de sessão passou a oferecer nova tentativa em caso de indisponibilidade da API. Alertas, ordens, histórico técnico, equipamentos e solicitações têm navegação entre páginas com os filtros existentes. A equipe pode atualizar as solicitações no escopo autorizado.
- A tela de equipamentos solicita um motivo e confirmação antes do POST. O cartão exibe o estado lógico retornado pelo Django.
- No Chrome headless, com Vite na porta 5173, Django na 8000 e SQLite temporário, passaram o login e o logout nos quatro perfis, a recuperação após indisponibilidade da API, o bloqueio sem CSRF, a restauração da sessão, consultas de monitoramento e consumo, paginação, criação e conclusão de solicitação com resolução, e comando de válvula. A suíte Django teve 90 testes aprovados. O build passou com aviso de tamanho do bundle.

## Etapa 7 — entrega local e preparação de produção

### Objetivo

Transformar a aplicação integrada da etapa 6 em uma entrega executável de forma reproduzível: Django deve servir o build do React, rotas da SPA precisam funcionar ao recarregar a página e a configuração de produção precisa evitar defaults inseguros.

Esta etapa não substitui uma infraestrutura de hospedagem. Ela deixa o repositório pronto para ser publicado em um ambiente definido posteriormente.

### 7.1 — Build e publicação do frontend

Arquivos previstos:

```text
frontend/vite.config.ts
setup/settings/base.py
setup/settings/prod.py
setup/urls.py
templates/…
```

Implementações planejadas:

1. Executar `npm run build` e gerar `frontend/dist/`.
2. Configurar a localização do build no Django.
3. Usar WhiteNoise para servir assets estáticos versionados.
4. Criar fallback de SPA que devolve `index.html` apenas para rotas do React que não começam com `/api/`, `/admin/` ou `/static/`.
5. Preservar rotas da API antes do fallback para impedir que um endpoint inexistente retorne HTML da SPA.
6. Executar `collectstatic` no ambiente de produção e confirmar que os assets possuem hash e são carregados pelo `index.html`.

#### Teste prático previsto da entrega

Após a implementação, a validação local deverá ocorrer em três fases:

```powershell
# 1. Gera frontend/dist
Set-Location frontend
npm run build
Set-Location ..

# 2. Reúne arquivos estáticos do Django/WhiteNoise
.\venv\Scripts\python.exe manage.py collectstatic --noinput

# 3. Executa Django, que deverá servir frontend/dist e a API
.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

No navegador, acessar `http://127.0.0.1:8000/`. Diferentemente da etapa 6, não será necessário iniciar o Vite para testar o build final. Também serão testadas manualmente uma rota interna da SPA, como uma tela de dashboard, e uma rota de API inválida, para confirmar que o fallback entrega `index.html` apenas para a interface React e não mascara erros da API.

### 7.2 — Configuração por ambiente

O `.env.example` continuará sendo somente um modelo versionado. O `.env` real fica fora do Git.

Variáveis que devem ser revisadas para produção:

| Variável | Desenvolvimento | Produção |
| --- | --- | --- |
| `SECRET_KEY` | Chave local exclusiva. | Chave forte, secreta e fornecida pela plataforma. |
| `DEBUG` | `True` enquanto desenvolve. | `False`. |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1`. | Domínios/IPs reais da aplicação. |
| `EMAIL_BACKEND` | Backend de console. | Backend SMTP ou serviço de e-mail aprovado. |
| `DEFAULT_FROM_EMAIL` | Endereço local. | Remetente válido do domínio. |
| `TIME_ZONE` | `UTC`. | Mantido em `UTC` no backend. |
| `ALERT_CONSUMPTION_THRESHOLD` | `10.000`, salvo ajuste. | Valor validado pelo negócio. |

Também serão definidos, em `prod.py`, parâmetros de segurança proporcionais ao ambiente HTTPS, como cookies seguros de sessão/CSRF, `SECURE_SSL_REDIRECT` quando houver proxy TLS confiável e headers de segurança. Esses valores dependem da infraestrutura e não devem ser habilitados cegamente em desenvolvimento local.

### 7.3 — Banco SQLite e continuidade operacional

SQLite continua adequado ao MVP se houver baixa concorrência de escrita. A entrega deverá incluir:

1. diretório persistente com permissão de leitura e escrita para o processo Django;
2. política de backup do arquivo `db.sqlite3` com retenção e teste de restauração;
3. execução de `manage.py migrate` antes da primeira inicialização da versão;
4. proibição de compartilhar o mesmo arquivo SQLite entre múltiplas instâncias independentes do aplicativo;
5. indicador de reavaliação para banco servidor quando múltiplas gravações concorrentes se tornarem frequentes.

Não será adicionado um banco diferente nesta etapa sem decisão arquitetural e migração planejada.

### 7.4 — Decisões de ambiente e execução local (MVP)

- **Modo de execução local**: Aprovada a Sugestão 1 de desenvolvimento ágil: execução simultânea do backend Django (`python manage.py runserver` na porta 8000) e do frontend Vite (`npm run dev` na porta 5173), com o Vite configurado para repassar chamadas `/api/` para a porta 8000.
- **Carga de dados de demonstração**: Aprovada a Sugestão 1 com a criação do comando `python manage.py seed_demo`, populando a base SQLite local de forma rápida e reproduzível com usuários dos 4 perfis, regiões, imóveis, dispositivos e leituras fictícias.
- **Simplificação de infraestrutura**: Como a aplicação rodará estritamente de forma local, requisitos de hospedagem em nuvem, domínios externos, certificados SSL e provedores SMTP de terceiros foram dispensados. O envio de e-mails em desenvolvimento permanece no console (`console.EmailBackend`).

### 7.5 — Dados mínimos demonstráveis

A base local de demonstração será inicializada via comando `seed_demo`, contendo:

- migrations aplicadas;
- administrador inicial (`admin@hidroscan.local`);
- operador, técnico e morador pré-cadastrados;
- região, imóvel e dispositivos vinculados;
- leituras simuladas com consumo regular e cenário demonstrativo de alerta.

### 7.6 — Critérios de aceite da etapa 7

1. `npm run build` conclui sem erros.
2. `collectstatic --noinput` conclui sem arquivos ausentes.
3. Django serve a SPA construída e seus assets.
4. Recarregar uma rota interna do React não produz `404`.
5. `/api/*`, `/api/docs/` e `/admin/` permanecem atendidos pelo Django, sem fallback HTML incorreto.
6. Com `DEBUG=False`, `check --deploy` não apresenta falhas críticas não tratadas.
7. Uma cópia de backup SQLite pode ser restaurada em ambiente local de validação.

### Ajustes e validações da etapa 7

- **Serviço da SPA e fallback por regex**: Implementada a rota `re_path(r'^(?!api/|admin/|static/).*$', index, name='spa_fallback')` em `setup/urls.py` e a view `index` em `hidroscan/views.py`. O Django entrega o `index.html` gerado pelo build do Vite para qualquer rota da SPA, permitindo recarregamento de página sem erro 404, enquanto endpoints de API inexistentes continuam retornando 404 JSON do DRF sem mascarar falhas com HTML.
- **Integração com WhiteNoise e staticfiles**: Configurado `STATICFILES_DIRS = [BASE_DIR / "frontend" / "dist"]` e `WHITENOISE_ROOT = BASE_DIR / "frontend" / "dist"` em `setup/settings/base.py`. O comando `collectstatic --noinput` reuniu com sucesso 162 arquivos estáticos versionados com hash e pós-processados pelo WhiteNoise.
- **Parâmetros de segurança para produção**: `setup/settings/prod.py` atualizado com parâmetros de proteção proporcional para ambientes HTTPS (`SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `SECURE_SSL_REDIRECT`, `SECURE_HSTS_SECONDS`, `SECURE_CONTENT_TYPE_NOSNIFF`, `SECURE_REFERRER_POLICY`), mantendo `DEBUG=False` e permitindo configuração por variáveis de ambiente.
- **Cobertura de Testes**: Criada a classe `SpaFallbackTests` em `hidroscan/tests.py`, validando a entrega do HTML na raiz (`/`), em rotas internas (`/monitoramento/`) e a preservação do 404 em rotas de API não existentes (`/api/rota-inexistente/`). A suíte global do projeto alcançou 88 testes automatizados 100% aprovados com `pytest`.

### Aceite local da Etapa 7 — 28/11/2026

- As telas têm URLs próprias no React Router. No modo unificado, a recarga manteve a tela solicitada nos perfis morador e administrador. O teste também confirmou as rotas reservadas do Django, o `404` em JSON sob `/api/` e o redirecionamento de URLs registradas sem barra final.
- Em um diretório de validação, `collectstatic --noinput` copiou 162 arquivos e gerou 468 saídas pós-processadas. O navegador carregou JS e CSS versionados com HTTP 200 pelo WhiteNoise.
- Uma base nova de demonstração gerou um alerta com o pico da última leitura. A cópia de backup do SQLite passou em `integrity_check` e `foreign_key_check`, preservou 27 migrations e serviu os fluxos dos quatro perfis a partir do arquivo restaurado.
- O modelo `.env.example` e o procedimento de backup e restauração estão disponíveis no repositório. `check --deploy` executou com `DEBUG=False` e registrou apenas `security.W005` e `security.W021`, relacionados a HSTS para subdomínios e à lista de preload. A definição dessas opções depende do domínio de uma futura implantação HTTPS.

## Etapa 8 — homologação e encerramento técnico


### Objetivo

Executar a validação final de negócio e registrar qualquer item deliberadamente adiado. Esta etapa não cria escopo funcional novo; ela mede a entrega contra os fluxos já implementados.

### Matriz de homologação

| Fluxo | Evidência esperada |
| --- | --- |
| Sessão | Login, restauração após recarregar, logout e proteção CSRF. |
| Técnico | Cadastro, verificação de e-mail, bloqueio antes de verificar e liberação após código válido. |
| Escopo | Morador não visualiza imóvel alheio; equipe vê apenas regiões autorizadas; administrador vê todos. |
| Leitura | Dispositivo autorizado recebe `201`; repetição recebe `200`; leituras inválidas recebem `400`; chave inválida recebe `401`. |
| Alertas | Pico cria alerta; novas detecções atualizam o mesmo alerta aberto; reconhecimento registra auditoria. |
| Ocorrências/ordens | Transições válidas funcionam; transições inválidas retornam erro; técnico só manipula ordem atribuída e visível. |
| Solicitações | Morador cria para imóvel próprio; equipe altera status; conclusão exige resolução. |
| Válvula | Leitura do estado respeita escopo; comando exige perfil operacional, motivo e auditoria. |
| Frontend | Telas integradas não voltam para mocks quando API falha; carregamento, vazio e erro são visíveis. |

### Qualidade e documentação de encerramento

Itens a executar:

1. Rodar toda a suíte Django, checagem de migrations e validação OpenAPI.
2. Rodar lint e build do frontend.
3. Registrar versões de Python, Node, Django e dependências utilizadas.
4. Revisar `.gitignore` para confirmar exclusão de `.env`, `db.sqlite3`, `staticfiles/`, ambientes virtuais e artefatos de build não desejados.
5. Atualizar este documento com o resultado das etapas 6 a 8 e com desvios aprovados.
6. Preparar lista de limitações conhecidas para apresentação: SQLite, polling em vez de WebSocket, ausência de comunicados persistidos e ausência de integração com hardware físico.

### Limitações conhecidas e decisões do escopo do MVP

- O estado de válvula é puramente lógico, atualizado imediatamente no banco e auditado; não há confirmação de hardware físico.
- Relatórios em PDF e CSV foram descontinuados do escopo do MVP, priorizando a visualização dos dados simulados em tela.
- Não haverá recuperação de senha no MVP (sem código conflitante no backend); trocas emergenciais podem ser realizadas no Django Admin. O reenvio de código de técnico para administradores já está implementado e validado.
- A única regra de anomalia atual é pico de consumo instantâneo; demais cenários de sensores são fictícios e simulados.
- Comunicados do morador não possuem domínio persistido na API.
- Carga de dados demonstrativos estruturada via comando `seed_demo`.
- Modo de operação local definido em dois servidores com proxy no Vite (`npm run dev` na 5173 e Django na 8000), ou entrega unificada com Django servindo o build da SPA com WhiteNoise na porta 8000.
- Desenvolvimento do frontend integrado diretamente à API Django com cliente HTTP seguro, sessão por cookies, proteção CSRF e eliminação dos dados simulados em todas as telas principais.
- Versões validadas no encerramento técnico: Python 3.14.7, Node.js 24.21.0, Django 6.1.2 e DRF 3.18.3.
- Suíte automatizada do sistema: 88 testes 100% aprovados (`pytest`), schema OpenAPI validado sem avisos (`drf-spectacular`), build frontend aprovado (`tsc -b && vite build`) e arquivos estáticos coletados (`collectstatic --noinput`).
- `.gitignore` revisado com garantia de exclusão de `db.sqlite3`, `.env`, `staticfiles/`, `node_modules/`, `frontend/node_modules/` e `frontend/dist/`.


### Evidências de homologação a registrar

Para cada item da matriz, a homologação deverá registrar data, ambiente, perfil utilizado, resultado, evidência (captura de tela ou resposta relevante) e pendência encontrada. Um erro crítico não deve ser compensado apenas por teste unitário verde: o fluxo deve funcionar com sessão, banco e frontend reais.

### Homologação local — 28/11/2026

Ambiente Windows, Chrome headless e Django local na porta 8000 servindo a SPA construída. Os fluxos usaram sessões reais do Django e uma cópia restaurada do SQLite de homologação. A integração via Vite foi verificada no aceite da Etapa 6.

| Fluxo | Perfil | Evidência observada | Resultado |
| --- | --- | --- | --- |
| Sessão | Morador, operador, técnico e administrador | Login `200`, sessão após recarga `200`, logout `204` e login sem CSRF `403`. O React ofereceu nova tentativa após falha ao consultar a sessão. | Aprovado |
| Técnico | Administrador e técnico recém-criado | Cadastro `201`, login antes de verificar `400`, confirmação do código recebido no console local `200` e login posterior `200`. | Aprovado |
| Escopo | Morador, operador e administrador | Morador e operador receberam apenas o imóvel permitido e `404` ao consultar o imóvel de outra região. Administrador recebeu ambos os imóveis. | Aprovado |
| Leitura | Dispositivo simulado | Ingestão `201`, repetição `200`, volume inválido `400` e chave inválida `401`. | Aprovado |
| Alertas | Dispositivo simulado, técnico e administrador | O pico da carga de demonstração gerou um alerta. Outro pico elevou o contador para 2 no mesmo alerta. Reconhecimento `200` e registro `alert.acknowledged` na API de auditoria. | Aprovado |
| Ocorrências e ordens | Operador e técnico | Atualização válida de ocorrência `201` e transição inválida `400`. Ordem atribuída avançou com `200`, transição inválida retornou `400` e ordem fora da atribuição retornou `404`. | Aprovado |
| Solicitações | Morador e operador | Criação no imóvel próprio `201` e fora do escopo `404`. O operador atualizou a solicitação com `200`, recebeu `400` ao concluir sem resolução e confirmou o parecer exibido na tela. | Aprovado |
| Válvula | Morador, operador, técnico e administrador | Consulta no escopo `200`, fora do escopo `404`, comando de morador `403` e sem motivo `400`. Com confirmação explícita, o técnico recebeu `201`, o cartão exibiu o estado aplicado e a auditoria registrou `valve.commanded`. | Aprovado |
| Frontend | Morador, operador, técnico e administrador | Páginas carregaram dados reais, navegaram nas listas e mantiveram a rota após recarga. Com o dashboard interrompido, a interface exibiu carregamento, erro e nova tentativa. Técnico sem ordens recebeu o estado vazio. | Aprovado |

- A suíte `pytest` passou com 92 testes. `manage.py check`, `makemigrations --check --dry-run` e `spectacular --validate --fail-on-warn` passaram. A consulta somente leitura confirmou 27 migrations aplicadas e zero pendentes. O arquivo `db.sqlite3` do workspace manteve o mesmo hash.
- `npm run lint` passou com 10 avisos existentes e zero erros. `npm run build` passou com aviso de tamanho do bundle. O pytest registrou avisos de depreciação de `EMAIL_BACKEND` e de uma referência de tipagem usada pelo drf-spectacular.
- Versões conferidas no ambiente instalado: Python 3.14.7, Django 6.1.2, Django REST Framework 3.18.3, drf-spectacular 0.29.0, WhiteNoise 6.11.0, pytest 9.0.2, pytest-django 4.11.1, Node.js 24.21.0, React 19.3.1, React Router 7.18.5, TypeScript 7.0.2, Vite 8.3.5, Recharts 3.10.1 e Oxlint 1.90.0.
- O Git confirmou a exclusão do `.env`, do SQLite local e dos diretórios `venv/`, `frontend/node_modules/`, `frontend/dist/` e `staticfiles/`. O modelo `.env.example` está disponível para versionamento.
- Etapas 6, 7 e 8 aceitas para o MVP local. As limitações do MVP mantidas para apresentação são SQLite com uma única instância, polling, comunicados demonstrativos e válvulas com estado lógico. Uma implantação HTTPS continua dependente da configuração do domínio e das decisões de HSTS registradas na Etapa 7.

### Critério de encerramento do projeto

O projeto poderá ser considerado finalizado quando as etapas 6, 7 e 8 estiverem aceitas, não houver migrations pendentes, a suíte de testes e o build do frontend estiverem verdes, o fluxo demonstrável estiver documentado e os itens adiados estiverem registrados como decisões conscientes.

## Registro de auditoria — 28/11/2026

A auditoria do checkout em `staging` encontrou três conflitos abertos no código e divergências entre a documentação e a implementação. O Git tinha 25 alterações locais preexistentes, sem entradas em conflito, operações de integração em aberto ou marcadores de merge.

### Conflitos encontrados na auditoria

| Prioridade | Conflito e impacto | Evidência |
| --- | --- | --- |
| Alta | **Estado da válvula após o comando (Etapa 6).** O POST retorna `201` com `command` e `state`. O React lê `valve_state`, deixando o cartão sem o estado mesmo após o comando ter sido aplicado. | [Resposta Django](../control/views.py#L35) e [atualização do cartão](../frontend/src/pages/TechnicianEquipmentPage.tsx#L67). |
| Alta | **Auditoria de exclusão de usuário (Etapa 2).** A API registra `user.deleted` antes da exclusão. Em teste em memória, excluir um proprietário de imóvel retornou `500`, preservou a conta e gravou um evento de exclusão. | [Exclusão na API](../accounts/views.py#L131) e [vínculo protegido](../hidroscan/models.py#L23). |
| Média | **Paginação das listas (Etapa 6).** Listas de alertas, ordens, solicitações e dispositivos usam apenas `results` da primeira página. Com a configuração atual, os registros a partir do 26º ficam indisponíveis nessas telas. | [Cliente de operações](../frontend/src/api/operations.ts#L14) e [tamanho da página](../setup/settings/base.py#L113). |

### Pendências registradas na auditoria

- **Alta — Válvula e auditoria.** Alinhar o tipo e o consumo da resposta de válvula ao contrato Django em GET e POST. Tratar exclusões impedidas por vínculos e gravar a auditoria de exclusão somente quando a operação for efetivada.
- **Média — Integração React.** Oferecer navegação pelas páginas das listas. Disponibilizar na interface operacional a [atualização de status de solicitações](../frontend/src/api/operations.ts#L89) prevista na Etapa 6. Exibir um erro recuperável quando a [restauração de sessão](../frontend/src/contexts/AuthContext.tsx#L41) falhar por indisponibilidade da API.
- **Média — Entrega da SPA.** Vincular a [tela ativa](../frontend/src/layouts/MainLayout.tsx#L34) à URL para que o recarregamento preserve a tela solicitada. Uma rota inexistente sob `/api/` retornou `404` em HTML, enquanto a Etapa 7 descreve JSON. Ajustar o [tratamento de rotas](../setup/urls.py#L6) e verificar também os prefixos sem barra final.
- **Média — Demonstração e homologação.** Incluir um pico no [`seed_demo`](../hidroscan/management/commands/seed_demo.py#L108) para gerar um alerta com o limiar padrão. Concluir o aceite no navegador, testar a restauração de uma cópia do SQLite e repetir `collectstatic` no ambiente de entrega.
- **Baixa — Ambiente e escopo.** Versionar o `.env.example` indicado pelo [README](../README.md#L71). Atualizar o [guia de acesso](guia-execucao-e-acesso.md#L150) conforme as [origens CSRF já confiáveis](../setup/settings/dev.py#L6). Alinhar os critérios de exportação das Etapas 6 e 8 à decisão do MVP e definir se a [rota CSV/PDF ainda publicada](../setup/urls.py#L18) deve continuar disponível.

### Verificações da auditoria

- 88 testes aprovados em SQLite em memória. Login, restauração de sessão, consultas de leituras e consumo e logout passaram para os quatro perfis no cliente HTTP do Django.
- `check`, validação OpenAPI e checagem de migrations passaram. A consulta em modo somente leitura encontrou 27 de 27 migrations aplicadas no SQLite local. `check --deploy` apontou dois avisos de HSTS.
- TypeScript e build Vite em memória passaram. A SPA e seus assets existentes responderam pelo Django. O lint registrou 10 avisos e zero erros.
- Nenhuma pendência foi classificada como crítica no escopo verificado.

### Correções dos conflitos auditados

- A tela de equipamentos usa o campo `state` retornado pelo comando de válvula e atualiza o cartão com o estado lógico aplicado. Os tipos do cliente descrevem as respostas de leitura e comando.
- A API retorna `409` para exclusão de usuário com vínculos protegidos. Exclusão e auditoria usam a mesma transação. Uma conta removida por outra requisição retorna `404` sem duplicar o evento `user.deleted`.
- As listas de alertas, ordens, solicitações e dispositivos carregam todas as páginas indicadas pela API, preservando os filtros. A visão geral do morador consulta a primeira página para exibir o resumo das solicitações.
- Os critérios das etapas 6 e 8 refletem a retirada da exportação do MVP. A rota de relatórios continua disponível para consumidores da API. O guia descreve as origens que o Django já confia para o login via Vite.
- Validação em SQLite em memória com 90 testes aprovados na suíte completa de `pytest` e dois testes adicionais de CSRF para as origens do Vite. `check`, validação OpenAPI, TypeScript e build Vite em memória passaram. O lint registrou 10 avisos e zero erros. O cliente React recuperou 53 registros em cada uma das quatro listas e tratou as respostas de válvula em testes com HTTP simulado.

## Limpeza do repositório e rotação de credenciais — 29/11/2026

- Removidos o URLconf sem referências em `hidroscan/urls.py`, módulos de simulação e exportação sem consumidores no frontend e os arquivos remanescentes do scaffold. A SPA continua servida pelo URLconf principal.
- O `seed_demo` usa credenciais locais distintas definidas no ambiente ao criar contas e dispositivos. É executado com as configurações de desenvolvimento e preserva credenciais existentes. O backend de e-mail do console continua disponível em desenvolvimento. Produção recusa backends que escrevem mensagens no console ou no sistema de arquivos.
- Quatro senhas demonstrativas e uma chave de dispositivo expostas anteriormente foram substituídas no SQLite local com autorização. Os novos valores estão no `.env` ignorado pelo Git. O histórico de commits ainda contém os valores antigos.
- A suíte completa aprovou 94 testes em SQLite em memória. Na cópia em memória do banco local, a API aceitou as novas credenciais nos quatro fluxos de sessão com CSRF e na ingestão, e recusou as anteriores. As verificações do Django, a validação OpenAPI, a checagem de migrações e a coleta de estáticos passaram. O build e o lint passaram com avisos existentes.

## Sequência recomendada de execução

```text
Etapa 6 — integrar React à API e validar no navegador
    ↓
Etapa 7 — construir SPA, servir pelo Django e preparar operação local/produção
    ↓
Etapa 8 — homologar fluxos completos, documentar limitações e encerrar
```

Cada etapa que modificar código, dependências, migrations, variáveis de ambiente ou dados persistentes requer autorização explícita antes de ser iniciada.
