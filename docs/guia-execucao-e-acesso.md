# Guia de execução e acesso

## Preparar o ambiente

Na raiz do repositório, crie e ative o ambiente virtual. Consulte os pré-requisitos no [README](../README.md#instalação).

Use estes comandos no Windows (PowerShell).

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

No Linux ou macOS, use os comandos abaixo.

```bash
python3 -m venv venv
source venv/bin/activate
```

Instale as dependências.

```bash
pip install -r requirements.txt
cd frontend
npm install
cd ..
```

Crie ou edite o `.env` ao lado de `manage.py`. Defina uma `SECRET_KEY` exclusiva e, se quiser explicitar os hosts locais, use `ALLOWED_HOSTS=localhost,127.0.0.1`. O [README](../README.md#configurar-o-env) traz o exemplo e o comando para gerar a chave. Mantenha o `.env` fora do Git.

Aplique as migrações na raiz do projeto, com o ambiente virtual ativado.

```bash
python manage.py migrate
```

## Dados de demonstração

Para criar os perfis e o hidrômetro de demonstração, adicione estas linhas ao `.env` local e preencha cada uma com um valor aleatório diferente, com pelo menos 20 caracteres e sem espaços.

```dotenv
DEMO_ADMIN_PASSWORD=
DEMO_OPERATOR_PASSWORD=
DEMO_TECHNICIAN_PASSWORD=
DEMO_RESIDENT_PASSWORD=
DEMO_DEVICE_KEY=
```

Gere um valor por vez em um terminal privado ou use um gerenciador de senhas.

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Execute a carga com as configurações de desenvolvimento.

```bash
python manage.py seed_demo
```

Em uma base nova, o comando cria os quatro usuários, a Região Central, o imóvel vinculado ao morador e o hidrômetro `HIDRO-001`. Gera 12 leituras quando o dispositivo ainda não tem nenhuma. A última leitura acrescenta 10 m³, o suficiente para disparar o alerta com o limiar padrão. Novas execuções preservam as credenciais e leituras existentes. Para trocar as senhas ou a chave de registros já criados, use o Django Admin.

Para criar apenas um administrador, execute o comando interativo.

```bash
python manage.py createsuperuser
```

## Iniciar a aplicação

### Django servindo a interface e a API

Na raiz do projeto, com o ambiente virtual ativado, gere o build do frontend, colete os estáticos e inicie o Django.

```bash
cd frontend
npm run build
cd ..
python manage.py collectstatic --noinput
python manage.py runserver 127.0.0.1:8000
```

Abra `http://127.0.0.1:8000/`. O Django Admin fica em `/admin/`. Com uma sessão autenticada no mesmo host, acesse o Swagger em `/api/docs/` ou o schema em `/api/schema/`. Se a interface exibir uma versão antiga ou retornar `404` na página inicial, confira o build e a coleta de estáticos.

### Django + Vite

Use este modo para editar o frontend com recarregamento automático. No primeiro terminal, inicie o Django na raiz com o ambiente virtual ativado.

```bash
python manage.py runserver 127.0.0.1:8000
```

No segundo terminal, inicie o Vite a partir da raiz.

```bash
cd frontend
npm run dev
```

Abra `http://localhost:5173/` ou `http://127.0.0.1:5173/` e mantenha o mesmo host durante o fluxo de login.

### CSRF no modo Django + Vite

1. O navegador chama `/api` na origem do Vite. O proxy encaminha a requisição para `http://127.0.0.1:8000`. Com `changeOrigin: true`, o cabeçalho `Host` enviado ao Django usa o alvo do proxy. O cabeçalho `Origin` enviado pelo navegador continua identificando a origem do Vite. [Configuração do proxy](../frontend/vite.config.ts)
2. O Django já aceita `http://localhost:5173` e `http://127.0.0.1:5173` em `CSRF_TRUSTED_ORIGINS` quando usa `setup.settings.dev`. Os endereços padrão funcionam com a configuração do repositório. [Settings de desenvolvimento](../setup/settings/dev.py)
3. Se o navegador ainda não tem o cookie `csrftoken`, o frontend chama `GET /api/auth/csrf/` para obtê-lo. O cliente envia os cookies e usa o token atual no cabeçalho `X-CSRFToken` em `POST`, `PUT`, `PATCH` e `DELETE`. O Django exige CSRF também no `POST /api/auth/login/`, antes de existir uma sessão autenticada. [Cliente HTTP](../frontend/src/api/client.ts) · [Views de autenticação](../accounts/views.py)

Se o login retornar `403`, confira a URL que o Vite exibiu, o uso de `setup.settings.dev` e se o navegador aceita o cookie `csrftoken`. Se a porta 5173 estiver ocupada, libere-a e reinicie o Vite. Se precisar usar outro host ou porta, ajuste a origem exata em `CSRF_TRUSTED_ORIGINS` em `setup/settings/dev.py`. Essa lista é definida no código.

## Acessar os perfis

Entre pela interface com uma conta criada pelo `seed_demo` e a senha local escolhida para ela.

| Perfil | E-mail de demonstração | Senha configurada em | Acesso |
| --- | --- | --- | --- |
| Administrador | `admin@hidroscan.local` | `DEMO_ADMIN_PASSWORD` | Todos os imóveis e Django Admin |
| Operador | `operador@hidroscan.local` | `DEMO_OPERATOR_PASSWORD` | Operação na Região Central |
| Técnico | `tecnico@hidroscan.local` | `DEMO_TECHNICIAN_PASSWORD` | Ordens atribuídas e recursos da região. A conta de demonstração já vem verificada. |
| Morador | `morador@hidroscan.local` | `DEMO_RESIDENT_PASSWORD` | Consumo e solicitações do imóvel vinculado |

Para alternar entre perfis, use **Sair** antes de iniciar outra sessão.

## Simular leituras

O exemplo gera 24 leituras horárias para um dispositivo ativo. Use-o com um hidrômetro sem histórico, substituindo o número de série conforme necessário.

```bash
python manage.py simulate_readings HIDRO-001 --count 24 --start-volume 100.000 --increment 0.100 --interval-minutes 60
```

Se o dispositivo já tem leituras, inclusive as criadas pelo `seed_demo`, ajuste a quantidade, o intervalo e o volume inicial. A primeira leitura simulada precisa ser posterior à última registrada, com volume acumulado igual ou maior. O comando conta a janela para trás a partir do momento da execução, até o limite de 48 horas.

## Executar os testes

Na raiz, com o ambiente virtual ativado, execute a suíte do backend. O [README](../README.md#verificações) lista as demais verificações.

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

A primeira consulta deve retornar `ok`, a segunda deve retornar zero linhas e a terceira informa a quantidade de migrações aplicadas. Compare essa contagem com o registro da versão em que o backup foi feito. Para verificar os fluxos no Django, use um módulo de settings de teste com `DATABASES["default"]["NAME"]` apontando para a cópia restaurada. Faça login e consulte uma leitura. Para substituir a base em uso, pare a aplicação durante a janela de manutenção.
