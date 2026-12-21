// Recipe mode: the recipe as a responsive page for reading on any screen. It uses the same
// selection rules as the card (filled* in model.js), so both modes show the same content.
// All recipe text goes in through textContent.

import {
  filledIngredientGroups, filledSteps, filledStages, stepNumbers, recipeTitle,
} from './vendor/plated/shared/model.js';
import { formatAmount } from './vendor/plated/shared/units.js';
import { heatModeSvg, STAGE_ICONS, formatDuration, formatTemp } from './vendor/plated/shared/baking.js';
import { cardStrings, formatCardDate } from './vendor/plated/shared/i18n.js';
import { textOn } from './vendor/plated/shared/colors.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Only called with plated's built-in icon markup, never with recipe text.
function icon(inner) {
  const wrap = document.createElement('span');
  wrap.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
  return wrap.firstChild;
}

const label = (text) => text.replace(/:\s*$/, '');

function meta(recipe, words, lang) {
  const parts = [];
  const amount = recipe.portions.amount.trim();
  const portionLabel = recipe.portions.label.trim();
  if (amount || portionLabel) parts.push([amount, portionLabel || (amount ? (amount === '1' ? words.portion : words.portions) : '')].filter(Boolean).join(' '));
  if (recipe.owner) parts.push(recipe.owner);
  const date = formatCardDate(recipe.created, lang);
  if (date) parts.push(date);
  if (!parts.length) return null;
  const line = el('p', 'r-meta');
  parts.forEach((text, i) => {
    if (i) line.append(el('span', 'dot', '·'));
    line.append(el('span', '', text));
  });
  return line;
}

function stages(recipe, words) {
  const list = filledStages(recipe);
  if (!list.length) return null;
  const box = el('ol', `r-stages${list.length > 1 ? ' many' : ''}`);
  for (const stage of list) {
    const row = el('li', 'r-stage');
    const value = (svg, text, extra = '') => {
      const v = el('span', `v${extra}`);
      v.append(icon(svg));
      if (text) v.append(el('span', '', text));
      row.append(v);
    };
    value(heatModeSvg(stage.mode), words.modes[stage.mode] || '', ' mode');
    const temp = formatTemp(stage);
    if (temp) value(STAGE_ICONS.temp, temp);
    const time = formatDuration(stage);
    if (time) value(STAGE_ICONS.time, time);
    if (words.racks[stage.rack]) value(STAGE_ICONS.rack, words.racks[stage.rack]);
    if (stage.preheat) value(STAGE_ICONS.preheat, words.preheat);
    if (stage.note.trim()) row.append(el('span', 'note', stage.note.trim()));
    box.append(row);
  }
  return box;
}

function ingredients(recipe, words) {
  const groups = filledIngredientGroups(recipe);
  if (!groups.length) return null;
  const section = el('section', 'r-ingredients');
  section.append(el('h2', '', label(words.ingredients)));
  for (const group of groups) {
    if (group.title) section.append(el('h3', '', group.title));
    if (recipe.ingredients.mode === 'list') {
      const list = el('ul', 'r-bullets');
      for (const item of group.items) list.append(el('li', '', [formatAmount(item), item.name.trim()].filter(Boolean).join(' ')));
      section.append(list);
    } else {
      const table = el('table', 'r-table');
      const body = el('tbody');
      for (const item of group.items) {
        const row = el('tr');
        row.append(el('td', 'amt', formatAmount(item)), el('td', 'name', item.name.trim()));
        body.append(row);
      }
      table.append(body);
      section.append(table);
    }
  }
  return section;
}

function steps(recipe, words) {
  const list = filledSteps(recipe);
  if (!list.length) return null;
  const section = el('section', 'r-steps');
  section.append(el('h2', '', label(words.steps)));
  const numbers = stepNumbers(list);
  let ol = null;
  list.forEach((step, i) => {
    if (step.heading) {
      section.append(el('h3', '', step.text.trim()));
      ol = null;
      return;
    }
    if (!ol) {
      ol = el('ol', 'r-steplist');
      section.append(ol);
    }
    const li = el('li', '', step.text.trim());
    li.value = numbers[i];
    li.dataset.n = `${numbers[i]}.`;
    ol.append(li);
  });
  return section;
}

function notes(recipe, words) {
  const paragraphs = recipe.notes.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!paragraphs.length) return null;
  const section = el('section', 'r-notes');
  section.append(el('h2', '', label(words.notes)));
  for (const text of paragraphs) section.append(el('p', '', text));
  return section;
}

export function buildRecipeView({ recipe, category }, lang, untitled) {
  const words = cardStrings(lang);
  const article = el('article', 'recipe');
  article.lang = lang;
  const head = el('header', 'r-head');
  if (category) {
    const tag = el('span', 'r-tag', category.name);
    if (category.color) {
      tag.style.setProperty('--tag-bg', category.color);
      tag.style.setProperty('--tag-fg', textOn(category.color));
    }
    head.append(tag);
  }
  head.append(el('h1', 'r-title', recipeTitle(recipe, untitled)));
  const line = meta(recipe, words, lang);
  if (line) head.append(line);
  const oven = stages(recipe, words);
  if (oven) head.append(oven);
  article.append(head);

  const body = el('div', 'r-body');
  for (const part of [ingredients(recipe, words), steps(recipe, words)]) if (part) body.append(part);
  article.append(body);
  const tips = notes(recipe, words);
  if (tips) article.append(tips);
  return article;
}
