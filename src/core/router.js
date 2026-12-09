// Minimal hash router (works on GitHub Pages without server rewrites).
export function createRouter(routes, { onChange, fallback = 'dashboard' } = {}) {
  const current = () => {
    const key = (location.hash || '').replace(/^#\/?/, '') || fallback;
    return routes[key] ? key : fallback;
  };
  const handle = () => onChange(current());
  return {
    start() { addEventListener('hashchange', handle); handle(); },
    go(key) { location.hash = '#/' + key; },
    current,
  };
}
