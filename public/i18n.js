// Interface texts of the viewer. The words on the recipe itself come from plated's CARD_STRINGS.

export const LANGUAGES = ['de', 'en'];

const STRINGS = {
  de: {
    'mode.label': 'Ansicht',
    'more': 'Mehr',
    'untitled': 'Ohne Titel',
    'mode.recipe': 'Rezept',
    'mode.print': 'Druck',
    'paper': 'Papier',
    'print': 'Drucken',
    'open': 'Datei öffnen',
    'download': 'Herunterladen',
    'pdf': 'PDF',
    'pdf.title': 'Als PDF speichern',
    'pdf.hint': 'Wähle „Als PDF speichern“ als Drucker.',
    'copyLink': 'Link kopieren',
    'copied': 'Link kopiert',
    'copyFailed': 'Kopieren nicht möglich. Kopiere die Adresse aus der Adresszeile.',
    'empty.title': 'Ein plated-Rezept ansehen',
    'empty.text': 'Öffne einen geteilten Link aus plated oder wähle eine .plated.json-Datei. Du kannst sie auch hierher ziehen.',
    'empty.privacy': 'Das Rezept bleibt in deinem Browser und wird nicht hochgeladen.',
    'empty.app': 'Rezepte schreiben und drucken mit plated',
    'error.title': 'Das Rezept lässt sich nicht öffnen',
    'error.link': 'Der Link ist unvollständig oder beschädigt. Manche Messenger kürzen lange Links. Bitte um die .plated.json-Datei.',
    'error.file': '„{name}“ ist kein plated-Rezept.',
    'error.tooLarge': 'Das Rezept ist zu groß.',
    'drop': 'Loslassen zum Öffnen',
    'print.hint': 'Drucke mit 100 % Skalierung und ohne Ränder, damit die Karte genau aufs Papier passt.',
  },
  en: {
    'mode.label': 'View',
    'more': 'More',
    'untitled': 'Untitled',
    'mode.recipe': 'Recipe',
    'mode.print': 'Print',
    'paper': 'Paper',
    'print': 'Print',
    'open': 'Open file',
    'download': 'Download',
    'pdf': 'PDF',
    'pdf.title': 'Save as PDF',
    'pdf.hint': 'Choose "Save as PDF" as the printer.',
    'copyLink': 'Copy link',
    'copied': 'Link copied',
    'copyFailed': 'Could not copy. Copy the address from the address bar.',
    'empty.title': 'View a plated recipe',
    'empty.text': 'Open a link shared from plated, or choose a .plated.json file. You can also drop it here.',
    'empty.privacy': 'The recipe stays in your browser and is not uploaded.',
    'empty.app': 'Write and print recipes with plated',
    'error.title': 'This recipe cannot be opened',
    'error.link': 'The link is incomplete or damaged. Some messengers cut long links off. Ask for the .plated.json file instead.',
    'error.file': '"{name}" is not a plated recipe.',
    'error.tooLarge': 'The recipe is too large.',
    'drop': 'Drop to open',
    'print.hint': 'Print at 100 % scale without margins so the card fits the paper exactly.',
  },
};

// The first German or English entry of the browser's languages, English otherwise.
export function pickLanguage(languages = []) {
  for (const tag of languages) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (LANGUAGES.includes(base)) return base;
  }
  return 'en';
}

export function translator(lang) {
  const table = STRINGS[lang] || STRINGS.en;
  return (key, vars = {}) => String(table[key] ?? STRINGS.en[key] ?? key)
    .replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}

export const KEYS = { de: Object.keys(STRINGS.de), en: Object.keys(STRINGS.en) };
