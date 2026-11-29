# Relatório técnico do Hidroscan

O MVP local reúne uma interface React e uma API Django REST Framework, com dados persistidos em SQLite. O [guia de execução](guia-execucao-e-acesso.md) descreve o ambiente e os perfis. O [histórico de implementação](implementation-history.md) registra as entregas e a homologação.

## Funcionalidades

| Módulo | Comportamento |
| --- | --- |
| Contas e permissões | Login por e-mail, sessão Django e verificação de técnicos. O acesso a imóveis segue o vínculo de propriedade, as regiões atribuídas ou o acesso global, conforme o perfil. |
| Monitoramento | Ingestão por `POST /api/leituras/` com `X-Device-Key`, consultas de leituras e consumo por imóvel e dashboard. O reenvio do mesmo identificador externo para o mesmo dispositivo preserva a leitura original. |
| Alertas | Detecção de pico por consumo incremental, contagem de recorrências em alerta aberto e ações de reconhecimento e resolução. |
| Operação | Ocorrências com histórico, ordens de serviço atribuídas a técnicos e solicitações abertas por moradores e tratadas pelos perfis operacionais. |
| Válvulas | Consulta do estado lógico e comando com motivo para perfis operacionais. O comando é auditado e devolve o estado aplicado no campo `state`. |
| Relatórios | `GET /api/relatorios/{tipo}/?formato=csv` ou `formato=pdf` para `consumo`, `leituras`, `alertas` e `ocorrencias`. A exportação exige sessão e respeita o escopo do usuário. A interface do MVP prioriza a visualização em tela. |

## Frontend, API e entrega

- O frontend consulta `GET /api/auth/me/` para restaurar a sessão e usa o cookie `csrftoken` para preencher `X-CSRFToken` nas requisições que alteram dados. Em desenvolvimento, o proxy do Vite encaminha `/api` para o Django. [Fluxo de CSRF no guia](guia-execucao-e-acesso.md#csrf-no-modo-django--vite)
- A página de monitoramento e a visão geral do morador atualizam o dashboard a cada 30 segundos. As listas usam paginação da API ou reúnem os resultados necessários para a tela. [Cliente de monitoramento](../frontend/src/api/monitoring.ts) · [Cliente de operações](../frontend/src/api/operations.ts)
- No modo unificado, o Django serve o `index.html` de `frontend/dist/` e o WhiteNoise entrega os estáticos. O fallback da SPA aceita rotas internas e preserva os prefixos da API, do Django Admin e dos estáticos. [Rotas do Django](../setup/urls.py) · [Configurações comuns](../setup/settings/base.py)
- Swagger e schema OpenAPI exigem sessão autenticada em `/api/docs/` e `/api/schema/`. O e-mail de verificação de técnicos sai no console por padrão em desenvolvimento. Em produção, configure um backend de entrega. [Configuração do ambiente](../README.md#configurar-o-env)

## Validação

Os fluxos manuais e os resultados da homologação de 28/11/2026 constam no [histórico](implementation-history.md#etapa-8--homologação-local-em-28112026). Para validar um checkout, use os [comandos do README](../README.md#verificações). A validação do contrato OpenAPI pode ser executada na raiz, com o ambiente virtual ativado.

```bash
python manage.py spectacular --validate --fail-on-warn
```

## Limites do MVP local

- Os dados de hidrômetros provêm de simulação. A regra de alerta cobre picos de consumo e o comando de válvula altera o estado lógico no banco.
- Os comunicados do morador são dados estáticos de demonstração. Alterações de senha são feitas pelo administrador no Django Admin.
- A entrega foi homologada em uma instância local com SQLite. O guia registra a rotina de backup e verificação da cópia. Domínio, HTTPS, HSTS e entrega de e-mail são configurações da implantação. [Continuidade do SQLite](guia-execucao-e-acesso.md#continuidade-do-sqlite)
