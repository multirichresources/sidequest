// Service catalogue: TYPES of services only. By product rule it holds NO prices, demand claims,
// market rates or earnings. Free text here is Bahasa Melayu (UI language); keywords are BM + English
// so free-text skills can match. capitalNeed is qualitative: 'none' | 'low' (small tools/materials).
const s = (id, name, categories, keywords, tasks, equipment, modes, minHours, capitalNeed, customers) =>
  ({ id, name, categories, keywords, tasks, equipment, modes, minHours, capitalNeed, customers });

export const SERVICE_CATALOGUE = [
  s('content-writing', 'Content writing & editing', ['communication', 'creative', 'digital'], ['tulis', 'penulisan', 'writing', 'copywriting', 'kandungan', 'content', 'sunting', 'editing', 'blog', 'artikel'], ['Tulis artikel atau caption', 'Edit dan semak bahasa', 'Sediakan teks untuk website'], ['komputer'], ['online'], 3, 'none', ['perniagaan kecil', 'penjual online']),
  s('social-media', 'Social media management asas', ['digital', 'communication'], ['media sosial', 'social media', 'instagram', 'facebook', 'tiktok', 'pemasaran', 'marketing'], ['Rancang jadual posting', 'Sediakan caption dan visual ringkas', 'Balas komen asas'], ['telefon', 'komputer'], ['online'], 4, 'none', ['perniagaan kecil', 'penjaja', 'persatuan']),
  s('graphic-design', 'Graphic design', ['creative', 'digital'], ['grafik', 'graphic', 'design', 'reka bentuk', 'canva', 'photoshop', 'illustrator', 'poster', 'logo'], ['Design poster dan bahan promosi', 'Design kad dan menu', 'Sediakan templat'], ['komputer'], ['online'], 4, 'none', ['perniagaan kecil', 'penganjur acara']),
  s('video-editing', 'Video editing pendek', ['creative', 'digital'], ['video', 'sunting video', 'edit video', 'capcut', 'premiere', 'reels'], ['Potong dan susun klip', 'Tambah sari kata dan muzik', 'Siapkan format untuk media sosial'], ['komputer', 'telefon'], ['online'], 5, 'none', ['content creator', 'perniagaan kecil']),
  s('photography', 'Fotografi', ['creative', 'practical'], ['foto', 'fotografi', 'photo', 'photography', 'kamera', 'camera'], ['Foto produk ringkas', 'Foto acara kecil', 'Edit foto asas'], ['kamera'], ['offline', 'either'], 4, 'low', ['penjual produk', 'keluarga']),
  s('virtual-assistant', 'Virtual assistant (admin)', ['administrative'], ['pentadbiran', 'admin', 'virtual assistant', 'emel', 'email', 'jadual', 'tempahan', 'sekretari'], ['Urus emel dan jadual', 'Isi data', 'Sediakan dokumen'], ['komputer'], ['online'], 4, 'none', ['pengusaha kecil', 'profesional bekerja sendiri']),
  s('spreadsheet-reports', 'Spreadsheet & laporan', ['administrative', 'professional', 'digital'], ['excel', 'hamparan', 'spreadsheet', 'google sheets', 'laporan', 'report', 'data'], ['Susun data dalam spreadsheet', 'Bina formula dan jadual ringkasan', 'Sediakan laporan berkala'], ['komputer'], ['online'], 3, 'none', ['pengusaha kecil', 'pelajar']),
  s('basic-bookkeeping', 'Bookkeeping asas', ['professional', 'administrative'], ['akaun', 'perakaunan', 'accounting', 'bookkeeping', 'invois', 'invoice', 'rekod'], ['Rekod transaksi', 'Sediakan invois ringkas', 'Susun resit'], ['komputer'], ['online', 'either'], 4, 'none', ['pengusaha kecil', 'peniaga kecil']),
  s('tutoring', 'Tuisyen & bimbingan', ['education'], ['tuisyen', 'mengajar', 'ajar', 'tutor', 'teaching', 'matematik', 'sains', 'bimbingan', 'tutoring'], ['Sesi bimbingan individu atau kumpulan kecil', 'Sediakan nota dan latihan', 'Semak kemajuan pelajar'], ['telefon'], ['online', 'offline', 'either'], 4, 'none', ['pelajar', 'ibu bapa']),
  s('workshops', 'Bengkel & latihan skill', ['education', 'professional'], ['latihan', 'bengkel', 'workshop', 'training', 'kursus', 'fasilitator'], ['Rancang silibus bengkel', 'Kendalikan sesi', 'Sediakan bahan untuk peserta'], ['komputer'], ['online', 'offline', 'either'], 5, 'low', ['persatuan', 'pasukan kecil']),
  s('translation', 'Terjemahan & transkripsi', ['communication'], ['terjemah', 'terjemahan', 'translate', 'translation', 'transkrip', 'transcription', 'bahasa'], ['Terjemah dokumen ringkas', 'Transkrip audio', 'Semak terjemahan'], ['komputer'], ['online'], 3, 'none', ['pelajar', 'perniagaan kecil']),
  s('simple-web', 'Website ringkas', ['technical', 'digital'], ['web', 'laman web', 'html', 'css', 'javascript', 'wordpress', 'coding', 'programming', 'pengaturcaraan'], ['Website satu halaman', 'Kemas kini kandungan website', 'Baiki bug kecil'], ['komputer'], ['online'], 6, 'low', ['perniagaan kecil', 'penceramah']),
  s('it-support', 'IT support & troubleshooting', ['technical'], ['it', 'komputer', 'laptop', 'rangkaian', 'network', 'support', 'sokongan teknikal', 'pembaikan komputer'], ['Selesaikan masalah software asas', 'Sediakan peranti baharu', 'Beri panduan penggunaan'], ['komputer'], ['online', 'offline', 'either'], 4, 'low', ['individu', 'pejabat kecil']),
  s('automation', 'Automasi spreadsheet & skrip ringkas', ['technical', 'digital'], ['automasi', 'automation', 'script', 'skrip', 'python', 'macro', 'vba', 'apps script'], ['Automasikan kerja yang berulang', 'Sambung data antara spreadsheet', 'Tulis dokumentasi ringkas'], ['komputer'], ['online'], 5, 'none', ['pengusaha kecil', 'pasukan admin']),
  s('repairs', 'Servis & baik pulih kecil', ['practical', 'technical'], ['baiki', 'pembaikan', 'tukang', 'repair', 'elektrik', 'paip', 'cat', 'penyelenggaraan'], ['Baiki rumah kecil-kecilan', 'Pasang perabot', 'Servis berkala'], ['alatan', 'kenderaan'], ['offline'], 5, 'low', ['pemilik rumah', 'penyewa']),
  s('food-orders', 'Makanan tempahan', ['practical'], ['masak', 'memasak', 'baking', 'kek', 'kuih', 'makanan', 'cook', 'katering'], ['Sediakan tempahan kecil', 'Rancang menu', 'Bungkus dan sediakan penghantaran'], ['dapur'], ['offline'], 6, 'low', ['keluarga', 'penganjur majlis kecil']),
  s('sewing', 'Jahitan & alter pakaian', ['practical', 'creative'], ['jahit', 'menjahit', 'tailor', 'sewing', 'pakaian', 'ubah suai'], ['Alter saiz', 'Jahit baju ringkas', 'Baiki pakaian'], ['mesin jahit'], ['offline'], 5, 'low', ['individu', 'keluarga']),
  s('home-organizing', 'Kemas & organizing rumah', ['practical'], ['kemas', 'cleaning', 'cuci', 'organizing', 'penyusunan', 'rumah'], ['Susun ruang', 'Cuci berjadual', 'Sediakan senarai semak'], [], ['offline'], 4, 'low', ['pemilik rumah', 'pejabat kecil']),
  s('career-docs', 'CV & career coaching', ['professional', 'communication'], ['cv', 'resume', 'kerjaya', 'career', 'temuduga', 'interview', 'linkedin', 'hr'], ['Semak dan susun CV', 'Latihan temuduga', 'Susun profil profesional'], ['komputer'], ['online'], 3, 'none', ['pencari kerja', 'pelajar tahun akhir']),
  s('presenting', 'Emcee & presentation', ['communication'], ['emcee', 'pengacara', 'presentation', 'pembentangan', 'public speaking', 'ucapan', 'pengacaraan'], ['Pengacaraan majlis kecil', 'Sediakan slaid', 'Latih presentation'], ['telefon'], ['offline', 'online', 'either'], 4, 'none', ['penganjur acara', 'pasukan']),
  s('customer-support', 'Customer support', ['communication', 'administrative'], ['pelanggan', 'customer service', 'customer support', 'chat', 'khidmat pelanggan', 'aduan'], ['Jawab pertanyaan pelanggan', 'Sediakan templat jawapan', 'Susun log aduan'], ['telefon', 'komputer'], ['online'], 5, 'none', ['perniagaan kecil', 'penjual online']),
  s('pro-consulting', 'Konsultasi dalam bidang profesional sendiri', ['professional'], ['perunding', 'konsultan', 'consult', 'consulting', 'perundangan', 'projek', 'project', 'pengurusan', 'strategi'], ['Sesi konsultasi terhad', 'Semak dokumen', 'Cadangkan langkah seterusnya'], ['komputer'], ['online', 'either'], 3, 'none', ['pengusaha kecil', 'individu']),
];

