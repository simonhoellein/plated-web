// Getting a recipe into the viewer and preparing what the card renderer needs. No DOM here,
// so the tests can run it in Node.

import { normalizeRecipe, DEFAULT_CATEGORIES, recipeFileName } from './vendor/plated/shared/model.js';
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

// The text of a .plated.json file -> { recipe, category }. A file carries only the category id,
// so the name and colour come from plated's default categories when the id is one of them.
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
  return { recipe, category: known ? { name: known.name, color: known.color } : null };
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
