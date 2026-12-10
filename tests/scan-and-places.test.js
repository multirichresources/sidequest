// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { SERVICE_CATALOGUE, MAP_PLACES, GENERIC_MAP_PLACES } from '../src/data/service-catalogue.js';
import { scanReveal } from '../src/components/scan-reveal.js';

describe('Google Maps place words', () => {
  it('every catalogue service has 3–5 place words; generic list exists', () => {
    for (const s of SERVICE_CATALOGUE) expect(MAP_PLACES[s.id]?.length, s.id).toBeGreaterThanOrEqual(3);
    expect(Object.keys(MAP_PLACES).sort()).toEqual(SERVICE_CATALOGUE.map((s) => s.id).sort());
    expect(GENERIC_MAP_PLACES.length).toBeGreaterThanOrEqual(3);
  });
  it('place words are search words only: no price, demand or income claims', () => {
    const all = [...Object.values(MAP_PLACES).flat(), ...GENERIC_MAP_PLACES].join(' | ').toLowerCase();
    expect(all).not.toMatch(/rm\s?\d|harga|permintaan|tinggi|ramai|pasti|untung|pendapatan|demand|\d/);
  });
});

describe('scanReveal', () => {
  afterEach(() => vi.useRealTimers());
  const result = () => { const d = document.createElement('div'); d.innerHTML = '<h2>Profil</h2><p class="r">hasil</p>'; return d; };
  it('shows a live "scanning" status with the user\'s own items, then the result after the duration', () => {
    vi.useFakeTimers();
    const host = scanReveal(result(), { items: ['Excel', 'Penulisan'], phrases: ['A…', 'B…'], duration: 2000 });
    document.body.append(host);
    expect(host.querySelector('[role=status]')).not.toBeNull();
    expect(host.querySelector('.r')).toBeNull();
    vi.advanceTimersByTime(1100); expect(host.querySelector('.scan__item').textContent).toBe('Penulisan'); expect(host.querySelector('.scan__phrase').textContent).toBe('B…');
    vi.advanceTimersByTime(1000); expect(host.querySelector('.r')).not.toBeNull(); expect(host.querySelector('.scan')).toBeNull();
    expect(document.activeElement.tagName).toBe('H2');
    host.remove();
  });
  it('the skip button shows the result at once and later timers do nothing', () => {
    vi.useFakeTimers(); const done = vi.fn();
    const host = scanReveal(result(), { items: ['X'], duration: 2400, onDone: done });
    host.querySelector('.scan__skip').click();
    expect(host.querySelector('.r')).not.toBeNull(); vi.advanceTimersByTime(5000); expect(done).toHaveBeenCalledTimes(1);
  });
});