// A typical problem each service type helps with — a starting sentence for drafts that the user is expected to edit.
// It describes a situation, not demand: it does not say how many people have it or will pay for it.
const PROBLEMS = {
  'content-writing': 'Tiada masa atau kemahiran untuk menulis kandungan yang jelas dan konsisten.',
  'social-media': 'Akaun media sosial jarang dikemas kini dan tiada jadual posting.',
  'graphic-design': 'Bahan promosi nampak tidak kemas atau tidak konsisten.',
  'video-editing': 'Ada rakaman video tetapi tiada masa untuk menyuntingnya.',
  photography: 'Gambar produk atau acara kurang jelas dan kurang menarik.',
  'virtual-assistant': 'Kerja admin seperti emel dan jadual mengambil masa daripada kerja utama.',
  'spreadsheet-reports': 'Data jualan dan stok bertaburan, jadi sukar nampak ringkasan bulanan.',
  'basic-bookkeeping': 'Rekod transaksi dan resit tidak tersusun.',
  tutoring: 'Pelajar perlukan bimbingan tambahan dalam subjek tertentu.',
  workshops: 'Pasukan atau ahli perlukan latihan praktikal dalam satu skill.',
  translation: 'Dokumen atau audio perlu diterjemah atau ditranskrip dengan tepat.',
  'simple-web': 'Belum ada laman web ringkas untuk dikongsi dengan pelanggan.',
  'it-support': 'Masalah komputer atau peranti mengganggu kerja harian.',
  automation: 'Kerja spreadsheet yang sama diulang secara manual setiap minggu.',
  repairs: 'Kerosakan kecil di rumah tertangguh kerana tiada masa atau alatan.',
  'food-orders': 'Perlukan makanan untuk majlis kecil tanpa perlu masak sendiri.',
  sewing: 'Pakaian perlu dialter atau dibaiki supaya muat dan boleh dipakai semula.',
  'home-organizing': 'Ruang rumah atau pejabat bersepah dan sukar diurus.',
  'career-docs': 'CV dan profil kerjaya tidak menonjolkan pengalaman sebenar.',
  presenting: 'Majlis atau pembentangan perlukan pengacara atau slaid yang kemas.',
  'customer-support': 'Pertanyaan pelanggan lambat dijawab kerana pemilik sibuk.',
  'pro-consulting': 'Perlukan pandangan pakar untuk langkah seterusnya dalam bidang tertentu.',
};
for (const svc of SERVICE_CATALOGUE) svc.problem = PROBLEMS[svc.id] ?? '';

