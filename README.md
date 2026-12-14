# Markdown to HTML & PDF

A browser-only Markdown converter. Select or drop a `.md` or `.markdown` file, then download GitHub-style HTML or choose **Save as PDF** and select that option in your browser's print dialog.

Open `index.html` in a modern browser, or serve this folder with a static web server. No installation, npm, or build step is required.

## Notes

- The file is processed in your browser and is not uploaded. An **internet connection** is needed to load markdown-it and the GitHub-style stylesheet from jsDelivr; exported HTML also references that stylesheet.
- Rendering uses markdown-it's built-in Markdown features, including tables and strikethrough. Mermaid fenced code blocks are rendered as diagrams in exported HTML using Mermaid's ES module from jsDelivr. GitHub task lists are not supported. Raw HTML in Markdown is displayed as text.
- Relative image paths are kept unchanged. Images may not resolve in the print view or downloaded HTML if the referenced files are not available relative to that document. Remote images require a network connection.
- PDF creation uses your browser's print dialog rather than a direct download. Tables fit the printed page by wrapping cell contents, including long code spans. Pagination and appearance depend on browser print settings. Allow pop-ups if the print view is blocked.
