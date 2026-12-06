// Wedding invitation configuration. Dates must include a timezone.
window.WEDDING = {
  groomShort: 'Aldi',
  brideShort: 'Izzati',
  groom: 'Ahmad Reinaldi Akbar, S.T.',
  bride: 'Izzati Adha Pratitis, S.Kep., Ns., M.Kep.',
  groomInstagram: 'reinaldiakbaar',
  brideInstagram: 'zadhra16',
  groomFamily: 'Putra pertama dari\nBapak Herpansi, S.Sos. (Alm.) & Ibu Wiwin Gustianti, S.E.',
  brideFamily: 'Putri ketiga dari\nBapak Dr. Drs. Munawar, M.Si. (Alm.) & Ibu Prof. Dr. Elfita, M.Si.',
  groomAddress: 'Jl. Kelapa Hibrida II Blok VI. P’nas RT 042/009,\nKel. Talang Kelapa, Kec. Alang-Alang Lebar,\nKota Palembang, Provinsi Sumatera Selatan',
  brideAddress: 'Jl. Sarjana RT.007 LK.IV, Kel. Timbangan,\nKec. Indralaya Utara, Kab. Ogan Ilir,\nProvinsi Sumatera Selatan',
  date: '2027-01-23T08:00:00+07:00',
  end: '2027-01-23T14:00:00+07:00',
  ceremony: '08.00 WIB — selesai',
  reception: '10.00 WIB — selesai',
  venue: 'Graha Cindua Mato',
  address: 'Jl. Minangkabau, Karya Baru, Kec. Alang-Alang Lebar,\nKota Palembang, Sumatera Selatan 30961',
  mapUrl: 'https://maps.app.goo.gl/2zjKESmNbYQRJLEe9',
  mapQuery: 'Graha Cindua Mato, Jl. Minangkabau, Karya Baru, Kec. Alang-Alang Lebar, Kota Palembang, Sumatera Selatan 30961',
  groomCity: 'Palembang',
  brideCity: 'Ogan Ilir',
  groomHosts: 'Bapak Herpansi, S.Sos. (Alm.)\n& Ibu Wiwin Gustianti, S.E.',
  brideHosts: 'Bapak Dr. Drs. Munawar, M.Si. (Alm.)\n& Ibu Prof. Dr. Elfita, M.Si.',
  // Embedded local audio (no YouTube popup/player).
  musicUrl: 'assets/music.mp3',
  musicTitle: 'Wedding Nasheed — Muhammad Al Muqit',
  musicCredit: 'Wedding Nasheed — Muhammad Al Muqit (Credit: Laa)',
  // Our Love Story chapters (verbatim from inv.galipat-story.com/aldi-izzati).
  loveStory: [
    {
      title: 'Awal Pertemuan',
      date: '2021',
      paragraphs: [
        'Saat banyak mahasiswa sibuk menyiapkan proposal PKM, kami dipertemukan sebagai satu tim lintas jurusan. Aldi dari Teknik Elektro dan Izzati dari Keperawatan. Karena belum pernah bertemu langsung, seluruh diskusi dilakukan melalui Zoom pada malam hari. Tim kami memang belum berhasil memperoleh pendanaan, tetapi kami percaya tidak ada usaha yang benar-benar sia-sia. Setelah PKM berakhir, kami pun kembali sibuk dengan kehidupan masing-masing.',
      ],
    },
    {
      title: 'Dipertemukan Kembali',
      date: 'Januari 2026',
      paragraphs: [
        'Setelah lebih dari empat tahun tanpa kabar, kami kembali terlibat dalam proyek tesis Izzati tentang chatbot berbasis AI untuk keluarga pasien ICU. Percakapan yang awalnya hanya membahas progres tesis perlahan berubah menjadi cerita tentang kehidupan, mimpi, dan keinginan untuk saling mendukung.',
      ],
    },
    {
      title: 'Pertemuan Pertama',
      date: 'Februari 2026',
      paragraphs: [
        'Pada 16 Februari 2026, tepat di hari ulang tahun Izzati, kami akhirnya bertemu di Bandung. Pertemuan sederhana dari sore hingga malam itu terasa begitu hangat dan berkesan. Setelah bertahun-tahun hanya saling mengenal melalui layar, akhirnya kami benar-benar hadir di hadapan satu sama lain.',
      ],
    },
    {
      title: 'Memulai Perjalanan Bersama',
      date: 'Maret 2026',
      paragraphs: [
        'Saat mudik bersama ke Palembang, Aldi memperkenalkan Izzati kepada ibu dan adiknya. Di tengah hangatnya suasana Lebaran, Aldi menyampaikan niatnya untuk menjalani hubungan ini dengan serius. Izzati menerima, dan sejak saat itu kami memilih untuk melangkah bersama.',
        'Mungkin, balasan terbaik dari usaha kami pada 2021 memang bukan datang dalam bentuk pendanaan. Balasan itu hadir beberapa tahun kemudian, dalam bentuk seseorang yang kembali, memilih untuk tinggal, dan bersedia menemani perjalanan ini seumur hidup.',
      ],
    },
  ],
  // Google Apps Script Web App URL connected to your Google Spreadsheet
  // (powers live Ucapan & Doa, Konfirmasi Kehadiran / RSVP, and ?id= guest lookup without login).
  // Deploy backend/google-apps-script.gs inside your spreadsheet and paste the Web App URL here.
  apiUrl: 'https://script.google.com/macros/s/AKfycbz-at3O5AdTLc7FJkUdQmQSowqoD_OxQmx5ueMhaU8p7Bz-ohtULLkGVrZrBSx9SorSPA/exec',
  // Optional fallback: published Google Sheet CSV URL for ?id= guest lookup without Apps Script.
  guestSheetCsvUrl: '',
  // Add real details before sharing. Empty accounts show an honest placeholder.
  // Example: { bank: 'BCA', number: 'YOUR_ACCOUNT_NUMBER', name: 'YOUR_NAME' }
  giftAccounts: [],
  giftAddress: '',
};
