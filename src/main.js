import '@fontsource-variable/plus-jakarta-sans';
import './styles/index.css';
import { h } from './components/dom.js';
import { topbar, sidebar, tabs, stepper } from './components/navigation.js';
import { createStorage, STORAGE_KEY } from './core/storage.js';
import { notify } from './components/notifications.js';
import { createStore } from './core/state.js';
import { t } from './i18n/index.js';
import { createRouter } from './core/router.js';
import { dashboardModule } from './modules/dashboard/index.js';
import { skillScannerModule } from './modules/skill-scanner/index.js';
import { opportunityMatcherModule } from './modules/opportunity-matcher/index.js';
import { missingOfferFields } from './engines/offer.js';
import { validatePricingInput } from './core/validation.js';
import { offerBuilderModule } from './modules/offer-builder/index.js';
import { pricingModule } from './modules/pricing/index.js';
import { portfolioModule } from './modules/portfolio/index.js';
import { clientFinderModule } from './modules/client-finder/index.js';
import { clientTrackerModule } from './modules/client-tracker/index.js';
import { dataModule } from './modules/data/index.js';

const store = createStore(createStorage());
store.init();

const modules = [
  { key: 'dashboard', ready: true },
  { key: 'skills', mod: skillScannerModule({ store }), ready: true, progress: (p) => p.skills?.skills?.length > 0 },
  { key: 'opportunities', mod: opportunityMatcherModule({ store }), ready: true, progress: (p) => p.opportunities?.suggestions?.length > 0 },
  { key: 'offer', mod: offerBuilderModule({ store }), ready: true, progress: (p) => p.offer && missingOfferFields(p.offer).length === 0 },
  { key: 'pricing', mod: pricingModule({ store }), ready: true, progress: (p) => Boolean(p.pricing) && validatePricingInput(p.pricing).ok },
  { key: 'portfolio', mod: portfolioModule({ store }), ready: true, progress: (p) => p.portfolio?.updatedAt },
  { key: 'finder', mod: clientFinderModule({ store }), ready: true, progress: (p) => p.outreach?.templates?.length > 0 || p.prospects?.length > 0 },
  { key: 'tracker', mod: clientTrackerModule({ store }), ready: true, progress: (p) => p.leads?.length > 0 },
  { key: 'data', mod: dataModule({ store }), ready: true },
];
modules.find((m) => m.key === 'dashboard').mod = dashboardModule({ store, modules });

const routes = Object.fromEntries(modules.map((m) => [m.key, m]));
const app = document.getElementById('app');
let route;

function pageError() {
  return h('div', null, h('h1', null, t('error.title')),
    h('div', { class: 'banner banner--error', role: 'alert' }, t('error.text')),
    h('p', { class: 'row' }, h('a', { class: 'btn btn--primary', href: '#/data' }, t('error.goData')), h('a', { class: 'btn', href: '#/dashboard' }, t('error.goDashboard'))));
}

// Which journey steps already have data (drives ticks in the stepper/sidebar).
function doneMap() {
  const project = store.activeProject();
  return Object.fromEntries(modules.filter((m) => m.progress).map((m) => [m.key, Boolean(project && m.progress(project))]));
}

function render() {
  // Error boundary: a malformed payload in one module must never blank the whole app.
  let page;
  try { page = routes[route].mod.render(render); } catch (err) { console.error(err); page = pageError(); }
  const done = doneMap();
  const main = h('main', { id: 'main', tabindex: '-1' }, page);
  const content = h('div', { class: 'page' }, stepper(route, done), main, h('footer', { class: 'footer' }, t('app.footer')));
  app.replaceChildren(h('div', { class: 'shell' }, topbar(), sidebar(route, done), content, tabs(route)));
  document.title = `${t('nav.' + route)} — ${t('page.suffix')}`;
  // Keep the current step visible in the (horizontally scrollable) mobile stepper.
  const cur = document.querySelector('.steps [aria-current]');
  if (cur) { const box = cur.closest('.steps'); box.scrollLeft = cur.offsetLeft - (box.clientWidth - cur.offsetWidth) / 2; }
}

let first = true;
const router = createRouter(routes, { onChange: (key) => {
  route = key; render();
  // Move focus to the new page only after in-app navigation, so the skip link stays the first tab stop on load.
  if (!first) { window.scrollTo(0, 0); document.getElementById('main')?.focus({ preventScroll: true }); }
  first = false;
} });
router.start();

// Another tab changed our data: reload from storage instead of overwriting it with stale state.
addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY && e.key !== null) return;
  store.init(); render(); notify(t('storage.changedElsewhere'), 'info');
});
