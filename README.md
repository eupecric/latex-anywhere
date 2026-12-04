# LaTeX Anywhere

Extensão para Google Chrome (Manifest V3) que adiciona um editor e uma pré-visualização LaTeX a campos de texto em sites compatíveis, incluindo `textarea` e `contenteditable`.

**Versão atual: 1.11.4.** Primeira versão no repositório: 1.10.0.

## Instalação em modo desenvolvedor

1. Abra `chrome://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione a pasta **`extension/`** deste repositório.
5. Atualize as abas em que deseja usar a extensão.

> Se a extensão já está instalada, mantenha a mesma pasta no Chrome para preservar o identificador e as preferências; atualize os arquivos e use **Recarregar** em `chrome://extensions`.

## Recursos

- Cursor piscante espelhado na prévia enquanto o campo original está focado; acompanha digitação, cliques, setas e rolagem. A opção **Espelhar cursor na prévia** fica no popup, ativada por padrão.

- Renderização matemática selecionável no popup: MathJax SVG (padrão), KaTeX HTML + MathML com fontes próprias e KaTeX MathML nativo.
- Markdown integrado: fórmulas podem aparecer em listas, tabelas, títulos e ênfases sem fragmentar o documento; edição do LaTeX original preservada.
- Espaçamento Compacto / Documento / Amplo e destaque permanente opcional, persistentes globalmente.
- Todos os mecanismos, estilos e fontes são empacotados localmente; nenhuma API do Mathpix ou CDN é necessária.

- Renderização de Markdown: títulos, ênfase, listas, tabelas, citações, links e blocos de código, mantendo o Markdown original ao aplicar.
- Barra independente de **atalhos Markdown**, posicionada entre os atalhos LaTeX e a formatação matemática; disponível na prévia, no editor principal e no editor separado. Oferece títulos, negrito, itálico, riscado, link, listas, citação, código, tabela e linha horizontal.
- Suporte a `\boxed{...}` na prévia matemática e como atalho na paleta de estruturas.
- Prévia renderizada de expressões entre `\(...\)`, `\[...\]`, `$$...$$` e ambientes AMS compatíveis.
- Prévia e editores móveis/redimensionáveis com opção de sincronizar ou aplicar manualmente.
- Edição inline ou separada de fórmulas, incluindo ambientes multilinha.
- Barra de formatação e catálogo de símbolos LaTeX com busca e categorias.
- Teclas configuráveis por site para todos os atalhos LaTeX (Inline, Multiline, Align e modelos personalizados), símbolos e formatação; `Ctrl+B`, `Ctrl+I`, `Ctrl+U` fixos nos editores da extensão.
- Menu de contexto dos símbolos: **Copiar LaTeX** e **Definir tecla de atalho**.
- Zoom independente nas visualizações e modo de minimizar a barra.
- Ocultação e minimização com escopos independentes: nesta aba, neste domínio ou em todos os sites; recuperação pelo ícone do Chrome.

## Ocultar e reativar

Clique em **Ocultar** ou **Minimizar** na barra principal. Ambos oferecem **Nesta aba**, **Neste domínio** e **Em todos os sites**.

A escolha **Nesta aba** sobrevive ao refresh, mas é eliminada quando a aba é fechada. Escolhas por domínio e globais sobrevivem a refresh e reinicialização do Chrome. **Ocultar tem prioridade sobre Minimizar.** O botão **Maximizar** elimina os escopos de minimização ativos, sem reativar nenhuma ocultação.

Na barra **Ocultar** você pode escolher:

- **Ocultar nesta aba:** a extensão deixa de aparecer apenas na aba atual, inclusive depois de recarregar, até fechar a aba.
- **Ocultar neste domínio:** a extensão deixa de aparecer no domínio atual,
  incluindo após atualizar a página ou fechar e reabrir o Chrome.
