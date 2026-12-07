// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The demo page's own strings, passed to configureI18n({ strings }); the base's own stay in i18n/.
import type { Catalogues } from '../src/index.js';

export const DEMO_STRINGS: Catalogues = {
  en: {
    'demo.home': 'Home', 'demo.docs': 'Docs', 'demo.action': 'Action',
    'demo.title': 'The shared look', 'demo.text': 'A header with the logo, the language and the theme switch; a footer; buttons and fields in the base\'s tokens.',
    'demo.notes': 'Notes', 'demo.name': 'Name', 'demo.primary': 'Save', 'demo.small': 'Small',
  },
  de: {
    'demo.home': 'Start', 'demo.docs': 'Doku', 'demo.action': 'Aktion',
    'demo.title': 'Das gemeinsame Aussehen', 'demo.text': 'Eine Kopfzeile mit Logo, Sprach- und Designwahl; eine Fusszeile; Schaltflächen und Felder in den Farben der Basis.',
    'demo.notes': 'Notizen', 'demo.name': 'Name', 'demo.primary': 'Speichern', 'demo.small': 'Klein',
  },
  fr: {
    'demo.home': 'Accueil', 'demo.docs': 'Docs', 'demo.action': 'Action',
    'demo.title': 'L\'apparence commune', 'demo.text': 'Un en-tête avec le logo, le choix de la langue et du thème; un pied de page; des boutons et des champs aux couleurs de la base.',
    'demo.notes': 'Notes', 'demo.name': 'Nom', 'demo.primary': 'Enregistrer', 'demo.small': 'Petit',
  },
};
