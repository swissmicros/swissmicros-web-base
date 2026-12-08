// SPDX-License-Identifier: MIT
// Copyright © 2026 SwissMicros GmbH
// The footer of a SwissMicros web app: the copyright line with the app's name and version, then the links.
import { t } from './i18n.js';

export interface FooterOptions {
  /** The app's name. */
  name: string;
  /** A version or a release date, shown as given. */
  version?: string;
  /** A copyright holder shown before SwissMicros, for an app that SwissMicros publishes but does not own. */
  holder?: string;
  /** The "Source & licence" link; none when absent. */
  sourceHref?: string;
  /** Default the current year (tests and screenshots pin it). */
  year?: number;
}

const SEP = ' · ';

/** Builds the footer, not inserted: the app places it. Call configureI18n first. */
export function createFooter(o: FooterOptions, doc: Document = document): HTMLElement {
  const footer = doc.createElement('footer');
  footer.className = 'site-footer';
  footer.setAttribute('aria-label', t('footer.label'));
  const p1 = doc.createElement('p');
  const holder = o.holder ? `${o.holder}, ` : '';
  const year = o.year ?? new Date().getFullYear();
  p1.textContent = `© ${year} ${holder}SwissMicros${SEP}${o.name}${o.version ? SEP + o.version : ''}`;
  const p2 = doc.createElement('p');
  const link = (text: string, href: string) => {
    const a = doc.createElement('a');
    a.href = href;
    a.textContent = text;
    return a;
  };
  p2.append(link('swissmicros.com', 'https://www.swissmicros.com/'));
  if (o.sourceHref) p2.append(SEP, link(t('footer.source'), o.sourceHref));
  footer.append(p1, p2);
  return footer;
}
