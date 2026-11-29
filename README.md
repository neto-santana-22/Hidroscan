# Hidroscan

Sistema inteligente de monitoramento de água para acompanhamento de consumo, detecção de alertas, gestão de ocorrências, ordens de serviço, solicitações de moradores e controle lógico de válvulas.

## Tecnologias utilizadas

- **Linguagens e runtimes:** Python `3.14.7`, Node.js `24.21.0`, TypeScript `~7.0.2`
- **Backend e API:** Django `6.1.2`, Django REST Framework `3.18.3`, `drf-spectacular` `0.29.0`, `django-environ` `0.12.0`, WhiteNoise `6.11.0`, `reportlab` `4.4.9`
- **Frontend:** React `19.3.1`, Vite `8.3.5`, `react-router-dom` `7.18.5`, `recharts` `3.10.1`
- **Banco de dados:** SQLite (`db.sqlite3`)
- **Testes e qualidade:** `pytest` `9.0.2`, `pytest-django` `4.11.1`, `oxlint` `1.89.0`

## Pré-requisitos

Antes de iniciar a configuração, garanta que as seguintes ferramentas estejam instaladas no sistema:

- **Git**
- **Python** (testado com `3.14.7`) com suporte a `venv` e `pip`
- **Node.js** (testado com `24.21.0`) e **npm** (testado com `11.19.0`)

> **Observação:** O projeto não utiliza Docker nem exige serviço externo de banco de dados.

## Instalação e configuração

### 1. Clonar o repositório

```bash
git clone https://github.com/neto-santana-22/Hidroscan.git
```

### 2. Acessar o diretório do projeto

```bash
cd Hidroscan
```

### 3. Criar e ativar o ambiente virtual Python

