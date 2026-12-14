"use strict";

const STYLESHEET_URL = "https://cdn.jsdelivr.net/npm/github-markdown-css@5.8.1/github-markdown-light.min.css";
const MERMAID_MODULE_URL = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
const DOCUMENT_STYLES = `
.markdown-body {box-sizing: border-box; min-width: 200px; max-width: 980px; margin: 0 auto; padding: 45px;}
.markdown-body pre, .markdown-body pre code {white-space: pre-wrap; overflow-wrap: anywhere;}
@media print {
  .markdown-body {max-width: none; margin: 0; padding: 20px;}
  .markdown-body table {display: table; width: 100%; table-layout: auto; overflow: visible;}
  .markdown-body table th, .markdown-body table td {padding: 6px; overflow-wrap: anywhere; word-break: normal;}
  .markdown-body table code {white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal;}
}
@media (max-width: 767px) {.markdown-body {padding: 15px;}}
`;

const fileInput = document.getElementById("file-input");
const dropZone = document.getElementById("drop-zone");
const fileStatus = document.getElementById("file-status");
const statusText = document.getElementById("status-text");
const htmlButton = document.getElementById("html-button");
const pdfButton = document.getElementById("pdf-button");

const renderer = typeof window.markdownit === "function"
  ? window.markdownit({ html: false })
  : null;
let currentFile = null;
let readSequence = 0;

function setStatus(message, state = "") {
  statusText.textContent = message;
  fileStatus.className = `file-status ${state}`;
}

function setFile(file) {
  currentFile = file;
  htmlButton.disabled = !file;
  pdfButton.disabled = !file;
}

async function loadFile(file) {
  const sequence = ++readSequence;
  setFile(null);
  if (!renderer) {
    setStatus("The Markdown library could not load. Check your connection and reload the page.", "error");
    return;
  }
  if (!file || !/\.(md|markdown)$/i.test(file.name)) {
    setStatus("Choose a .md or .markdown file.", "error");
    return;
  }

  setStatus(`Reading ${file.name}...`);
  try {
    const text = await file.text();
    if (sequence !== readSequence) return;
    const html = renderer.render(text).replace(/(<th\b[^>]*?)\s+style="text-align:right"/g, "$1");
    setFile({ name: file.name, html });
    setStatus(`${file.name} is ready to export.`, "ready");
  } catch (error) {
    if (sequence !== readSequence) return;
    console.error("Could not read the Markdown file:", error);
    setStatus("Could not read the file. Please try again.", "error");
  }
}

function createDocument(file, includeStylesheet, includeMermaid = false) {
  const doc = document.implementation.createHTMLDocument("");
  doc.documentElement.lang = "en";
  doc.title = file.name.replace(/\.(md|markdown)$/i, "");

  const charset = doc.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  doc.head.prepend(charset);
  const viewport = doc.createElement("meta");
  viewport.name = "viewport";
  viewport.content = "width=device-width, initial-scale=1";
  doc.head.append(viewport);
  if (includeStylesheet) {
    const link = doc.createElement("link");
    link.rel = "stylesheet";
    link.href = STYLESHEET_URL;
    doc.head.append(link);
  }
  const style = doc.createElement("style");
  style.textContent = DOCUMENT_STYLES;
  doc.head.append(style);
  if (includeMermaid) {
    const script = doc.createElement("script");
    script.type = "module";
    script.textContent = `
import mermaid from "${MERMAID_MODULE_URL}";
mermaid.initialize({ startOnLoad: false });
document.querySelectorAll("pre > code.language-mermaid").forEach(code => {
  const diagram = document.createElement("div");
  diagram.className = "mermaid";
  diagram.textContent = code.textContent;
  code.parentElement.replaceWith(diagram);
});
await mermaid.run({ querySelector: ".mermaid" });
`;
    doc.head.append(script);
  }
  doc.body.className = "markdown-body";
  doc.body.innerHTML = file.html;
  return `<!doctype html>\n${doc.documentElement.outerHTML}`;
}

function waitForImages(doc) {
  return Promise.all(Array.from(doc.images, image => {
    if (image.complete) return Promise.resolve(image.naturalWidth > 0);
    return new Promise(resolve => {
      const timeout = setTimeout(() => resolve(false), 10000);
      image.addEventListener("load", () => { clearTimeout(timeout); resolve(true); }, { once: true });
      image.addEventListener("error", () => { clearTimeout(timeout); resolve(false); }, { once: true });
    });
  }));
}

fileInput.addEventListener("change", () => {
  if (fileInput.files.length) loadFile(fileInput.files[0]);
  fileInput.value = "";
});

for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, event => {
    event.preventDefault();
    dropZone.classList.add("dragging");
  });
}
dropZone.addEventListener("dragleave", event => {
  if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove("dragging");
});
dropZone.addEventListener("drop", event => {
  event.preventDefault();
  dropZone.classList.remove("dragging");
  if (event.dataTransfer.files.length !== 1) {
    readSequence++;
    setFile(null);
    setStatus("Drop exactly one Markdown file.", "error");
    return;
  }
  loadFile(event.dataTransfer.files[0]);
});

htmlButton.addEventListener("click", () => {
  if (!currentFile) return;
  const blob = new Blob([createDocument(currentFile, true, true)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${currentFile.name.replace(/\.(md|markdown)$/i, "")}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});

pdfButton.addEventListener("click", () => {
  if (!currentFile) return;
  const file = currentFile;
  const setPrintStatus = (message, state) => {
    if (currentFile === file) setStatus(message, state);
  };
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    setPrintStatus("Could not open the print window. Allow pop-ups and try again.", "error");
    return;
  }

  const printDocument = printWindow.document;
  printDocument.open();
  printDocument.write(createDocument(file, false));
  printDocument.close();

  const link = printDocument.createElement("link");
  link.rel = "stylesheet";
  const stylesheetTimeout = setTimeout(() => {
    link.onload = null;
    link.onerror = null;
    setPrintStatus("The document stylesheet took too long to load. Check your connection and try again.", "error");
  }, 15000);
  link.onload = async () => {
    clearTimeout(stylesheetTimeout);
    const images = await waitForImages(printDocument);
    if (printWindow.closed) return;
    if (images.includes(false)) {
      setPrintStatus("Some images could not load in the print view. Check their paths.", "error");
    } else {
      setPrintStatus(`${file.name} is ready to export.`, "ready");
    }
    try {
      printWindow.focus();
      printWindow.print();
    } catch (error) {
      console.error("Could not open the print dialog:", error);
      setPrintStatus("Could not open the print dialog. Please try again.", "error");
    }
  };
  link.onerror = () => {
    clearTimeout(stylesheetTimeout);
    setPrintStatus("Could not load the document stylesheet. Check your connection and try again.", "error");
  };
  link.href = STYLESHEET_URL;
  printDocument.head.insertBefore(link, printDocument.querySelector("style"));
});

if (!renderer) {
  setStatus("The Markdown library could not load. Check your connection and reload the page.", "error");
}
