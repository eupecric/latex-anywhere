# Rendering 1.11.0

- Default: locally bundled MathJax 3.2.2 SVG (fontCache none).
- Alternatives: KaTeX 0.16.27 HTML + accessibility MathML using all 20 embedded WOFF2 fonts, or native MathML.
- Settings are global in chrome.storage.local: engine, document spacing, permanent edit highlight.
- Markdown is lexed once with reversible math markers. Formula offsets within Markdown tokens preserve the original source when editing.
- The previous MathML renderer is used during MathJax startup or if MathJax is unavailable. Invalid formulas keep the original text and an error indicator.
- Third-party MathJax and KaTeX assets are locally bundled from their pinned release sources; no API credentials, external runtime service or CDN is required.

## Validation

Run the dependency-free tests:

    node tests/markdown-shortcuts.test.js
    node tests/math-shortcut-caret.test.js
    node tests/integrated-rendering.test.js

Open tests/rendering-browser.html in Chrome to exercise the actual rendering engines, loaded fonts and integrated DOM output. The report must show ALL BROWSER CHECKS PASSED.

After loading the extension, manually verify the popup preferences, changing the engine during a draft, editing an individual equation inside a list (inline and detached), typing inside newly inserted shortcuts, Apply, zoom, hide/minimize, and Chrome restart persistence. These interactions require the actual extension context and are not fully covered by the standalone test.

## Known boundaries

Uses the existing LaTeX delimiters and supported AMS environments. Not all Mathpix-specific Markdown extensions or LaTeX packages are implemented. The MathJax look is similar, not a pixel-perfect reproduction of proprietary Snip styles.