// Kinds of PLACES that tend to show up on Google Maps for each service type — search words only.
// They say where to look, not that anyone there needs or will pay for the service.
export const MAP_PLACES = {
  'content-writing': ['agensi pemasaran', 'kedai bunga', 'butik', 'kafe'],
  'social-media': ['kafe', 'kedai makan', 'butik', 'salun'],
  'graphic-design': ['kedai makan', 'kafe', 'kedai percetakan', 'butik'],
  'video-editing': ['studio fotografi', 'gym', 'kafe', 'butik'],
  photography: ['butik', 'kedai kek', 'kafe', 'dewan majlis'],
  'virtual-assistant': ['pejabat guaman', 'agensi hartanah', 'klinik', 'pejabat perunding'],
  'spreadsheet-reports': ['kedai runcit', 'kedai hardware', 'kedai alat ganti', 'pemborong'],
  'basic-bookkeeping': ['kedai runcit', 'kedai makan', 'bengkel kereta', 'kedai hardware'],
  tutoring: ['pusat tuisyen', 'taska', 'tadika', 'sekolah'],
  workshops: ['pusat komuniti', 'koperasi', 'pusat latihan', 'masjid'],
  translation: ['agensi pelancongan', 'pejabat guaman', 'klinik', 'agensi pekerjaan'],
  'simple-web': ['klinik', 'bengkel kereta', 'kedai bunga', 'homestay'],
  'it-support': ['pejabat kecil', 'klinik', 'pusat tuisyen', 'kedai percetakan'],
  automation: ['pemborong', 'kedai alat ganti', 'agensi hartanah', 'syarikat logistik'],
  repairs: ['homestay', 'kedai makan', 'pejabat kecil', 'taska'],
  'food-orders': ['pejabat', 'dewan majlis', 'masjid', 'sekolah'],
  sewing: ['butik', 'kedai pakaian', 'kedai kain', 'butik pengantin'],
  'home-organizing': ['homestay', 'pejabat kecil', 'taska', 'kedai runcit'],
  'career-docs': ['agensi pekerjaan', 'kolej', 'universiti', 'pusat latihan'],
  presenting: ['dewan majlis', 'butik pengantin', 'perancang perkahwinan', 'hotel'],
  'customer-support': ['kedai online', 'agensi pelancongan', 'homestay', 'klinik'],
  'pro-consulting': ['syarikat kecil', 'koperasi', 'pejabat perunding', 'kilang'],
};
export const GENERIC_MAP_PLACES = ['kedai runcit', 'kedai makan', 'butik', 'pejabat kecil'];
