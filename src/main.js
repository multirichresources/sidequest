import './styles/index.css';
import { h } from './components/dom.js';
import { navigation } from './components/navigation.js';
import { createStorage } from './core/storage.js';
import { createStore } from './core/state.js';
import { createRouter } from './core/router.js';
import { dashboardModule } from './modules/dashboard/index.js';
import skillScanner from './modules/skill-scanner/index.js';
import matcher from './modules/opportunity-matcher/index.js';
import offer from './modules/offer-builder/index.js';
import pricing from './modules/pricing/index.js';
import portfolio from './modules/portfolio/index.js';
import finder from './modules/client-finder/index.js';
import tracker from './modules/client-tracker/index.js';

const store = createStore(createStorage());
store.init();

const modules = [
  { key: 'dashboard', label: 'Dashboard', ready: true },
  { key: 'skills', label: 'Skills', mod: skillScanner, progress: (p) => p.skills },
  { key: 'opportunities', label: 'Ideas', mod: matcher, progress: (p) => p.opportunities },
  { key: 'offer', label: 'Offer', mod: offer, progress: (p) => p.offer },
  { key: 'pricing', label: 'Pricing', mod: pricing, progress: (p) => p.pricing },
  { key: 'portfolio', label: 'Portfolio', mod: portfolio, progress: (p) => p.portfolio },
  { key: 'finder', label: 'Find clients', mod: finder },
  { key: 'tracker', label: 'Tracker', mod: tracker, progress: (p) => p.leads?.length },
];
modules.find((m) => m.key === 'dashboard').mod = dashboardModule({ store, modules });

const routes = Object.fromEntries(modules.map((m) => [m.key, m]));
const app = document.getElementById('app');
let route;

function render() {
  const main = h('main', { id: 'main', tabindex: '-1' }, routes[route].mod.render(render));
  const header = h('header', { class: 'topbar' }, h('span', { class: 'brand' }, 'SIDEQUEST'), h('span', { class: 'tagline' }, 'From Existing Skills to Your First Paying Customer'));
  app.replaceChildren(header, navigation(modules.map((m) => ({ ...m, ready: m.ready ?? false })), route), main);
}

const router = createRouter(routes, { onChange: (key) => { route = key; render(); document.getElementById('main')?.focus(); } });
router.start();