**Windows (PowerShell):**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
python3 -m venv venv
source venv/bin/activate
```

### 4. Instalar as dependências

Com o ambiente virtual ativado, instale as dependências do backend a partir da raiz do projeto:

```bash
pip install -r requirements.txt
```

Em seguida, instale as dependências do frontend e retorne à raiz:

```bash
cd frontend
npm install
cd ..
```

### 5. Configurar as variáveis de ambiente

Crie o arquivo `.env` na raiz do projeto a partir do modelo `.env.example`:

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

Edite o arquivo `.env` e preencha `SECRET_KEY` com um valor exclusivo. Para gerar a chave em um terminal privado, execute `python -c "import secrets; print(secrets.token_urlsafe(48))"`. As configurações do Django usam estas variáveis:

| Variável | Obrigatória | Padrão | Finalidade |
| --- | --- | --- | --- |
| `SECRET_KEY` | Sim | — | Chave criptográfica do Django |
| `DEBUG` | Não | `False` | Modo de depuração (`True` em desenvolvimento; `setup/settings/dev.py` força `True`) |
| `ALLOWED_HOSTS` | Não | `[]` | Hosts permitidos (ex.: `localhost,127.0.0.1`) |
| `EMAIL_BACKEND` | Não | Console em desenvolvimento e SMTP em produção | Backend de envio de e-mails |
| `DEFAULT_FROM_EMAIL` | Não | `noreply@hidroscan.local` | Remetente padrão dos e-mails |
| `TIME_ZONE` | Não | `UTC` | Fuso horário do backend |
| `NUM_PROXIES` | Não | `0` | Quantidade de proxies reversos confiáveis para throttling |
| `ALERT_CONSUMPTION_THRESHOLD` | Não | `10.000` | Limite incremental de consumo (m³) para geração de alertas |

Em produção (`setup/settings/prod.py`), use SMTP ou outro backend de entrega de e-mails. O Django recusa os backends que escrevem os e-mails no console ou em arquivos. Também podem ser configuradas `SESSION_COOKIE_SECURE` (padrão `True`), `CSRF_COOKIE_SECURE` (padrão `True`), `SECURE_SSL_REDIRECT` (padrão `False`) e `SECURE_HSTS_SECONDS` (padrão `0`).

### 6. Configurar e inicializar o banco de dados

O banco SQLite (`db.sqlite3` na raiz) não é versionado no Git e suas tabelas devem ser criadas manualmente via migrations do Django. Na raiz do projeto, com o `venv` ativado, execute:

```bash
python manage.py migrate
```

### 7. Popular dados iniciais (opcional para demonstração local)

Preencha no `.env` local as variáveis `DEMO_ADMIN_PASSWORD`, `DEMO_OPERATOR_PASSWORD`, `DEMO_TECHNICIAN_PASSWORD`, `DEMO_RESIDENT_PASSWORD` e `DEMO_DEVICE_KEY` com cinco valores aleatórios distintos. Para gerar cada valor, use seu gerenciador de senhas ou execute `python -c "import secrets; print(secrets.token_urlsafe(32))"` em um terminal privado.

Execute o comando abaixo para criar os quatro perfis, a região, o imóvel, o dispositivo `HIDRO-001` e as 12 leituras iniciais. O comando funciona nas configurações de desenvolvimento e preserva as credenciais já cadastradas.

```bash
python manage.py seed_demo
```

Caso prefira criar apenas um usuário administrador manualmente (o comando solicitará e-mail e senha):

```bash
python manage.py createsuperuser
```

Para gerar leituras simuladas adicionais para um dispositivo ativo existente (janela máxima de 48 horas):

```bash
python manage.py simulate_readings HIDRO-001 --count 24 --start-volume 100.000 --increment 0.100 --interval-minutes 60
```

### 8. Gerar build do frontend e coletar estáticos (necessário apenas no modo unificado)

Se você for executar a aplicação apenas pelo servidor Django (sem o servidor de desenvolvimento do Vite), gere o build do frontend e colete os arquivos estáticos para o WhiteNoise:

```bash
cd frontend
npm run build
cd ..
python manage.py collectstatic --noinput
```

## Executando a aplicação

O repositório suporta dois modos de execução local.

### Modo 1 — Desenvolvimento (Django + Vite)

Abra **dois terminais** a partir da raiz do projeto:

**Terminal 1 — Backend Django (raiz do projeto, com `venv` ativado):**

```bash
python manage.py runserver 127.0.0.1:8000
```

**Terminal 2 — Frontend Vite (`frontend/`):**

```bash
cd frontend
npm run dev
```

O Vite encaminha automaticamente as requisições `/api/*` para `http://127.0.0.1:8000` conforme configurado em `frontend/vite.config.ts`.

### Modo 2 — Entrega unificada local (Django servindo a SPA)

Após executar o passo 8 da seção de instalação (`npm run build` e `collectstatic --noinput`), inicie apenas o Django na raiz do projeto (com `venv` ativado):

```bash
python manage.py runserver 127.0.0.1:8000
```

> **Configuração de produção:** `manage.py`, `setup/wsgi.py` e `setup/asgi.py` utilizam `setup.settings.dev` por padrão. Para rodar com as configurações de produção (`DEBUG=False` e diretivas HTTPS), defina a variável `DJANGO_SETTINGS_MODULE=setup.settings.prod`.

## Acessando a aplicação

- **Interface Web (Modo Desenvolvimento / Vite):** `http://localhost:5173/`
- **Interface Web (Modo Unificado / Django):** `http://127.0.0.1:8000/`
- **API REST:** `http://127.0.0.1:8000/api/`
- **Documentação interativa da API (Swagger/OpenAPI — requer autenticação):** `http://127.0.0.1:8000/api/docs/`
- **Schema OpenAPI (requer autenticação):** `http://127.0.0.1:8000/api/schema/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`

## Executando os testes

### Backend (`pytest` + `pytest-django`)

As dependências de teste já estão listadas em `requirements.txt` e a configuração fica em `pytest.ini` (`DJANGO_SETTINGS_MODULE = setup.settings.dev`).

Na raiz do projeto, com o `venv` ativado, execute:

```bash
pytest
```

Verificações complementares do Django:

```bash
python manage.py check
python manage.py makemigrations --check --dry-run
```

### Frontend (Build e Lint)

No diretório `frontend/`:

```bash
npm run build
npm run lint
```

## Solução de problemas

- **Erro ao iniciar por ausência de `SECRET_KEY`:** confirme que o arquivo `.env` existe na raiz do projeto e contém `SECRET_KEY=<valor>`.
- **Erro de tabela inexistente no SQLite (`no such table`):** execute `python manage.py migrate` na raiz com o `venv` ativado.
- **Erro `401` ou `403` ao acessar `/api/docs/` ou `/api/schema/`:** o acesso ao schema e ao Swagger exige sessão autenticada (`IsAuthenticated`). Faça login antes pelo frontend, por `/api/auth/login/` ou por `/admin/`.
- **Erro em `simulate_readings` (`Dispositivo ativo não encontrado` ou limite de 48h):** verifique se o dispositivo foi criado e está ativo (ex.: executando `seed_demo`) e garanta que `interval_minutes * (count - 1) <= 2880`.
- **Página inicial retorna `404` ou exibe versão antiga no modo unificado:** execute `npm run build` em `frontend/` e `python manage.py collectstatic --noinput` na raiz.

## Observações importantes

- **Banco de dados SQLite:** adequado para execução local e baixa concorrência de escrita; não compartilhe o mesmo arquivo `db.sqlite3` entre múltiplas instâncias simultâneas.
- **Controle de válvulas:** o comando de válvula (`POST /api/dispositivos/{id}/valvula/`) atualiza apenas o estado lógico no banco de dados e registra auditoria, sem integração com hardware físico.
- **E-mails e verificação de técnicos:** em desenvolvimento, o backend padrão envia os códigos ao terminal local. Em produção, configure um backend de e-mail seguro.
- **Fuso horário:** o backend persiste e retorna datas em `UTC` (`USE_TZ=True`), cabendo ao frontend a formatação para o horário local.
- **Autenticação e senhas:** não há fluxo de recuperação de senha no MVP; alterações de senha de usuários podem ser feitas por administradores via Django Admin (`/admin/`).
