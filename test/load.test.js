import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readRecipeText, recipeFileText, cardInput, viewerStyle, pdfName, LoadError, MAX_FILE } from '../public/load.js';
import { pickLanguage, translator, KEYS } from '../public/i18n.js';
import { encodeShare, decodeShare } from '../public/vendor/plated/shared/share.js';

const recipe = { title: 'Apfelkuchen', category: 'desserts', ingredients: { groups: [{ items: [{ amount: '200', unit: 'g', name: 'Butter' }] }] } };

test('a .plated.json file opens with the default category it names', () => {
  const data = readRecipeText(JSON.stringify(recipe), 'a.plated.json');
  assert.equal(data.recipe.title, 'Apfelkuchen');
  assert.deepEqual(data.category, { name: 'Desserts', color: '#b94d7e' });
  assert.equal(readRecipeText(JSON.stringify({ ...recipe, category: 'mine' })).category, null);
});

test('a file with categoryInfo opens with that category, and downloads keep it', () => {
  const text = JSON.stringify({ ...recipe, category: 'mine', categoryInfo: { name: ' Kuchen ', color: '#ABCDEF' } });
  const data = readRecipeText(text);
  assert.deepEqual(data.category, { name: 'Kuchen', color: '#abcdef' });
  assert.deepEqual(readRecipeText(recipeFileText(data)), data);
  assert.deepEqual(readRecipeText(JSON.stringify({ ...recipe, categoryInfo: { name: '' } })).category, { name: 'Desserts', color: '#b94d7e' });
  assert.equal('categoryInfo' in JSON.parse(recipeFileText({ recipe: data.recipe, category: null })), false);
});

test('a recipe from a share link downloads with its category name and colour', async () => {
  const shared = await decodeShare(await encodeShare({ ...recipe, category: 'suppe' }, { name: 'Suppen', color: '#123456' }));
  const file = JSON.parse(recipeFileText(shared));
  assert.equal(file.category, 'suppe');
  assert.deepEqual(file.categoryInfo, { name: 'Suppen', color: '#123456' });
});

test('files that are not recipes are refused with a message key', () => {
  for (const text of ['not json', '[]', '"x"', '{"foo":1}']) {
    assert.throws(() => readRecipeText(text, 'x.json'), (err) => err instanceof LoadError && err.key === 'error.file' && err.vars.name === 'x.json');
  }
  assert.throws(() => readRecipeText(' '.repeat(MAX_FILE + 1)), (err) => err.key === 'error.tooLarge');
});

test('cardInput resolves the shared category for the card renderer', () => {
  const data = readRecipeText(JSON.stringify(recipe));
  const { recipe: r, ctx } = cardInput(data, 'A6', 'en');
  assert.equal(ctx.categories.length, 1);
  assert.equal(ctx.categories[0].id, r.category);
  assert.equal(ctx.categories[0].name, 'Desserts');
  assert.equal(ctx.style.paper, 'A6');
  assert.equal(ctx.style.cardLanguage, 'en');

  const plain = cardInput({ recipe: data.recipe, category: null }, 'A5', 'de');
  assert.equal(plain.recipe.category, '');
  assert.deepEqual(plain.ctx.categories, []);
});

test('viewerStyle keeps the default style and ignores unknown papers and languages', () => {
  const style = viewerStyle('custom', 'fr');
  assert.equal(style.paper, 'A5');
  assert.equal(style.cardLanguage, 'de');
  assert.equal(style.font, 'Absans');
});

test('the PDF is named after the recipe title, without characters file systems reject', () => {
  assert.equal(pdfName({ title: ' Kürbissuppe: scharf / mild ' }, 'Untitled'), 'Kürbissuppe- scharf - mild');
  assert.equal(pdfName({ title: '' }, 'Untitled'), 'Untitled');
});

test('pickLanguage takes the first German or English browser language', () => {
  assert.equal(pickLanguage(['fr-FR', 'de-AT', 'en']), 'de');
  assert.equal(pickLanguage(['en-US', 'de']), 'en');
  assert.equal(pickLanguage(['fr']), 'en');
  assert.equal(pickLanguage([]), 'en');
});

test('both interface languages have the same keys', () => {
  assert.deepEqual([...KEYS.de].sort(), [...KEYS.en].sort());
  assert.equal(translator('de')('error.file', { name: 'x' }), '„x“ ist kein plated-Rezept.');
});
