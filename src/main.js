import './styles/index.css';
import { h } from './components/dom.js';
import { navigation } from './components/navigation.js';
import { createStorage } from './core/storage.js';
import { createStore } from './core/state.js';
import { t } from './i18n/index.js';
import { createRouter } from './core/router.js';
import { dashboardModule } from './modules/dashboard/index.js';
import { skillScannerModule } from './modules/skill-scanner/index.js';
import { opportunityMatcherModule } from './modules/opportunity-matcher/index.js';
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
  { key: 'offer', mod: offerBuilderModule({ store }), ready: true, progress: (p) => p.offer?.updatedAt },
  { key: 'pricing', mod: pricingModule({ store }), ready: true, progress: (p) => p.pricing },
  { key: 'portfolio', mod: portfolioModule({ store }), ready: true, progress: (p) => p.portfolio?.updatedAt },
  { key: 'finder', mod: clientFinderModule({ store }), ready: true, progress: (p) => p.outreach?.templates?.length > 0 },
  { key: 'tracker', mod: clientTrackerModule({ store }), ready: true, progress: (p) => p.leads?.length > 0 },
  { key: 'data', mod: dataModule({ store }), ready: true },
];
modules.find((m) => m.key === 'dashboard').mod = dashboardModule({ store, modules });

const routes = Object.fromEntries(modules.map((m) => [m.key, m]));
const app = document.getElementById('app');
let route;

function render() {
  const main = h('main', { id: 'main', tabindex: '-1' }, routes[route].mod.render(render));
  const header = h('header', { class: 'topbar' }, h('span', { class: 'brand' }, 'SIDEQUEST'), h('span', { class: 'tagline' }, t('app.tagline')));
  app.replaceChildren(header, navigation(modules.map((m) => ({ key: m.key, ready: m.ready ?? false })), route), main);
}

let first = true;
const router = createRouter(routes, { onChange: (key) => {
  route = key; render();
  // Move focus to the new page only after in-app navigation, so the skip link stays the first tab stop on load.
  if (!first) document.getElementById('main')?.focus();
  first = false;
} });
router.start();
