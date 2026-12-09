// A rich, valid snapshot so every page renders real content in a11y/layout checks.
export const RICH = { schemaVersion: 1, activeProfileId: 'pf', activeProjectId: 'pj', lastBackupAt: null, profiles: [{ id: 'pf', name: 'Aisyah' }], projects: [{ id: 'pj', profileId: 'pf', name: 'Ujian', notes: 'nota',
  skills: { skills: [{ id: 's1', name: 'Excel', categoryId: 'administrative', customCategory: '', proficiency: 4, experienceYears: 3, evidenceStatus: 'self-reported', evidenceNote: '' }, { id: 's2', name: 'Tuisyen matematik', categoryId: 'custom', customCategory: 'Mengajar', proficiency: 3, experienceYears: 1, evidenceStatus: 'evidence-provided', evidenceNote: 'rujukan' }], equipment: ['komputer'], hoursPerWeek: 8, workMode: 'online', startingCapital: 0 },
  opportunities: { generatedAt: 'x', insufficient: false, missing: [], suggestions: [{ id: 'o1', source: 'engine', serviceId: 'spreadsheet-reports', title: 'Penyediaan hamparan & laporan', description: '', reasons: [{ key: 'reason.skill', params: { skill: 'Excel', level: 4 } }], assumptions: ['demandUnverified'], confidence: 'high', score: 90, notes: '', edited: false, selected: true }] },
  offer: { serviceName: 'Hamparan', customer: 'peniaga kecil', problem: 'Rekod bersepah', scope: 'Susun data', deliverables: ['Fail Excel'], turnaround: '3 hari', exclusions: [], requirements: [], description: 'Penerangan', updatedAt: 'x' },
  pricing: { hoursPerJob: 2, hourlyRate: 30, jobsPerMonth: 10, targetMarginPct: 20, chosenPrice: 4, expenses: [{ id: 'e1', name: 'Canva', amount: 50, kind: 'monthly' }] },
  portfolio: { displayName: 'Aisyah', headline: 'Penyedia hamparan', summary: '', contact: '', skillIds: ['s1'], includeOffer: true, sample: { title: 'Kedai rekaan', brief: 'Senario', approach: '' }, realWork: [{ id: 'r1', title: 'Kerja A', description: 'Butiran', consent: true }], updatedAt: 'x' },
  outreach: null, leads: [{ id: 'l1', name: 'Ali', contact: '', channel: 'WhatsApp', status: 'contacted', notes: 'nota', nextAction: 'Hantar', nextActionDate: '2020-01-01', createdAt: 'x', updatedAt: 'x', closedAt: null, history: [] }] }] };
export const PAGES = ['dashboard', 'skills', 'opportunities', 'offer', 'pricing', 'portfolio', 'finder', 'tracker', 'data'];

// Same data with long unbroken strings in every user-visible text field.
const L = (n) => n + 'x'.repeat(70);
export const LONG = JSON.parse(JSON.stringify(RICH, (k, v) => (typeof v === 'string' && ['name', 'notes', 'contact', 'channel', 'nextAction', 'title', 'headline', 'summary', 'serviceName', 'customer', 'problem', 'scope', 'turnaround', 'description', 'displayName', 'brief'].includes(k) ? L(v.slice(0, 3)) : v)));

// DEMO data for design previews/screenshots only (never shipped to users): richer, so charts have something to show.
const sk = (id, name, categoryId, proficiency, years, ev = 'self-reported', note = '', customCategory = '') => ({ id, name, categoryId, customCategory, proficiency, experienceYears: years, evidenceStatus: ev, evidenceNote: note, rated: true });
export const DEMO = JSON.parse(JSON.stringify(RICH));
DEMO.projects[0].name = 'Servis spreadsheet untuk kedai kecil';
DEMO.projects[0].pricing.chosenPrice = '';
DEMO.projects[0].skills = { skills: [sk('d1', 'Excel', 'administrative', 5, 6, 'evidence-provided', 'Templat laporan jualan sendiri'), sk('d2', 'Laporan', 'administrative', 4, 4), sk('d3', 'Canva', 'creative', 3, 2), sk('d4', 'Fotografi', 'creative', 2, 1), sk('d5', 'Tuisyen matematik', 'education', 4, 3), sk('d6', 'Presentation', 'communication', 3, 5), sk('d7', 'Automasi spreadsheet', 'technical', 3, 1)],
  equipment: ['komputer', 'telefon'], hoursPerWeek: 8, workMode: 'online', startingCapital: 150 };