- **Ocultar em todos os sites:** oculta a extensão em qualquer aba/site;
  essa escolha tem prioridade sobre as configurações de cada domínio.

Para reativar, **clique no ícone da extensão na barra do Chrome**. O painel
permite controlar separadamente os três níveis de ocultação e os três níveis de minimização. Também é possível usar
**`Alt+Shift+L`**: com ocultação global ativa, ele a desativa; caso contrário,
reativa a ocultação do domínio ou da aba conforme necessário; sem bloqueio, oculta o domínio atual. O atalho pode ser ajustado em
`chrome://extensions/shortcuts`.

As escolhas de domínio e globais são armazenadas em `chrome.storage.local`; as escolhas da aba usam `chrome.storage.session`, independentemente do
texto das mensagens. O menu Ocultar não apaga os rascunhos abertos numa aba,
mas eles não são guardados para restaurar após fechar essa aba.

Documentação adicional: [visibilidade e minimização por escopo](docs/VISIBILIDADE-E-MINIMIZACAO.md).

## Estrutura

- `extension/` — código da extensão, ícones, manifesto e bibliotecas locais.
- `docs/` — documentação da versão importada e capturas.
- `tests/` — página local simples para experimentar a extensão.

## Cursor espelhado na prévia

O indicador acompanha a posição lógica do cursor do campo original em campos de texto e editores contenteditable compatíveis (incluindo parágrafos de editores como ProseMirror). Não move o foco nem a seleção, e não é parte do texto copiável ou aplicável. Ele fica oculto ao editar a prévia, selecionar texto no campo, abrir o editor principal, usar o modo Inserir ou existir um rascunho divergente. Quando o cursor está dentro de LaTeX renderizado, a fórmula correspondente fica contornada e o indicador marca uma de suas bordas: não há correspondência unívoca entre os caracteres dos comandos LaTeX e os glifos. A sintaxe Markdown invisível também usa a fronteira visual mais próxima. Se um editor rico não puder ser mapeado com segurança ao texto original, o indicador fica oculto. A prévia acompanha o cursor quando a posição muda, mas permite rolagem manual.

## Modo minimizado

A barra compacta não abre a prévia ou o editor automaticamente ao focar, clicar ou digitar em um campo, mesmo se houver LaTeX ou Markdown ou se a prévia estiver configurada como sempre aberta no modo normal. Minimizar recolhe a prévia e a edição separada, preservando o rascunho. Os atalhos explícitos de Editor e Prévia continuam disponíveis; uma prévia aberta deliberadamente no modo compacto é temporária e recolhe ao mudar de campo. Maximizar retoma a preferência normal de prévia. A aplicação automática fica suspensa enquanto a prévia compacta estiver recolhida.

## Teclas da barra principal

Em **⌨ Teclas**, selecione o grupo **Barra principal e visibilidade**. Também é possível clicar com o botão direito diretamente nos botões da barra, nas opções de ocultação/minimização e nos cantos da barra compacta para atribuir uma combinação.

- **Editor** e **Prévia** alternam entre abrir e fechar. Se houver mudanças não aplicadas no editor principal, a tecla pede confirmação antes de fechá-lo.
- **Ocultar** e **Minimizar** abrem ou fecham os menus de opções; não executam nenhum escopo automaticamente. Use as setas, Enter ou Escape para navegar, selecionar ou cancelar.
- Cada um dos três escopos de ocultação e dos três escopos de minimização pode receber uma tecla própria. Pressioná-la novamente desativa somente aquele escopo. Se outros escopos estiverem ativos, eles continuam em vigor.
- **Maximizar** restaura a barra em todos os escopos, sem modificar a ocultação. Os quatro cantos também podem receber teclas.
- As ações da barra funcionam na página, inclusive no campo original; as teclas de inserção LaTeX e formatação continuam restritas aos editores da extensão. As combinações continuam salvas por site. Um atalho de escopo global altera todos os sites, mas a combinação configurada por site precisa ser usada naquele site; Alt+Shift+L e o popup continuam disponíveis para reativação. As teclas não funcionam em páginas restritas nas quais o Chrome não executa a extensão.

