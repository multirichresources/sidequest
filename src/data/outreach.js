// Outreach guidance data (BM). Templates use {placeholders}; they are suggestions the user edits.
// Nothing here sends messages or scrapes anything.
export const TEMPLATE_KINDS = ['initial', 'followup1', 'followup2', 'replied'];

export const DEFAULT_TEMPLATES = {
  initial: 'Salam {nama},\n\nSaya {pengirim}. Saya menawarkan {perkhidmatan} untuk {pelanggan}. {masalah}\n\nJika anda berminat, saya boleh kongsi contoh ringkas atau berbincang selama 10 minit. Jika tidak sesuai, tiada masalah — terima kasih kerana meluangkan masa membaca.\n\n{pengirim}',
  followup1: 'Salam {nama},\n\nSaya menyusuli mesej saya sebelum ini tentang {perkhidmatan}. Jika anda tiada keperluan sekarang, tiada masalah. Jika ada soalan, saya gembira membantu.\n\nTerima kasih,\n{pengirim}',
  followup2: 'Salam {nama},\n\nIni susulan terakhir saya supaya tidak mengganggu anda. Jika keperluan {perkhidmatan} timbul kemudian, anda dialu-alukan menghubungi saya.\n\nTerima kasih,\n{pengirim}',
  replied: 'Terima kasih {nama} kerana membalas.\n\nSupaya tawaran saya sesuai dengan keperluan anda, boleh saya tanya:\n1. Apakah yang anda mahu capai?\n2. Bilakah anda perlukan hasilnya?\n3. Adakah ada bahan atau contoh yang boleh dikongsi?\n\nSelepas itu saya boleh sediakan cadangan yang jelas.\n\n{pengirim}',
};

// Channels: how to approach and cautions. No claims about response rates or results.
export const CHANNELS = [
  { id: 'network', name: 'Rangkaian peribadi (rakan, keluarga, bekas rakan sekerja)', how: 'Mesej individu yang jelas tentang apa yang anda tawarkan dan kepada siapa. Minta mereka berkongsi hanya jika sesuai.', caution: 'Jangan gunakan maklumat atau hubungan yang diperoleh daripada majikan anda.' },
  { id: 'community', name: 'Kumpulan komuniti / media sosial', how: 'Sertai kumpulan yang relevan dan baca peraturannya. Berkongsi pengetahuan berguna sebelum menawarkan servis.', caution: 'Ikut peraturan kumpulan. Jangan hantar mesej pukal atau siaran berulang.' },
  { id: 'professional', name: 'Rangkaian profesional dalam talian', how: 'Hubungi individu yang benar-benar relevan dengan mesej peribadi yang menyebut sebab anda menghubungi mereka.', caution: 'Jangan guna alat automasi atau mesej salin-tampal kepada ramai orang.' },
  { id: 'platform', name: 'Platform pasaran kerja bebas', how: 'Sediakan profil dan tawaran yang jelas dengan portfolio yang dilabel betul.', caution: 'Patuhi syarat platform, termasuk larangan berurusan di luar platform jika ada.' },
  { id: 'referral', name: 'Rujukan daripada pelanggan atau kenalan', how: 'Selepas kerja selesai dengan baik, tanya sama ada mereka mengenali orang lain yang memerlukan servis serupa.', caution: 'Minta kebenaran sebelum menyebut nama atau kerja mereka.' },
  { id: 'local', name: 'Persatuan, acara dan perniagaan tempatan', how: 'Hadir ke acara komuniti dan bertemu peniaga kecil secara terus. Bawa penerangan tawaran yang ringkas.', caution: 'Hormati jika mereka tidak berminat; jangan desak.' },
];

export const GENERIC_PROSPECT_TYPES = ['Perniagaan kecil tempatan', 'Penjual dalam talian', 'Individu yang memerlukan bantuan', 'Persatuan atau komuniti'];