DEMO.projects[0].leads = [['Kedai Runcit Ali', 'contacted'], ['Butik Aira', 'replied'], ['Bakery Hana', 'interested'], ['Gerai Ahmad', 'new'], ['Kedai Buku Sari', 'negotiation'], ['Cafe Liyana', 'lost'], ['Kedai Kasut Daud', 'won']]
  .map(([name, status], i) => ({ id: 'dl' + i, name, contact: '', channel: '', status, notes: '', nextAction: '', nextActionDate: '', createdAt: 'x', updatedAt: 'x', closedAt: null, history: [] }));

// Richer pricing/offer demo for design previews only.
DEMO.projects[0].pricing.expenses = [{ id: 'e1', name: 'Canva Pro', amount: 50, kind: 'monthly', category: 'software' }, { id: 'e2', name: 'Grab ke kedai', amount: 12, kind: 'per-job', category: 'travel' }, { id: 'e3', name: 'Cetakan laporan', amount: 8, kind: 'per-job', category: 'material' }];
DEMO.projects[0].offer = { serviceName: 'Spreadsheet & laporan untuk kedai kecil', customer: 'peniaga kecil yang masih rekod jualan dalam buku', problem: 'Rekod jualan dan stok bersepah, sukar nampak untung bulanan', scope: 'Susun data jualan dalam satu spreadsheet dan sediakan jadual ringkasan bulanan', deliverables: ['Fail Excel dengan formula', 'Panduan penggunaan 1 muka surat', 'Satu sesi penerangan 30 minit'], turnaround: '5 hari bekerja selepas data lengkap', exclusions: ['Perakaunan penuh dan cukai'], requirements: ['Data jualan 3 bulan terkini'], description: '', updatedAt: 'x' };

// Batch 3 demo data (design previews only).
DEMO.projects[0].portfolio.packages = [{ id: 'k1', name: 'Pakej Asas', description: 'Susun data jualan + 1 laporan bulanan', price: 250 }, { id: 'k2', name: 'Pakej Lengkap', description: 'Spreadsheet, laporan 3 bulan dan satu sesi latihan', price: 600 }];
DEMO.projects[0].portfolio.summary = 'Saya bantu peniaga kecil menyusun jualan dan stok supaya mudah nampak untung bulanan.';
DEMO.projects[0].portfolio.headline = 'Penyedia spreadsheet untuk perniagaan kecil';
DEMO.projects[0].portfolio.contact = 'WhatsApp: (letak nombor anda)';
DEMO.projects[0].portfolio.skillIds = ['d1', 'd2'];
DEMO.projects[0].prospects = [['Kedai Runcit Pak Ali', 'Kedai runcit', 'Rangkaian peribadi (kawan, keluarga, bekas rakan sekerja)', 'jual kuih, rekod masih dalam buku'], ['Butik Aira', 'Butik', 'Kumpulan komuniti & media sosial', 'ada 2 cawangan'], ['Bakery Hana', 'Bakery', 'Rujukan daripada pelanggan atau kenalan', ''], ['Gerai Ahmad', 'Gerai makan', 'Persatuan, acara dan perniagaan setempat', 'jumpa di bazar'], ['Kedai Buku Sari', 'Kedai buku', 'Rangkaian peribadi (kawan, keluarga, bekas rakan sekerja)', 'minta cadangan harga']]
  .map(([name, category, source, notes], i) => ({ id: 'pp' + i, name, category, source, notes, createdAt: `2026-12-0${i + 1}T00:00:00Z`, moved: i === 3 }));
