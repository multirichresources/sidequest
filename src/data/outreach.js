// Outreach guidance data (BM). Templates use {placeholders}; they are suggestions the user edits.
// Nothing here sends messages or scrapes anything.
export const TEMPLATE_KINDS = ['initial', 'followup1', 'followup2', 'replied'];

export const DEFAULT_TEMPLATES = {
  initial: 'Salam {nama},\n\nSaya {pengirim}. Saya tawarkan {perkhidmatan} untuk {pelanggan}. {masalah}\n\nKalau anda berminat, saya boleh kongsi contoh ringkas atau berbual 10 minit. Kalau tak sesuai, tak apa — terima kasih sebab sudi baca.\n\n{pengirim}',
  followup1: 'Salam {nama},\n\nSaya nak susul mesej saya sebelum ini tentang {perkhidmatan}. Kalau belum perlu sekarang, tak apa. Kalau ada soalan, saya gembira bantu.\n\nTerima kasih,\n{pengirim}',
  followup2: 'Salam {nama},\n\nIni susulan terakhir saya supaya tak mengganggu anda. Kalau anda perlukan {perkhidmatan} nanti, anda boleh hubungi saya bila-bila masa.\n\nTerima kasih,\n{pengirim}',
  replied: 'Terima kasih {nama} sebab balas.\n\nSupaya tawaran saya betul-betul sesuai, boleh saya tanya:\n1. Apa yang anda nak capai?\n2. Bila anda perlukan hasilnya?\n3. Ada bahan atau contoh yang boleh dikongsi?\n\nLepas itu saya sediakan cadangan yang jelas.\n\n{pengirim}',
};

// Channels: how to approach and cautions. No claims about response rates or results.
export const CHANNELS = [
  { id: 'network', name: 'Rangkaian peribadi (kawan, keluarga, bekas rakan sekerja)', how: 'Hantar mesej individu yang jelas tentang apa yang anda tawarkan dan untuk siapa. Minta mereka kongsi hanya jika sesuai.', caution: 'Jangan guna maklumat atau hubungan yang anda dapat daripada majikan.' },
  { id: 'community', name: 'Kumpulan komuniti & media sosial', how: 'Sertai kumpulan yang relevan dan baca peraturannya. Kongsi ilmu yang berguna sebelum menawarkan servis.', caution: 'Ikut peraturan kumpulan. Jangan spam atau post berulang-ulang.' },
  { id: 'professional', name: 'Rangkaian profesional online', how: 'Hubungi orang yang benar-benar relevan dengan mesej peribadi yang jelaskan kenapa anda menghubungi mereka.', caution: 'Jangan guna alat automasi atau mesej copy-paste kepada ramai orang.' },
  { id: 'platform', name: 'Platform kerja bebas (freelance)', how: 'Sediakan profil dan tawaran yang jelas, dengan portfolio yang dilabel betul.', caution: 'Patuhi syarat platform, termasuk larangan berurusan di luar platform jika ada.' },
  { id: 'referral', name: 'Rujukan daripada pelanggan atau kenalan', how: 'Selepas kerja siap dengan baik, tanya sama ada mereka kenal orang lain yang perlukan servis yang sama.', caution: 'Minta izin sebelum sebut nama atau kerja mereka.' },
  { id: 'local', name: 'Persatuan, acara dan perniagaan setempat', how: 'Hadir ke acara komuniti dan jumpa peniaga kecil secara terus. Bawa penerangan tawaran yang ringkas.', caution: 'Hormati jika mereka tak berminat. Jangan desak.' },
];

export const GENERIC_PROSPECT_TYPES = ['Perniagaan kecil setempat', 'Penjual online', 'Individu yang perlukan bantuan', 'Persatuan atau komuniti'];
