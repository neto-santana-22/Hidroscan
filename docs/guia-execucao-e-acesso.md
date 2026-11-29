# Guia Passo a Passo — Execução e Acesso aos Perfis (Hidroscan)

Este guia reúne os passos para preparar o ambiente, inicializar o banco de dados, iniciar a aplicação e acessar cada perfil de usuário.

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

O Django lê as variáveis do arquivo `.env` na raiz do projeto. Se o arquivo ainda não existir, copie o `.env.example` para `.env` e preencha `SECRET_KEY` com um valor exclusivo. Para gerar a chave em um terminal privado, execute `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

---

## Passo 4 — Criar as tabelas e popular os usuários de demonstração

Na **raiz do projeto**, com o `(venv)` ativado:

1. **Crie ou atualize as tabelas no banco SQLite (`db.sqlite3`):**

   ```bash
   python manage.py migrate
   ```

2. **Configure as credenciais de demonstração no `.env` local.** Gere cinco valores aleatórios distintos para as variáveis `DEMO_*` listadas no `.env.example`. Use um gerenciador de senhas ou execute `python -c "import secrets; print(secrets.token_urlsafe(32))"` uma vez para cada valor em um terminal privado. Em seguida, popule os dados de demonstração.

   ```bash
   python manage.py seed_demo
   ```

> O comando `seed_demo` funciona em desenvolvimento. Novas execuções preservam os registros e as credenciais existentes.

Em uma base nova, a última das 12 leituras de demonstração tem um incremento de 10 m³, suficiente para gerar um alerta com a configuração padrão. Se o dispositivo já tiver leituras, o comando preserva a série existente.

---

## Passo 5 — Iniciar e acessar a aplicação

### Proteção CSRF no login

- A tela de login envia `POST /api/auth/login/`, que exige validação **CSRF** (`@csrf_required` em `accounts/views.py`).
- O proxy do Vite (`frontend/vite.config.ts`) está configurado com `changeOrigin: true` apontando para `http://127.0.0.1:8000`.
- Em desenvolvimento, `setup/settings/dev.py` já confia nas origens `http://localhost:5173` e `http://127.0.0.1:5173`. O frontend obtém o cookie em `/api/auth/csrf/` e envia o token no cabeçalho `X-CSRFToken` do login.

---

### Opção A — Modo Unificado (Recomendado para testar e usar os perfis)

Neste modo, você precisa de **apenas 1 terminal** e acessa diretamente pela porta `8000`, com o frontend e o backend na mesma origem.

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

Abra `http://localhost:5173/` ou `http://127.0.0.1:5173/` e faça login. Se receber `403`, verifique se o Django usa `setup.settings.dev`, se a URL do Vite usa uma das origens configuradas e se o navegador aceita o cookie `csrftoken`.

---

## Passo 6 — Acessar os perfis disponíveis

Abra a tela de login na URL do modo escolhido e use uma das contas criadas pelo `seed_demo`.

| Perfil | E-mail | Variável com a senha local | Observação |
| --- | --- | --- | --- |
| **Administrador** | `admin@hidroscan.local` | `DEMO_ADMIN_PASSWORD` | Acesso total aos imóveis e ao Django Admin (`/admin/`) |
| **Operador** | `operador@hidroscan.local` | `DEMO_OPERATOR_PASSWORD` | Acesso operacional à Região Central |
| **Técnico** | `tecnico@hidroscan.local` | `DEMO_TECHNICIAN_PASSWORD` | Já criado com e-mail verificado no `seed_demo` |
| **Morador** | `morador@hidroscan.local` | `DEMO_RESIDENT_PASSWORD` | Acesso ao imóvel `Condomínio das Águas` (`HIDRO-001`) |

Se você já tinha uma base de demonstração com as credenciais padrão antigas, troque as senhas das quatro contas e a chave do dispositivo pelo Django Admin. Use as novas senhas ao entrar e atualize os valores guardados no navegador.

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

## Continuidade do SQLite

Mantenha o banco em disco local persistente, com leitura e escrita para o processo Django. Uma única instância Django deve usar o arquivo. Reavalie o SQLite quando gravações concorrentes se tornarem frequentes ou houver necessidade de executar várias instâncias. Antes da primeira execução de uma versão, confira as migrations e aplique as pendentes após gerar um backup.

Durante o uso, faça uma cópia diária e mantenha as sete mais recentes. Guarde também a cópia imediatamente anterior a uma atualização até que a nova versão seja validada. Restrinja o acesso ao diretório de backup aos responsáveis pela base.

No PowerShell, a partir da raiz do projeto, use a API de backup do SQLite para copiar o banco a partir de uma conexão somente leitura.

```powershell
$hidroBackup = Join-Path $env:USERPROFILE "HidroscanBackups/db-$(Get-Date -Format 'yyyyMMdd-HHmmssfff').sqlite3"
@'
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

source = Path("db.sqlite3").resolve().as_uri() + "?mode=ro"
target = Path(sys.argv[1])
target.parent.mkdir(parents=True, exist_ok=True)
target.touch(exist_ok=False)
with closing(sqlite3.connect(source, uri=True)) as original:
    with closing(sqlite3.connect(target)) as backup:
        original.backup(backup)
        assert backup.execute("PRAGMA integrity_check").fetchone() == ("ok",)
'@ | .\venv\Scripts\python.exe - $hidroBackup
```

Para verificar a restauração, copie o backup para um diretório novo e execute as verificações na cópia.

```powershell
$hidroRestore = Join-Path $env:TEMP ("HidroscanRestore-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $hidroRestore
$hidroRestoredDb = Join-Path $hidroRestore "db.sqlite3"
Copy-Item -LiteralPath $hidroBackup -Destination $hidroRestoredDb
.\venv\Scripts\python.exe -m sqlite3 $hidroRestoredDb "PRAGMA integrity_check"
.\venv\Scripts\python.exe -m sqlite3 $hidroRestoredDb "PRAGMA foreign_key_check"
.\venv\Scripts\python.exe -m sqlite3 $hidroRestoredDb "SELECT COUNT(*) FROM django_migrations"
```

A primeira consulta deve retornar `ok`, a segunda deve retornar zero linhas e a terceira deve corresponder à versão da aplicação no momento da cópia. Para verificar os fluxos em Django, aponte um ambiente de teste para o arquivo restaurado e faça login e uma leitura de dados. Uma restauração na instância em uso requer uma janela autorizada com a aplicação parada.
