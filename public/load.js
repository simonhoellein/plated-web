// Getting a recipe into the viewer and preparing what the card renderer needs. No DOM here,
// so the tests can run it in Node.

import { normalizeRecipe, DEFAULT_CATEGORIES, recipeFileName, recipeTitle, safeFileName } from './vendor/plated/shared/model.js';
import { DEFAULT_STYLE, normalizeStyle, CARD_LANGUAGES } from './vendor/plated/shared/style.js';
import { CARD_PAPERS } from './vendor/plated/shared/paper.js';

export const MAX_FILE = 1_000_000;
export const PAPERS = CARD_PAPERS.filter((p) => p !== 'custom');
// Stands in for the category id when the category came with a share link.
const SHARED_CATEGORY = '__shared';

export class LoadError extends Error {
  constructor(key, vars) {
    super(key);
    this.key = key;
    this.vars = vars;
  }
}

const isColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

// The category name and colour a file brings along (plated's "Export as plated file"), or null.
function fileCategory(info) {
  if (!info || typeof info !== 'object') return null;
  const name = String(info.name ?? '').slice(0, 60).trim();
  return name ? { name, color: isColor(info.color) ? info.color.toLowerCase() : '' } : null;
}

// The text of a .plated.json file -> { recipe, category }. Exported files carry the category
// name and colour in categoryInfo; files from a library only have the id, so the name and colour
// come from plated's default categories when the id is one of them.
export function readRecipeText(text, name = '') {
  if (text.length > MAX_FILE) throw new LoadError('error.tooLarge');
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new LoadError('error.file', { name });
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !('title' in raw || 'ingredients' in raw || 'steps' in raw)) {
    throw new LoadError('error.file', { name });
  }
  const recipe = normalizeRecipe(raw);
  const known = DEFAULT_CATEGORIES.find((c) => c.id === recipe.category);
  return { recipe, category: fileCategory(raw.categoryInfo) || (known ? { name: known.name, color: known.color } : null) };
}

// The text of the downloaded .plated.json file, in the format of plated's export: the recipe plus
// categoryInfo, so importing it into plated keeps the category.
export function recipeFileText({ recipe, category }) {
  const out = normalizeRecipe(recipe);
  const info = fileCategory(category);
  if (info) out.categoryInfo = info;
  return `${JSON.stringify(out, null, 2)}\n`;
}

// The default plated style with the chosen paper and the card language of the reader.
export function viewerStyle(paper, lang) {
  return normalizeStyle({
    ...DEFAULT_STYLE,
    paper: PAPERS.includes(paper) ? paper : DEFAULT_STYLE.paper,
    cardLanguage: CARD_LANGUAGES.includes(lang) ? lang : DEFAULT_STYLE.cardLanguage,
  });
}

// What renderRecipe() takes: the recipe and a category list that resolves its category.
export function cardInput({ recipe, category }, paper, lang) {
  const style = viewerStyle(paper, lang);
  if (!category) return { recipe: { ...recipe, category: '' }, ctx: { style, categories: [], author: '' } };
  return {
    recipe: { ...recipe, category: SHARED_CATEGORY },
    ctx: { style, categories: [{ id: SHARED_CATEGORY, name: category.name, color: category.color }], author: '' },
  };
}

export function downloadName(recipe) {
  return recipeFileName(recipe);
}

// Browsers suggest the page title as the name of a PDF saved from the print dialog, so the
// viewer sets the title to this while printing.
export function pdfName(recipe, fallback) {
  return safeFileName(recipeTitle(recipe), fallback);
}