Nenhuma combinação personalizada é atribuída automaticamente. Os atalhos fixos Alt+Shift+L e Alt+Shift+M continuam reservados; Alt+Shift+M agora abre e fecha o editor. O limite de combinações configuráveis passou de 25 para 100.

## Teclas dos atalhos LaTeX

Na barra **Atalhos**, clique em **Editar atalhos**, selecione um modelo (Inline, Multiline, Align ou um personalizado) e clique em **Gravar tecla…**. Pressione a combinação desejada e salve. Você também pode clicar com o botão direito em um botão de atalho ou abrir **⌨ Teclas** e selecionar a ação no grupo **Atalhos LaTeX**.

As teclas funcionam nos editores da extensão, não interceptam o campo original do site, preservam a seleção e posicionam o cursor no marcador `{{cursor}}`. É possível atribuir mais de uma combinação ao mesmo modelo. Renomear ou reordenar preserva as teclas; excluir o modelo elimina suas associações ao salvar. Combinações duplicadas e reservadas são rejeitadas. As preferências continuam locais por site.

## Atalhos Markdown

A barra **Markdown:** aparece entre os atalhos LaTeX e a barra matemática na pré-visualização. Também está disponível nos editores de texto. Trabalha com o texto-fonte original, respeita a seleção e preserva o cursor. Veja [a lista de ações e exemplos](docs/MARKDOWN-SHORTCUTS.md).

## Tecnologia e limitações

O código inclui uma versão local do **KaTeX** para renderização matemática e uma cópia do **Marked 4.0.19** para leitura do Markdown. Ambos são distribuídos sob licença MIT, com os avisos correspondentes em `extension/vendor/LICENCA-KATEX.txt` e `extension/vendor/LICENCA-MARKED.txt`.

[Consulte a documentação de Markdown, segurança e limitações](docs/MARKDOWN.md).

O processamento das mensagens ocorre no navegador. Preferências de interface e atalhos são salvas localmente por site. O recurso de sincronização automática com editores complexos (como o ProseMirror do ChatGPT) tem limitações e deve ser validado no navegador antes de seu uso em mensagens importantes.

Os testes anteriormente registrados foram executados em páginas simuladas no Chromium; eles não demonstram compatibilidade universal com todos os editores ou com a interface atual do ChatGPT.

## Desenvolvimento

Após editar `extension/`, clique em **Recarregar** na página de extensões e atualize o site de teste. Para futuras versões, registre mudanças como novos commits, mantendo a mesma estrutura do repositório.

## Releases and version history

The first version published to this repository is **v1.10.0**; the current development version is **v1.10.5**. See
[CHANGELOG.md](CHANGELOG.md) for the version history. Each subsequent change
should update `extension/manifest.json`, the changelog, and the corresponding
Git commit. The extension is intended for a future free Chrome Web Store
release; the current repository version should not be treated as a published
store release.

## Author and license

**Created and maintained by Patrick Eduardo Scuracchio**
([@eupecric](https://github.com/eupecric)).

Copyright © 2026 Patrick Eduardo Scuracchio.

LaTeX Anywhere's original code is distributed under the
[Apache License, Version 2.0](LICENSE). You may use, modify and distribute it
under the license conditions, including the requirements to retain the
applicable copyright and attribution notices and indicate changed files.
See [NOTICE](NOTICE) for the project's original authorship notice.

Third-party KaTeX and Marked components are licensed separately under MIT. Their notices
are preserved at `extension/vendor/LICENCA-KATEX.txt` and `extension/vendor/LICENCA-MARKED.txt`.
Open source does not require forks to display the author's name in their UI,
but the applicable attribution notices must be preserved on redistribution.
