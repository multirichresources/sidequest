import { h } from './dom.js';
import { icon } from './icons.js';
import { logo } from './logo.js';
import { t } from '../i18n/index.js';

// The 7 journey steps in order; "dashboard" and "data" sit outside the journey.
export const JOURNEY = ['skills', 'opportunities', 'offer', 'pricing', 'portfolio', 'finder', 'tracker'];
const GROUPS = [
  { id: 'home', icon: 'home', routes: ['dashboard'], to: 'dashboard' },
  { id: 'plan', icon: 'ideas', routes: ['skills', 'opportunities', 'offer', 'pricing', 'portfolio'], to: 'skills' },
  { id: 'clients', icon: 'finder', routes: ['finder', 'tracker'], to: 'finder' },
  { id: 'data', icon: 'data', routes: ['data'], to: 'data' },
];

export const topbar = () => h('header', { class: 'topbar' }, logo(), h('span', { class: 'tagline' }, t('app.tagline')));

// Mobile: 4-tab bottom bar. Each tab opens the current route if it is in the group, else the group's first page.
export function tabs(route) {
  return h('nav', { class: 'tabs', 'aria-label': t('nav.main') }, h('ul', null, GROUPS.map((g) => {
    const active = g.routes.includes(route);
    return h('li', null, h('a', { href: `#/${active ? route : g.to}`, 'aria-current': active ? 'page' : null }, icon(g.icon, 22), h('span', null, t('tab.' + g.id))));
  })));
}

// Mobile: journey stepper (only on journey pages) with done ticks.
export function stepper(route, done) {
  if (!JOURNEY.includes(route)) return null;
  return h('nav', { class: 'steps', 'aria-label': t('nav.steps') }, h('ol', null, JOURNEY.map((key, i) =>
    h('li', null, h('a', { href: `#/${key}`, 'aria-current': key === route ? 'step' : null, class: done[key] ? 'step-done' : '' },
      h('span', { class: 'step-num', 'aria-hidden': 'true' }, done[key] ? icon('check', 14) : String(i + 1)),
      h('span', null, t('nav.' + key)), done[key] ? h('span', { class: 'sr-only' }, ` (${t('common.done')})`) : null)))));
}

// Desktop: sidebar listing every page; journey steps are numbered with a done tick.
export function sidebar(route, done) {
  const link = (key, ic, extra) => h('li', null, h('a', { href: `#/${key}`, 'aria-current': key === route ? 'page' : null },
    icon(ic, 20), h('span', null, t('nav.' + key)), extra));
  const tick = (key) => (done[key] ? h('span', { class: 'side-check' }, icon('check', 16), h('span', { class: 'sr-only' }, ` (${t('common.done')})`)) : null);
  return h('nav', { class: 'sidebar', 'aria-label': t('nav.sidebar') }, logo(),
    h('ul', null, link('dashboard', 'home')),
    h('h2', null, t('nav.group.journey')),
    h('ul', null, JOURNEY.map((key) => link(key, key === 'opportunities' ? 'ideas' : key, tick(key)))),
    h('h2', null, t('nav.group.more')),
    h('ul', null, link('data', 'data')), h('p', { class: 'side-foot' }, t('app.sidebarFoot')));
}
