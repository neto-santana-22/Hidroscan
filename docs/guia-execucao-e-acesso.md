# Guia Passo a Passo — Execução e Acesso aos Perfis (Hidroscan)

Este guia reúne, em ordem direta, os passos necessários para preparar o ambiente, inicializar o banco de dados, iniciar a aplicação e acessar cada perfil de usuário sem esbarrar no erro de permissão (`403`) no login.

---

## Antes de começar

Certifique-se de estar na **raiz do repositório** (`Hidroscan/`) e de ter instalado:

- **Python** (validado em `3.14.7`) com `venv` e `pip`
- **Node.js** (validado em `24.21.0`) e **npm** (validado em `11.19.0`)

---

## Passo 1 — Criar e ativar o ambiente virtual Python

Na raiz do projeto (`Hidroscan/`):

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

> **Como confirmar:** o prefixo `(venv)` deve aparecer no início da linha do terminal.

---

## Passo 2 — Instalar as dependências (Backend e Frontend)

Com o `(venv)` ativado, na **raiz do projeto**:

```bash
pip install -r requirements.txt
```

Em seguida, entre na pasta `frontend/`, instale os pacotes Node.js e volte para a raiz:

```bash
cd frontend
npm install
cd ..
```

---

## Passo 3 — Garantir o arquivo `.env` configurado

O Django lê as variáveis de ambiente do arquivo `.env` na raiz do projeto (`setup/settings/base.py`). Se o `.env` ainda não existir, crie-o com o conteúdo mínimo abaixo:

```env
SECRET_KEY=troque-por-uma-chave-secreta-longa-e-aleatoria
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
DEFAULT_FROM_EMAIL=noreply@hidroscan.local
TIME_ZONE=UTC
NUM_PROXIES=0
```

> **Importante:** `SECRET_KEY` é obrigatória. Sem ela, o Django não inicia.

---

## Passo 4 — Criar as tabelas e popular os usuários de demonstração

Na **raiz do projeto**, com o `(venv)` ativado:

1. **Crie ou atualize as tabelas no banco SQLite (`db.sqlite3`):**

   ```bash
   python manage.py migrate
   ```

2. **Popule os dados iniciais de demonstração (usuários, região, imóvel, dispositivo e 12 leituras):**

   ```bash
   python manage.py seed_demo
   ```

> O comando `seed_demo` (`hidroscan/management/commands/seed_demo.py`) é idempotente e pode ser executado novamente sem duplicar registros.

---

## Passo 5 — Iniciar e acessar a aplicação (evitando o erro `403`)

### Por que ocorre o erro `"Você não tem permissão para acessar este recurso."` no `localhost:5173`?

- A tela de login envia `POST /api/auth/login/`, que exige validação **CSRF** (`@csrf_required` em `accounts/views.py`).
- O proxy do Vite (`frontend/vite.config.ts`) está configurado com `changeOrigin: true` apontando para `http://127.0.0.1:8000`.
- Quando você acessa `http://localhost:5173/`, o navegador envia `Origin: http://localhost:5173`, mas o proxy encaminha para o Django com `Host: 127.0.0.1:8000`. Como `setup/settings/dev.py` não define `CSRF_TRUSTED_ORIGINS`, o Django bloqueia o `POST` com `403` e o cliente HTTP (`frontend/src/api/client.ts`) exibe a mensagem `"Você não tem permissão para acessar este recurso."`.

---

### Opção A — Modo Unificado (Recomendado para testar e usar os perfis)

Neste modo, você precisa de **apenas 1 terminal** e acessa diretamente pela porta `8000` (mesma origem entre frontend e backend, sem bloqueio CSRF).

1. **Gere o build do frontend** (na pasta `frontend/` e depois volte à raiz):

   ```bash
   cd frontend
   npm run build
   cd ..
   ```

2. **Colete os arquivos estáticos** para o WhiteNoise (na raiz, com `(venv)` ativado):

   ```bash
   python manage.py collectstatic --noinput
   ```

3. **Inicie o servidor Django** (na raiz, com `(venv)` ativado):

   ```bash
   python manage.py runserver 127.0.0.1:8000
   ```

4. **Acesse no navegador:**

   - Aplicação principal (login e painéis): **`http://127.0.0.1:8000/`**
   - Django Admin: **`http://127.0.0.1:8000/admin/`**
   - Documentação da API (após estar autenticado): **`http://127.0.0.1:8000/api/docs/`**

---

### Opção B — Modo Desenvolvimento com 2 terminais (Django + Vite)

Use esta opção apenas se estiver editando o código do frontend React e precisar de recarregamento instantâneo (HMR):

- **Terminal 1 (raiz do projeto, com `(venv)` ativado):**
  ```bash
  python manage.py runserver 127.0.0.1:8000
  ```
- **Terminal 2 (pasta `frontend/`):**
  ```bash
  cd frontend
  npm run dev
  ```

> **Atenção:** com a configuração atual de `setup/settings/dev.py` e `frontend/vite.config.ts`, o login em `http://localhost:5173/` retornará `403` até que `CSRF_TRUSTED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]` seja adicionado em `setup/settings/dev.py`. Enquanto isso não for alterado, utilize a **Opção A** (`http://127.0.0.1:8000/`) para autenticar normalmente.

---

## Passo 6 — Acessar os perfis disponíveis

Na tela de login (`http://127.0.0.1:8000/`), entre com qualquer uma das contas criadas pelo `seed_demo`:

| Perfil | E-mail | Senha | Observação |
| --- | --- | --- | --- |
| **Administrador** | `admin@hidroscan.local` | `admin123456` | Acesso total aos imóveis e ao Django Admin (`/admin/`) |
| **Operador** | `operador@hidroscan.local` | `operador123` | Acesso operacional à Região Central |
| **Técnico** | `tecnico@hidroscan.local` | `tecnico123` | Já criado com e-mail verificado no `seed_demo` |
| **Morador** | `morador@hidroscan.local` | `morador123` | Acesso ao imóvel `Condomínio das Águas` (`HIDRO-001`) |

Para testar outro perfil, clique em **Sair** na interface (para encerrar a sessão atual) e faça login novamente com o e-mail e a senha do próximo perfil.

---

## Passo 7 — Comandos úteis adicionais

### Gerar novas leituras simuladas para o dispositivo `HIDRO-001`

Na raiz do projeto, com `(venv)` ativado (limite máximo de 48 horas por execução):

```bash
python manage.py simulate_readings HIDRO-001 --count 24 --start-volume 100.000 --increment 0.100 --interval-minutes 60
```

### Criar um novo superusuário manualmente

```bash
python manage.py createsuperuser
```

### Executar os testes automatizados

```bash
pytest
```
