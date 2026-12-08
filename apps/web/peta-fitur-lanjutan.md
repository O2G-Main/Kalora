# Peta fitur lanjutan KALORA

Sumber kebutuhan: `KALORA_Konsep_Ide_SIH2026.pdf`, 9 halaman. Dokumen ini adalah peta pekerjaan produk dan pembuktian teknis, bukan spesifikasi mesin siap operasi. Rujukan halaman menunjukkan asal gagasan; rincian yang belum diuji ditandai **perlu validasi**. Prioritas P0 = fondasi agar data dan keputusan dapat ditelusuri, P1 = alur operasional pilot, P2 = perluasan setelah pilot. Urutan di bawah adalah usulan implementasi, bukan jadwal atau komitmen keselamatan.

## Alur sasaran

1. Batch cacahan dan komposisinya diidentifikasi melalui QR; mesin dan siklus produksi dikenali tanpa pengetikan rutin.
2. Gateway mengirim pembacaan suhu zona, daya/energi, dan fase press dengan identitas serta waktu kejadian. Data yang tertunda dikirim kembali tanpa menggandakan kejadian.
3. Backend mengaitkan bahan, siklus, zona termal, energi, pendinginan, QC, dan regrind menjadi riwayat yang dapat diaudit.
4. Solver menghitung indikator dan alasan rekomendasi dari data yang lolos pemeriksaan kualitas. Operator menerima satu tindakan yang jelas; supervisor meninjau bukti dan riwayat.
5. Hasil QC dan massa produk baik mengunci perhitungan SEC serta jejak karbon batch sebelum paspor QR diterbitkan.

PDF: hlm. 1, 3–4, 9.

## P0 — Akuisisi data dan fondasi ketertelusuran

| ID | Fitur / pengguna | Hasil yang harus tersedia | Kriteria penerimaan awal | Sumber |
| --- | --- | --- | --- | --- |
| F01 | Retrofit sensor & metering / teknisi | Rancangan akuisisi 4–8 suhu tepi platen, meter listrik sesuai jenis suplai, serta deteksi fase OPEN/CLAMPED/COOL_TRANSFER; instalasi tidak memutus PID, E-Stop, atau safety loop. | Uji meja menunjukkan pembacaan bertanda zona/fase; pilihan meter 1-fasa lab dan meter industri 3-fasa dipisahkan; instalasi dan K3 ditinjau teknisi berwenang sebelum pemasangan. | hlm. 3 §3.1; hlm. 8 §8.1 |
| F02 | Gateway tahan gangguan jaringan / teknisi | ESP32-S3 dengan waktu kejadian, buffer lokal, pengiriman ulang dan pengakuan `seq/ack_seq`; pembacaan memuat identitas mesin/sensor dan status kesehatan. | Dalam uji putus-sambung jaringan, urutan peristiwa pulih tanpa duplikasi; keterlambatan, pembacaan hilang, dan sensor rusak tampak eksplisit. Target retensi 7 hari pada PDF perlu diuji terhadap kapasitas dan frekuensi sampling. | hlm. 3 §3.1; hlm. 9 |
| F03 | Ingest telemetri & pembaruan langsung / supervisor, teknisi | Kontrak data dan endpoint Go untuk pembacaan, siklus, status gateway, serta saluran pembaruan langsung ke antarmuka. | Payload tervalidasi; pengiriman ulang dengan identitas peristiwa sama tidak membuat baris ganda; data basi/offline diberi waktu pembacaan terakhir; kegagalan ingest tercatat. Target beban SSE 1.000 koneksi adalah target uji, bukan jaminan awal. | hlm. 1, 3, 5 |
| F04 | Identitas batch dan pemindaian QR / operator | Pencatatan pemasok/asal, jenis HDPE/PP, rasio campuran, berat, status kelembapan, dan hubungan batch cacahan–lot persiapan–siklus. | QR yang tidak dikenal, komposisi tidak lengkap, atau massa tidak masuk akal tidak boleh diam-diam menghasilkan keputusan proses; asal data dan koreksi tersimpan. | hlm. 1, 3–4 |
| F05 | Model data dan provenance / supervisor, auditor | Entitas `FeedstockBatch`, `ShredPrepLot`, `PressCycle`, `ThermalZone`, `PowerFeeder`, `CoolingStation`, `PolymerLot`, `RejectRegrind`, dan `CarbonPassport` beserta relasi dan versi sumber ukurannya. | Satu siklus dapat ditelusuri sampai sumber bahan, pembacaan, fase, dan hasil QC; data terlambat tidak mengubah kronologi secara tersembunyi; belum ada klaim paspor bila lineage belum lengkap. | hlm. 4, skema Context Graph |
| F06 | Audit perubahan dan isolasi data / supervisor, auditor | Jejak append-only untuk perubahan batch, konfigurasi, hasil QC, keputusan solver dan penerbitan paspor; akses per peran/tenant untuk resep dan data mitra. | Setiap perubahan memiliki aktor, waktu, nilai sebelum/sesudah atau revisi, dan alasan; upaya ubah/hapus riwayat ditolak; akses lintas tenant diuji. Mekanisme hash/verifikasi dan retensi perlu ditetapkan bersama mitra. | hlm. 3–4, 6, 9 |

