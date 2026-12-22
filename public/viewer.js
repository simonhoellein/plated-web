// The viewer: loads a recipe from the link or a file and shows it in recipe or print mode.
// Nothing leaves the browser. The recipe lives in the URL fragment, which browsers never send
// to the server.

import { decodeShare, encodeShare } from './vendor/plated/shared/share.js';
import { recipeTitle } from './vendor/plated/shared/model.js';
import { renderSheets } from './vendor/plated/renderer/lib/render.js';
import { pageSize } from './vendor/plated/shared/paper.js';
import { pickLanguage, translator } from './i18n.js';
import { readRecipeText, recipeFileText, cardInput, downloadName, pdfName, LoadError, PAPERS, MAX_FILE } from './load.js';
import { buildRecipeView } from './recipe-view.js';

const lang = pickLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
const t = translator(lang);
const $ = (id) => document.getElementById(id);
const pageSheet = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, pageSheet];

const state = {
  data: null,
  mode: new URLSearchParams(location.search).get('mode') === 'print' ? 'print' : 'recipe',
  paper: 'A5',
  // The fragment the viewer wrote itself, so its own hashchange does not reload.
  ownHash: '',
  renderId: 0,
};

function translatePage() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-label]')) node.setAttribute('aria-label', t(node.dataset.i18nLabel));
  for (const node of document.querySelectorAll('[data-i18n-title]')) node.title = t(node.dataset.i18nTitle);
  const paper = $('paper');
  for (const name of PAPERS) paper.append(new Option(name === 'HalfLetter' ? 'Half Letter' : name, name));
  paper.value = state.paper;
}

let toastTimer = null;
function toast(text) {
  const node = $('toast');
  node.textContent = text;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 2600);
}

function show(view) {
  for (const id of ['empty', 'error', 'recipe-view', 'print-view']) $(id).hidden = id !== view;
  const loaded = view === 'recipe-view' || view === 'print-view';
  for (const node of document.querySelectorAll('.needs-recipe')) node.hidden = !loaded;
  for (const node of document.querySelectorAll('.print-only')) node.hidden = view !== 'print-view';
  document.body.dataset.view = view;
}

function showError(err) {
  state.data = null;
  document.title = 'plated';
  $('error-text').textContent = err instanceof LoadError ? t(err.key, err.vars) : t('error.link');
  show('error');
}

function setModeButtons() {
  for (const btn of document.querySelectorAll('[data-mode]')) btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.mode));
  const url = new URL(location.href);
  if (state.mode === 'print') url.searchParams.set('mode', 'print');
  else url.searchParams.delete('mode');
  history.replaceState(null, '', url);
}

async function renderPrint() {
  const id = ++state.renderId;
  const { recipe, ctx } = cardInput(state.data, state.paper, lang);
  const host = $('measure');
  const result = await renderSheets([recipe], ctx, {}, host);
  if (id !== state.renderId) return;
  const page = pageSize(ctx.style);
  // A constructed sheet rather than a <style> element, so the CSP can forbid inline styles.
  pageSheet.replaceSync(`@page { size: ${page.w}mm ${page.h}mm; margin: 0; }`);
  const sheets = $('sheets');
  sheets.replaceChildren(...result.sheets);
  fitSheets();
}

// On screen the cards shrink to the window width; on paper they keep their real size.
function fitSheets() {
  const sheets = $('sheets');
  const first = sheets.firstElementChild;
  if (!first) return;
  const available = sheets.parentElement.clientWidth - 32;
  const zoom = Math.min(1, available / first.offsetWidth);
  sheets.style.setProperty('--zoom', String(Math.max(zoom, 0.2)));
}

async function render() {
  if (!state.data) return;
  document.title = `${recipeTitle(state.data.recipe, t('untitled'))} · plated`;
  setModeButtons();
  if (state.mode === 'print') {
    show('print-view');
    await renderPrint();
  } else {
    pageSheet.replaceSync('');
    $('recipe-view').replaceChildren(buildRecipeView(state.data, lang, t('untitled')));
    show('recipe-view');
  }
}

async function loadFromHash() {
  const hash = location.hash.replace(/^#/, '');
  if (hash === state.ownHash && state.data) return;
  if (!hash) {
    state.data = null;
    document.title = 'plated';
    show('empty');
    return;
  }
  try {
    state.data = await decodeShare(hash);
    state.ownHash = hash;
    await render();
  } catch (err) {
    showError(err);
  }
}

async function openFile(file) {
  if (!file) return;
  try {
    if (file.size > MAX_FILE) throw new LoadError('error.tooLarge');
    state.data = readRecipeText(await file.text(), file.name);
    // The link in the address bar now shows this recipe too, so it can be shared or reloaded.
    state.ownHash = await encodeShare(state.data.recipe, state.data.category);
    history.replaceState(null, '', `#${state.ownHash}`);
    await render();
  } catch (err) {
    showError(err);
  }
}

function download() {
  if (!state.data) return;
  const blob = new Blob([recipeFileText(state.data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = downloadName(state.data.recipe);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Exports what is on screen (the cards or the reading view) through the browser's print dialog.
// A PDF made in JavaScript could not embed the fonts under this CSP and would only hold images.
function exportPdf() {
  if (!state.data) return;
  const title = document.title;
  document.title = pdfName(state.data.recipe, t('untitled'));
  window.addEventListener('afterprint', () => { document.title = title; }, { once: true });
  toast(t('pdf.hint'));
  // Lets the toast paint before print() blocks the page.
  setTimeout(() => window.print(), 50);
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href);
    toast(t('copied'));
  } catch {
    toast(t('copyFailed'));
  }
}

function initDrop() {
  let depth = 0;
  const overlay = $('drop');
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  window.addEventListener('dragenter', (e) => {
    if (!hasFiles(e)) return;
    depth += 1;
    overlay.hidden = false;
  });
  window.addEventListener('dragleave', () => {
    depth = Math.max(depth - 1, 0);
    if (!depth) overlay.hidden = true;
  });
  window.addEventListener('dragover', (e) => {
    if (hasFiles(e)) e.preventDefault();
  });
  window.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    overlay.hidden = true;
    openFile(e.dataTransfer.files[0]);
  });
}

function init() {
  translatePage();
  for (const btn of document.querySelectorAll('[data-mode]')) {
    btn.addEventListener('click', () => {
      if (state.mode === btn.dataset.mode) return;
      state.mode = btn.dataset.mode;
      render();
    });
  }
  $('paper').addEventListener('change', (e) => {
    state.paper = e.target.value;
    render();
  });
  $('btn-print').addEventListener('click', () => window.print());
  $('btn-pdf').addEventListener('click', exportPdf);
  $('btn-download').addEventListener('click', download);
  $('btn-copy').addEventListener('click', copyLink);
  const actions = $('actions');
  const closeMenu = () => { if (actions.matches(':popover-open')) actions.hidePopover(); };
  actions.addEventListener('click', (e) => { if (e.target.closest('button')) closeMenu(); });
  for (const input of document.querySelectorAll('.file-input')) {
    input.addEventListener('change', (e) => {
      closeMenu();
      openFile(e.target.files[0]);
      e.target.value = '';
    });
  }
  window.addEventListener('hashchange', loadFromHash);
  window.addEventListener('resize', fitSheets);
  initDrop();
  loadFromHash();
}

init();
