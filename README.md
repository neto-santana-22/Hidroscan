# Hidroscan

O Hidroscan é um projeto interno de monitoramento do consumo de água por imóvel. Reúne o histórico de consumo, os alertas e o acompanhamento de ocorrências e solicitações em uma interface para moradores e equipes de operação.

## Como funciona

1. **Medição.** A API recebe o volume acumulado de cada hidrômetro e calcula o consumo pela diferença entre leituras consecutivas. A versão atual usa leituras simuladas.
2. **Monitoramento.** O painel apresenta o consumo e o histórico por imóvel. Quando o consumo entre duas leituras atinge o limite configurado, o sistema registra um alerta.
3. **Acompanhamento.** Moradores consultam os dados dos próprios imóveis e abrem solicitações. Operadores acompanham alertas, ocorrências e ordens de serviço. Técnicos consultam as ordens atribuídas a eles, e administradores gerenciam cadastros e acessos. Os comandos de válvula alteram o estado lógico no sistema e ficam registrados em auditoria.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Backend e API | Python, Django e Django REST Framework |
| Interface web | React, TypeScript, Vite e Recharts |
| Banco de dados | SQLite |
| Testes automatizados | pytest e pytest-django |