## P1 — Keputusan proses, QC, dan dampak

| ID | Fitur / pengguna | Hasil yang harus tersedia | Kriteria penerimaan awal | Sumber |
| --- | --- | --- | --- | --- |
| F07 | Identifikasi fase dan konsumsi energi / supervisor | Segmentasi otomatis siklus aktif, jeda platen terbuka, dan perpindahan pendinginan; kWh per siklus serta SEC (kWh/kg produk baik) memakai massa hasil QC. | Perhitungan dapat ditelusuri ke pembacaan meter dan massa; siklus tanpa massa produk baik ditandai belum dapat dihitung; lonjakan, PF rendah, dan idle diberi konteks fase, bukan sekadar alarm mentah. | hlm. 3–4, 6 |
| F08 | Solver deterministik dan kalibrasi / operator, teknisi | Core Cure Index berbasis komposisi, ketebalan/parameter proses yang disepakati, suhu zona terdingin dan waktu; aturan gradien, anomali daya/heater, amplop termal, idle/SEC, pendinginan, regrind, dan intensitas karbon. | Setiap keluaran menyertakan input, versi aturan, tingkat keyakinan/kualitas data, alasan, serta hasil uji kasus normal dan gangguan; sensor gagal atau parameter belum dikalibrasi menghasilkan status tidak dapat menyimpulkan, bukan rekomendasi pasti. Seluruh ambang pada PDF adalah kandidat kalibrasi, bukan setelan produksi. | hlm. 1, 3 §3.2, 4 §4.1 |
| F09 | Peringatan berbasis tren / teknisi, operator | Deteksi perlambatan laju suhu, gradien antar-zona, dan perubahan daya yang mengarah ke cold spot, kemungkinan elemen pemanas bermasalah, atau bahan lembap. | Alarm membedakan indikasi dari diagnosis pasti, memuat bukti waktu/sensor dan aturan yang memicunya; diverifikasi dengan skenario gangguan fisik sebelum dipakai sebagai advisory. | hlm. 3 §3.2; hlm. 4 §4.1; hlm. 5 |
| F10 | Mode operator zero-typing / operator | Layar traffic-light berisi satu kartu tindakan singkat; scan QR, pengenalan siklus otomatis, dan input QC besar untuk LOLOS, WARP, VOID. | Alur dasar dapat dijalankan dengan sarung tangan tanpa mengetik; status tidak diketahui/offline jelas; aksi QC tersimpan ke siklus yang benar dan dapat dikoreksi dengan jejak audit. Desain tombol fisik/IP65 perlu diuji bersama operator. | hlm. 3–4, 9 |
| F11 | QC, pendinginan dan regrind / operator, supervisor | Pencatatan PASS/HOLD/REJECT dan sebab VOID/WARP/SCORCH, waktu transfer/hold pendinginan, massa scrap, serta hubungan lot regrind ke batch berikutnya. | Satu hasil QC tertaut ke siklus dan lot; perhitungan massa masuk/keluar dapat diaudit; batas rasio regrind dan jumlah lebur ulang dapat dikonfigurasi setelah validasi mutu. | hlm. 4 §4.1; hlm. 8 |
| F12 | Paspor karbon berbasis QR / supervisor, auditor, pembeli | Halaman dan ekspor per batch yang menunjukkan asal bahan, massa, hasil QC, kWh/kg, faktor emisi dengan versi/periode, Scope 2, serta referensi bukti audit. | Pemindaian QR membuka data batch yang tepat; nilai ditandai provisional bila data belum lengkap; koreksi menerbitkan revisi yang dapat ditelusuri; penghematan listrik operasional dan preservasi material dilaporkan terpisah agar tidak dihitung ganda. Kesesuaian skema DPP/regulasi harus ditinjau tersendiri sebelum klaim kepatuhan. | hlm. 1, 4, 6–7 |
| F13 | Laporan operasional / supervisor, ESG | Rekap periodik SEC, energi idle, reject/regrind, hasil baik, dan intensitas emisi per mesin/batch; dapat diekspor bersama provenance. | Angka agregat dapat direkonsiliasi ke siklus asal; periode, unit, massa denominator, dan versi faktor emisi terlihat; siklus tanpa data tidak dianggap nol. | hlm. 2, 6–7 |

