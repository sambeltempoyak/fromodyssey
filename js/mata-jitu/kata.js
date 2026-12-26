// kata.js — yang mereka ucapkan selama bermain. Ngunguk: heboh, jahil, "Kak". Cegu: sedikit kata, tenang, "Berta".
// Aturan: menggoda keadaan, bukan Berta. Tidak ada yang kecewa, menghitung, atau menagih.
export const KATA = {
  datang: { n: ['Kak! Aku sampai!', 'Permisi, paket monyet!', 'Dari atas, Kak. Jauh banget.'], c: ['Hap. Selamat datang.', 'Dapat. Ringan, ya.'] },
  lompat: { n: ['Wiiii!', 'Lihat aku, Kak!', 'Terbaaang!', 'Dikit lagi awan!', 'Minggir, burung!'] },
  tangkap: { c: ['Hap.', 'Dapat.', 'Oyi.', 'Cegu di sini.'], n: ['Empuk!', 'Lagi, lagi!'] },
  pas: { c: ['Pas.', 'Pas di tengah.'], n: ['Enak banget mendaratnya!'] },
  duduk: { n: ['Lagi, Kak!', 'Aku siap. Dari tadi.', 'Yang itu kelihatannya manis.'], c: ['Tarik napas dulu.', 'Pelan juga boleh.', 'Cegu siap.'] },
  jatuh: { n: ['Hehe. Airnya seger, Kak!', 'Aku nggak jatuh, Kak. Aku berenang.', 'Ikannya kaget lihat aku.', 'Daunku masih di kepala?'], c: ['Nggak apa-apa. Naik lagi.', 'Sini, Cegu gendong.'] },
  jatuhBuah: { n: ['Yah, hanyut. Buat kura-kura, deh.', 'Itu sengaja, Kak. Buat kura-kura.'], c: ['Itu rezekinya kura-kura.', 'Kura-kura juga lapar.'] },
  penuh: { c: ['Penuh. Sisanya buat burung.'], n: ['Penuh! Sisanya buat burung, ya?'] },
  pisang: { n: ['Pisangku!', 'Ini buat aku, kan?', 'Pisaaang!'] },
  durian: { n: ['Durian runtuh!'], c: ['Itu jangan ditangkap pakai kepala.'] },
  bakso: { c: ['Bakso? Di pohon?'], n: ['Pohonnya ngerti Cegu.'] },
  catatan: { n: ['Eh, ada tulisannya!'], c: ['Daun yang bisa dibaca.'] },
  baruMuncul: { n: ['Kak, lihat! Ada yang bersinar!', 'Itu yang bersinar, Kak! Lempar aku ke sana!'], c: ['Itu buah baru. Dari pelajaranmu.', 'Yang bersinar itu baru.'] },
  baruPetik: { n: ['Kak, dia bersinar!', 'Hangat, Kak!', 'Aku peluk yang ini erat-erat!'], c: ['Hati-hati. Itu yang baru.', 'Pelan. Cegu siap.'] },      // buah baru di pelukan Ngunguk: belum aman sebelum Cegu menangkapnya
  baruDapat: { n: ['Kenalan baru buat Koleksi, Kak!', 'Aku yang meluk dia duluan!'], c: ['Selamat datang di Koleksi.', 'Hap. Yang ini kita simpan.'] },
  baruLolos: { n: ['Dia terbang pulang, Kak! Kok bisa?', 'Eh, dia nggak mau hanyut!'], c: ['Tenang. Ia balik ke pohonnya.', 'Yang bersinar nggak pernah hanyut.'] },
  usai: { n: ['Tadi aku hampir nyentuh awan, Kak. Hampir.', 'Rambutku penuh daun. Aku suka.', 'Aku lompat, Cegu yang deg-\u2060degan.'],
          c: ['Berta boleh lompat setinggi apa pun. Cegu di bawah.', 'Cukup itu enak, ya.', 'Yang meleset pun cuma basah sedikit.'] },
  mampir: { n: ['Tadi kita metik angin, Kak.'], c: ['Cuma mampir juga boleh.'] },
};
export const JUDUL_USAI = { penuh: 'Keranjangnya penuh', cukup: 'Cukup untuk hari ini', mampir: 'Mampir sebentar' };
