# Trabalha BR

Aplicativo educativo mobile-first sobre direitos e planejamento do trabalho
brasileiro, com calculadoras CLT/PJ e links para fontes oficiais.

## Funcionalidades

- Estimativas de salario liquido, rescisao, horas extras e planejamento PJ.
- Conferencia de jornada e calendario de escalas.
- Consulta de conteudos e referencias oficiais.
- Favoritos e simulacoes salvos somente no navegador, mediante acao do usuario.
- Exportacao de resumo em texto e impressao.

Nao exige cadastro, chave de API, servico de IA ou dependencia de producao.
O servidor local apenas entrega os arquivos estaticos; os calculos e os salvos
ficam no navegador. Nenhum dado pessoal, simulacao salva, perfil de navegador
ou ambiente de desenvolvimento integra este repositorio.

## Executar

Requisito: Node.js 20 ou superior.

```powershell
npm start
```

Abra `http://127.0.0.1:8020`. No Windows, tambem e possivel executar
`.\Abrir Trabalha BR.ps1`. `PORT` permite selecionar outra porta:

```powershell
$env:PORT = "8030"
npm start
```

O servidor permanece restrito ao loopback. Este repositorio nao publica
automaticamente um site nem configura hospedagem.

## Verificar

```powershell
npm run check
npm test
npm ci
npx playwright install chromium
npm run test:ui
```

Os testes de navegador iniciam uma instancia propria em `127.0.0.1:8021`,
sem reutilizar ou encerrar servidores existentes. Se necessario, configure
`TRABALHABR_TEST_PORT`. Cobrem celular, tablet, desktop e telas de 320px.
Arquivos gerados e dependencias nao sao versionados.

Validacao da publicacao: verificacao de sintaxe aprovada, 15 testes de
calculo/servidor aprovados e 19 testes de navegador aprovados. Dois casos
adicionais de breakpoint sao ignorados nos projetos mobile/tablet porque
o mesmo cenario e executado no projeto desktop.

## Limites importantes

Conteudo educativo, nao aconselhamento juridico, contabil ou tributario.
Calculos sao estimativas, nao contracheques nem demonstrativos oficiais.
O aplicativo contem parametros e referencias de 2026: confira as fontes,
as datas, o enquadramento individual e eventuais mudancas legislativas antes
de tomar decisoes. Esta publicacao preserva a logica existente e nao constitui
uma nova revisao juridica das regras ou dos valores.

## Distribuicao

Publicacao independente com historico iniciado neste repositorio.
O projeto local original nao e alterado por esta exportacao.

Playwright e usado somente nos testes, sob Apache-2.0; veja
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
Nenhuma nova licenca foi escolhida para o codigo proprio. Tornar o repositorio
publico nao equivale, por si so, a conceder licenca de redistribuicao.