## P2 — Diagnostik lanjutan dan skala

| ID | Fitur / pengguna | Hasil yang harus tersedia | Kriteria penerimaan awal | Sumber |
| --- | --- | --- | --- | --- |
| F14 | Digital twin 3D / supervisor, teknisi | Representasi 3D zona platen dan riwayat per fase untuk investigasi posisi cold spot/indikasi heater. | Posisi sensor pada model sesuai pemasangan nyata; data basi dibedakan dari data aktif; tampilan tidak menyiratkan suhu inti yang tidak diukur. | hlm. 3–4, 8 |
| F15 | Penjelasan berbahasa Indonesia / operator, supervisor | Narasi ringkas dari hasil solver, dengan fallback template deterministik bila layanan AI gagal. | Narasi tidak menciptakan ambang atau instruksi baru; input dan hasil solver dapat ditelusuri; bila data tak memadai, pesan meminta pemeriksaan manusia/SOP. | hlm. 4, 9 |
| F16 | Pipeline eksperimen anomali / tim data | Import CSV dan evaluasi model pada dataset publik, kemudian pelatihan/kalibrasi ulang memakai data hot-press nyata. | Hasil benchmark memisahkan data injection/blow molding dari data hot-press; metrik dan pembagian data dicatat; tidak ada klaim akurasi produksi sebelum validasi lapangan. | hlm. 2, 5 |
| F17 | Multi-mesin dan multi-tenant / supervisor, administrator | Registrasi mesin, konfigurasi sensor/aturan per mesin, batas akses mitra, dan rekap lintas lini. | Data satu tenant tidak dapat dibaca tenant lain; konfigurasi dan kalibrasi memiliki versi serta riwayat; agregasi tidak mencampur unit/denominator. | hlm. 6–7, 9 |

## Gerbang pembuktian sebelum penggunaan lapangan

- **Rig lab:** lakukan uji HDPE/PP pada kupon nyata untuk baseline, cold spot, dan campuran/lembap; catat suhu, energi, hasil fisik, serta kegagalan sensor. PDF mengusulkan 30–50 kupon, bukan bukti bahwa target itu telah tercapai (hlm. 5, 8).
- **Audit lokasi:** identifikasi suplai 1-fasa/3-fasa, penempatan probe dan kabel, kebutuhan isolasi listrik, kondisi Wi-Fi, serta SOP K3 bersama teknisi berwenang. PZEM-004T hanya opsi lab 1-fasa; jangan dipasang pada panel 380 V antar-fasa. Pemasangan dilakukan saat mesin aman sesuai LOTO; safety loop/PID/E-Stop tetap independen (hlm. 3, 8–9).
- **Shadow mode:** kumpulkan data produksi pasif, bandingkan prediksi dengan inspeksi QC, lalu kalibrasi per mesin/material sebelum memberi advisory kepada operator. PDF mengusulkan uji lapangan ≥14 hari dan 100–300 siklus; target ini perlu kesepakatan mitra (hlm. 5, 8).
- **Uji batas dan pemulihan:** verifikasi sensor putus, data tertunda, kegagalan jaringan, fase tak dikenal, massa/QC yang belum tersedia, serta pengiriman ulang gateway. Tidak ada keluaran perangkat lunak yang boleh dianggap sebagai pemutus pemanasan atau pengganti inspeksi keselamatan (hlm. 3–4, 8).

## Keputusan yang perlu divalidasi bersama pemilik proses

1. Definisi awal/akhir siklus, fase pendinginan, dan cara memperoleh massa produk baik tanpa menambah beban operator (hlm. 3–4).
2. Sensor dan metering yang benar-benar boleh dipasang, lokasi tiap zona, laju sampling, serta bukti kalibrasinya (hlm. 3, 5).
3. Ambang per material, ketebalan, mesin, dan definisi HOLD/REJECT; angka contoh pada PDF bukan parameter aman yang berlaku umum (hlm. 3–5).
4. Kebijakan revisi QC, batas regrind, hak akses tenant, masa simpan data, dan pihak yang mengesahkan paspor (hlm. 4, 7, 9).
5. Metode akuntansi karbon/faktor emisi yang disetujui auditor dan ruang lingkup klaim DPP untuk produk serta pasar tujuan. Rujukan regulasi dalam PDF perlu diverifikasi secara terpisah, bukan dianggap sertifikasi kepatuhan (hlm. 2, 6–7).
