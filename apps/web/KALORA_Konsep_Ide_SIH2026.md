# KALORA

> **SUSTAINABLE INDUSTRY HACK 2026 · TRACK 4: GREEN MANUFACTURING & ENVIRONMENTAL TECHNOLOGY**

**Feedstock-Aware Thermal-Energy Context Graph & Deterministic Quality Solver untuk Manufaktur *Upcycling* Plastik Daur Ulang**

| Penyelenggara & Pendanaan | Jangkar Problem Owner & Mentor | Fondasi Arsitektur Tim (O2G-Main) |
|---|---|---|
| STP UPN "Veteran" Jawa Timur · Kemendiktisaintek – LPDP | PT Siklus Karya Global (Robries) · PT Konsulta Semen Gresik | MilkGraph Core · ChainGuard IoT · AquaSeq Slope |

---

## Ringkasan Metrik Utama

| Metrik | Keterangan |
|---|---|
| **35% + 35%** | Fokus Penilaian Utama: **Kemudahan Adopsi** & **Dampak Ekonomi Sirkular** (+30% TKT) |
| **< 2 Jam** | Target Retrofit Non-Invasif (*clamp-on* CT + sensor tepi platen) tanpa hentikan mesin |
| **~2,7×** | Selisih waktu difusi panas inti PP vs HDPE (20 mm) — alasan utama cacat *void* |
| **1.000 VU** | Kesiapan backend Go+PG *audit-ledger* & SSE hub (teruji beban dari core `MilkGraph`) |

---

## 1.1 Posisi Strategis: Melengkapi Hulu-ke-Hilir Tanpa Duplikasi Template

Dalam dokumen *Format Proposal.docx* resmi panitia, **PT Siklus Karya Global (Robries)** dipakai sebagai contoh kasus pemilahan hulu (*SortiCycle AI*). **KALORA** masuk tepat pada tahap **hilir pasca-sortir (konversi termal: *hot-press / compression molding*)** untuk memecahkan tiga masalah nyata industri *upcycling* plastik:

1. Produk cacat akibat gradien panas platen & kadar air/campuran cacahan (*voids, warping, scorching*),
2. Pemborosan listrik berulang akibat *regrind/re-melt*, dan
3. Ketiadaan bukti *Digital Product Passport* (DPP) karbon & asal bahan baku per batch.

### Mengapa KALORA Bukan "Smart kWh Meter Biasa"?

- **PID Bawaan Mesin Buta Spasial:** Kontroler pabrik hanya membaca 1 titik dekat blok pemanas — buta terhadap selisih suhu antar-sudut platen (ΔTmax > 12°C), putusnya elemen heater paralel, atau uap air bahan baku.
- **Konteks Bahan Baku × Termal × Daya:** KALORA mengikat QR batch cacahan (jenis HDPE/PP & status kering) dengan suhu multi-zona dan profil kWh nyata dalam satu *Context Graph*.
- **Prediksi Tengah Siklus (Sebelum Cetak Dibuka):** Solver deterministik menghitung *Core Cure Index* zona terdingin dan memberi instruksi pasti ke operator (mis. tambah *dwell* atau siklus *venting* uap air).

### Kejujuran Ilmiah & Batasan Data (Bab 2.1 Kode Etik)

- **Acuan Terverifikasi:** Sifat termofisika HDPE/PP, tarif listrik industri PLN I-1/I-2 (Rp 1.444,70/kWh), faktor emisi grid Jamali (0,84–0,88 kg CO₂e/kWh), dan skema dataset `Zenodo 20309380/20322729` & `airtlab` diverifikasi langsung.
- **Proyeksi Bisnis Ilustratif:** Angka tonase, persentase *reject*, dan penghematan Rupiah pada dokumen ini adalah **skenario simulasi ilustratif** yang wajib dikalibrasi saat *Problem Owner Clinic* & wawancara 3–5 pelaku nyata pada Bulan 2.
- **Transparansi Dataset Awal:** Dataset publik *injection molding* dipakai murni untuk uji pipeline algoritma anomali (*Domain-A*), bukan diklaim sebagai akurasi final mesin *hot-press* Robries.

> ### ⚠️ Daftar Catatan Kepatuhan Sebelum Submit (Deadline Proposal: 25 Desember 2026)
>
> 1. Konfirmasi ke panitia soal kontradiksi syarat anggota UPNVJT (website `/faq` menyebut *tanpa kewajiban anggota UPNVJT*, sedangkan PDF Bab 9 masih menulis wajib afiliasi).
> 2. Siapkan uji lab skala mini *hot-press* 30–50 kupon HDPE/PP + rig ESP32 sebelum 25 Desember agar syarat **TKT 3–4 (uji skala lab)** terpenuhi sah secara fisik & digital.

---

## 02. Problem Statement Canvas & Akar Masalah Fisika-Ekonomi

### Rumusan Masalah Baku (Format Siapa – Masalah – Dampak – Alasan, Bab 6.1)

Produsen material *upcycling* dan IKM pengolahan plastik daur ulang di Jawa Timur (studi kasus jangkar: PT Siklus Karya Global / Robries) menghadapi ketidakstabilan profil termal multi-zona dan konsumsi daya spesifik (*Specific Energy Consumption* / SEC) selama proses pelelehan serta pengepresan akibat variasi viskositas leleh (*melt viscosity*), campuran polimer HDPE/PP, dan sisa kelembapan cacahan plastik pascakonsumsi, yang berdampak pada tingginya risiko produk cacat (*warping*, *void*, atau gosong), pemborosan pencacahan-lebur ulang (*regrind*) yang menurunkan kualitas rantai polimer serta menggandakan konsumsi listrik & emisi Scope 2 per kg produk jadi, dan penting diselesaikan sekarang karena tekanan margin di tengah tarif listrik industri non-subsidi (Rp 1.444,70/kWh) serta kewajiban ketertelusuran rantai pasok hijau untuk klien korporasi (PermenLHK P.75/2019 & PROPER) maupun regulasi ekspor (EU ESPR/CPR Digital Product Passport 2026–2028).

### Komponen Canvas (Lampiran A)

| Komponen | Uraian Tervalidasi & Terstruktur KALORA |
|---|---|
| **1. Siapa yang mengalami masalah ini?** | **Segmen Utama (Beachhead):** Produsen papan & furnitur *upcycling* plastik daur ulang (seperti Robries: papan Robries Polymer Sheet 95×40, 100×50, 120×60 cm tebal 10–20 mm dari tutup botol HDPE/PP, tanpa resin sintetis) serta IKM pencetak/ekstruder plastik daur ulang di koridor industri Surabaya–Sidoarjo–Gresik–Pasuruan. |
| **2. Apa masalah spesifiknya?** | Berbeda dari resin murni (*virgin*) yang seragam, cacahan (*flakes*) plastik pascakonsumsi memiliki fluktuasi kadar air sisa pencucian dan campuran titik leleh polimer (HDPE 130–135°C vs PP 160–165°C). Mesin *hot-press* menengah umumnya hanya mengandalkan 1 sensor termostat PID dan timer manual — tidak memantau distribusi panas lintas-sudut platen maupun korelasinya dengan daya listrik aktual dan identitas bahan baku masuk. |
| **3. Apa dampak masalah ini bila dibiarkan?** | **Lingkaran Kegagalan Waste-to-Value:**<br>• **Cacat & Downcycling:** Sudut cetakan kurang panas menghasilkan rongga udara (*void*); area terlalu panas gosong/getas; pendinginan tak simetris memicu melengkung (*warping*).<br>• **Pemborosan Energi Ganda & Degradasi Polimer:** Lembaran gagal yang di-*regrind* & dicetak ulang menghabiskan energi termal kedua (literatur SEC *compression molding* ~0,95–3,20 kWh/kg) sekaligus memutus rantai molekul polimer (*thermo-oxidative chain scission*).<br>• **Kehilangan Nilai ESG:** Tanpa catatan kWh/kg dan massa daur ulang terverifikasi, produk hijau kesulitan membuktikan klaim karbon rendah ke klien B2B. |
| **4. Mengapa penting diselesaikan sekarang?** | • **Mandat Domestik (EPR & PROPER):** PermenLHK No. P.75/2019 menargetkan pengurangan sampah kemasan produsen 30% hingga 2029, sedangkan PROPER Hijau/Emas (Permen LH/BPLH 7/2025) menuntut bukti rantai pasok sirkular terukur.<br>• **Syarat Pasar Ekspor (EU DPP 2026–2028):** Robries mengekspor ke Singapura, Malaysia, Australia, Spanyol, dan Belanda. Di UE, EU DPP Central Registry mulai aktif Juli 2026 disertai implementasi bertahap Construction Products Regulation (EU 2024/3110) & ESPR Furnitur (2028). |
| **5. Bukti / data pendukung yang sudah dimiliki tim** | • **Aset Perangkat Lunak Siap Pakai:** Arsitektur inti MilkGraph-Main (ledger audit *append-only* PostgreSQL ber-trigger anti-ubah, SSE 1.000 koneksi simultan, 3D Twin Three.js, & solver aturan) serta protokol IoT *store-and-forward* `chainguard-app`.<br>• **Data Sekunder & Open-Source:** Tarif PLN I-1/I-2, faktor emisi Jamali, LCA resin *virgin* vs PCR, serta dataset publik Zenodo 20309380/20322729, airtlab, & Mendeley 10.17632/gtnb4j7bfx untuk uji awal pipeline ML. (Data lantai pabrik aktual divalidasi di Bulan 2). |

### Diagnosis Fisika: Mengapa Waste-to-Value Gagal Tanpa Kontrol Termal-Energi Spasial

| 1. Variasi Bahan Baku | 2. Titik Buta PID Tunggal | 3. Cacat & Double Burn | 4. Intervensi KALORA |
|---|---|---|---|
| • HDPE (Tm 130–135°C) tercampur PP (Tm 160–165°C)<br>• Difusi PP 2,7× lebih lambat<br>• Sisa lembab serap 2.260 kJ/kg | • PID hanya baca 1 titik heater<br>• Gradien sudut ΔT > 12–15°C tidak terdeteksi<br>• Heater paralel putus tak ketahuan | • Zona dingin → *Void* / kurang leleh<br>• Zona panas → Gosong / getas<br>• *Regrind* berulang → degradasi polimer & 2× konsumsi kWh | • Array suhu + kWh + QR<br>• *Cure Index* tengah siklus<br>• Instruksi *dwell* / *venting*<br>• QR Carbon Passport |

---

## 03. Arsitektur Teknis: Sensor Non-Invasif hingga Edge-to-Cloud

### Arsitektur End-to-End KALORA (Adaptasi Teruji dari Repo O2G-Main)

| Layer | Komponen | Prinsip |
|---|---|---|
| **L1: Sensor Lapangan (Non-Invasif)** | • 4–8× Ungrounded Type-K + MAX6675/MAX31855 di tepi platen<br>• PZEM-004T (1-Fasa Lab) / 3-Phase Modbus Meter (380V)<br>• Limit Switch langkah press + opsi IR Pyrometer (tutup-buka) | *Zero safety-loop cut / zero operator touch* |
| **L2: Edge Gateway (IP65)** | • ESP32-S3 + RTC DS3231<br>• LittleFS ring-buffer (7 hari)<br>• Store-and-Forward kontrak ChainGuard (`seq` / `ack_seq`)<br>• Scan QR batch cacahan (jenis HDPE/PP & berat kg) | Tahan Wi-Fi mati, nol data hilang |
| **L3: Backend & Solver (Go + PG)** | • Context Graph (`service.go`) + Massa Polimer (`mixture.go`)<br>• Grey-Box Cure Solver + Slope Alert (AquaSeq) + Rules<br>• Ledger Audit Append-Only (`prevent_audit_modification`) | SSE 1.000-conn + FastAPI AI Fallback |
| **L4: UX Dua Persona** | 1) **Operator Lantai:** Traffic-light 1 aksi + 3 tombol fisik QC<br>2) **Supervisor & ESG:** 3D Twin Heatmap platen, SEC kWh/kg & QR DPP | *Zero-typing shopfloor* |

### 3.1 Pemilihan Komponen Hardware & Rekayasa Anti-Gagal Lapangan

| Subsistem | Spesifikasi Terpilih | Pemasangan Mekanikal & Elektrikal | Celah Teknis yang Dihindari |
|---|---|---|---|
| **Array Termal Platen (4–8 Zona)** | Ungrounded Type-K (selubung SUS316 + braided fiberglass ≥400°C) + MAX6675 (TKT 3–4) → MAX31855/RS-485 (TKT 5–6) | Dipasang pada lubang samping tepi platen (*side-drilled pocket* 15–25 mm + pasta termal) atau braket magnet SmCo di bibir luar platen; kabel platen atas lewat *drag-chain* mengikuti selang hidrolik. | **TERHINDAR** probe *grounded* memicu *ground-loop* di MAX6675; magnet neodymium biasa (NdFeB) hilang daya magnetnya di atas ~80°C (SmCo tahan 250–350°C); posisi tepi membuat operator tak menyentuh kabel saat masukkan cetakan. |
| **Metering Listrik (Non-Invasif)** | **Lab (1-Fasa):** PZEM-004T v3.0<br>**Pabrik (3-Fasa 380V):** Industrial DIN-Rail Meter Modbus RS485 + 3× Split-Core CT 100A | CT tipe jepit dipasang di dalam panel MCB/SSR eksisting pada fasa L1/L2/L3 tanpa memutus kabel daya; RS485 masuk ke ESP32 via isolator galvanik. | **KRITIS:** PZEM-004T hanya aman ≤260V 1-fasa (jebol jika kena 380V antar-fasa!). Untuk 3-fasa pabrik wajib pakai DIN-Rail Modbus meter. Menghindari pula non-linearitas ADC internal ESP32 pada SCT-013 mentah. |
| **Deteksi Siklus & Suhu Mold** | Limit switch induktif pada langkah press + opsi IR Pyrometer (ε=0,95) & pressure transducer | Limit switch membaca status `OPEN` / `CLAMPED` / `COOL_TRANSFER` secara otomatis; IR mengarah ke tepi samping cetakan saat proses pindah ke *cold press*. | Menghilangkan kebutuhan input timer manual oleh operator; memisahkan fase *idle* open-platen (boros listrik) dari fase tekan efektif. |
| **Filter Noise & Edge Gateway** | ESP32-S3 + RTC DS3231 + filter RC 0,1 μF di pin T+/T- + enklosur IP65 | Ditempel di luar zona radiasi panas (<50°C); menyimpan buffer lokal saat offline dan menguras antrean via `seq`/`ack_seq` begitu koneksi pulih. | Mencegah bacaan palsu akibat *switching* kontaktor/SSR mesin press dan menjamin nol kehilangan data di sudut gudang ber-Wi-Fi lemah. |

### 3.2 Mengapa Gradien Spasial + Tanda Tangan Daya Jauh Mengungguli Termostat PID

```text
Difusi Konduktif Inti   : τ_diff = (d/2)² / α ,  dengan α = k / (ρ · Cp)
Keseimbangan Kalor Siklus: E_eff  = m·cp·ΔT + m·ΔHf + m_air·h_fg
```

1. **Difusi Polimer Tebal (20 mm)**
   Berdasarkan sifat termofisika literatur, difusivitas termal HDPE (α ≈ 2,15×10⁻⁷ m²/s) memberi waktu difusi τ ≈ 465 dtk, sedangkan PP (α ≈ 8,0×10⁻⁸ m²/s) mencapai τ ≈ 1.250 dtk (~2,7× lebih lambat menembus inti). Jika setpoint memakai durasi HDPE pada bahan PP, inti papan belum menyatu sempurna.

2. **Isolasi Elemen Heater Putus**
   Bila 1 dari 4 bank pemanas putus, PID tetap mempertahankan suhu titik sensor dengan memaksa elemen lain bekerja keras. KALORA langsung mendeteksi kombinasi ΔTmax > 12°C + penurunan daya aktif ~25% pada fase L tertentu sebelum 11–22 kg papan rusak.

3. **Deteksi Bahan Lembab (Venting)**
   Kadar air sisa pencucian menguap pada >100°C (menyerap kalor laten 2.260 kJ/kg) sehingga kurva naik suhu (dT/dt) melambat meski daya listrik penuh. Sistem otomatis menyarankan siklus *breathing/venting* pelepas uap sebelum tekan penuh.

---

## 04. Context Graph, Constraint Solver & UX Lantai Produksi

Prinsip arsitektur yang diwarisi langsung dari MilkGraph-Main adalah pemisahan tugas yang tegas:

> "Context Graph menyimpan fakta ber-*provenance*, Solver deterministik mengambil keputusan tanpa halusinasi, dan AI menerjemahkan hasil hitungan menjadi panduan operator berbahasa Indonesia."

### Skema Typed Context Graph KALORA (Batch Lineage + Thermal-Energy + Closed-Loop Regrind)

| Node | Atribut Utama |
|---|---|
| `FeedstockBatch` | Supplier, HDPE/PP, massa kg, lembab % |
| `ShredPrepLot` | Rasio campuran, `regrind_cycles`, QR |
| `PressCycle` | ΔT_max, E_kWh, t_soak, Core Cure_Index (0..1) |
| `CoolingStation` | Transfer ≤120 s, clamp hold <75°C |
| `PolymerLot` | SKU 120×60×10, PASS / HOLD / REJ |
| `CarbonPassport` | Scope2 kgCO2e, Audit Hash QR |
| `ThermalZone[1..4]` | T_curr, dT/dt slope, Health: OK/OPEN |
| `PowerFeeder L1-L3` | V, I, kW, PF, kWh, Grid EF Jamali |
| `RejectRegrind (Loop)` | VOID / WARP / SCORCH, Capped ≤25–30% regrind |

**`REGRINDS_INTO` — Jalur Sirkular Tertutup (Maks 2× Lebur Ulang)**

### 4.1 Enam Aturan Emas Solver Deterministik (Adaptasi `rules.go` + `trajectory/engine.go`)

| Aturan Operasional | Ambang Desain (Target Kalibrasi) | Tindakan Solver & Nilai Ekonomi Sirkular |
|---|---|---|
| **1. Gradien Spasial ΔTmax** | Peringatan ramp >10°C; pelanggaran tahanan >12°C (>120 dtk) | Cek silang dengan drop arus fase >15% → tandai `HEATER_ELEMENT_FAULT` & hitung tambahan waktu soak bila zona panas masih di bawah batas gosong. |
| **2. Amplop Termal Polimer** | HDPE: platen 175–190°C (maks 210°C)<br>PP/Mix: platen 190–205°C (maks 230°C) | Otomatis menyesuaikan Cure Index inti terhadap komposisi `ShredPrepLot` agar campuran HDPE/PP tidak kurang matang ataupun hangus. |
| **3. Intensitas Energi (SEI) & Idle** | Lonjakan kWh/kg >+15% baseline; PF < 0,85; daya tinggi saat press terbuka | Memutus pemborosan listrik *idle* antar-batch & mendeteksi kebocoran insulasi atau beban mekanik abnormal. |
| **4. Jendela Pendinginan** | Transfer panas→dingin ≤90–120 dtk; tahan clamp hingga inti <75°C | Mencegah cacat melengkung (*warping*) pasca-tekan akibat penyusutan kristal yang tidak simetris. |
| **5. Neraca Massa & Regrind** | Rasio regrind maks 25–30 wt% (maks 2× lebur ulang) | Mengadaptasi `mixture.go` & `neraca.go` agar scrap yang didaur ulang tidak merusak kekuatan impak produk. |
| **6. Plafon Intensitas Karbon** | Scope 2 dihitung per kg produk lolos QC (`m_good`) | Setiap papan gagal langsung menaikkan angka kg CO₂e/kg_good — menjadikan pengurangan *reject* langsung terhitung sebagai dekarbonisasi. |

### UX Dua Persona (Menjawab Kritik IMK)

- **Mode Operator Lantai Pabrik (Zero-Typing):** Tidak menampilkan grafik 3D atau node graph! Hanya layar status Traffic-Light + 1 kartu aksi singkat + 3 tombol fisik besar IP65 tahan sarung tangan panas: **[LOLOS]**, **[WARP]**, **[VOID]**. Siklus mulai/berhenti terdeteksi otomatis dari arus pompa/pemanas.
- **Mode Supervisor & Teknisi (3D Digital Twin):** Menampilkan peta panas 3D platen di Three.js untuk menemukan posisi elemen rusak secara instan, audit kWh/kg, serta generator QR Carbon Passport.

### Peta Penggunaan Ulang Aset O2G-Main

- **MilkGraph-Main:** Core Go+PG16 (`service.go`, `mixture.go`, `neraca.go`, `rules.go`), tabel audit anti-hapus, SSE hub 1.000 klien, AI explainer + fallback deterministik, & Three.js.
- **chainguard-app:** Kontrak JSON ESP32 `seq`/`ack_seq` & scan QR batch bahan baku.
- **AquaSeq-back & SOPia:** Detektor tren kemiringan (`trajectory/engine.go`) & RAG SOP Bahasa Indonesia.

---

## 05. Strategi Dataset Open-Source & Bukti TKT 3–4 Menuju TKT 5–6

Untuk menghindari klaim palsu di tahap seleksi Bulan 1 (sebelum akses data aktual mitra pada Problem Owner Clinic Bulan 2), tim memisahkan secara tegas antara validasi pipeline algoritma pada dataset publik Domain-A dan uji fisik skala lab *compression hot-press*.

| Sumber Dataset Terverifikasi | Isi & Ukuran Aktual | Kegunaan Sah di TKT 3–4 | Batasan Fisika & Jembatan Kalibrasi |
|---|---|---|---|
| **Zenodo 20309380 & 20322729** (Terbit 21 Mei 2026) | 1.000 batch eksperimen polipropilena (PP): suhu injeksi 180–240°C, tekanan, berat produk, konsumsi energi, waktu siklus, label kelayakan (G/Y/R) + luas cacat permukaan. | Validasi model *trade-off* multi-objektif (Energi vs Waktu Siklus vs Cacat) & integrasi penjelasan SHAP ke modul narasi deterministik. | Ketiganya berasal dari proses *injection/blow molding* (pakai screw & tekanan tinggi), bukan *compression hot-press* statis. Oleh karena itu, model produksi tidak disalin mentah dari dataset ini — melainkan dilatih ulang pada Bulan 2–4 memakai *Grey-Box Physics Descriptors* dari data asli mesin *hot-press* mitra. |
| **GitHub airtlab** (DOI: 10.3390/info13060272) | 1.451 siklus produksi komponen plastik nyata (`data.csv`, pemisah `;`), 13 parameter proses (Melt/Mold Temp, Torque, Cycle Time) + kelas kualitas. | Benchmark klasifikasi anomali multivariat (Random Forest / GBT / MLP) dan pengujian *ingest* CSV ke Context Graph. | *(sama seperti di atas)* |
| **Mendeley Data** (DOI: 10.17632/gtnb4j7bfx) | >30 variabel produksi industri nyata (*injection & blow molding*): parameter mesin, konsumsi material, durasi pendinginan, dan jumlah cacat. | Validasi skema neraca material (`mixture.go`) dan pelacakan konsistensi durasi pendinginan. | *(sama seperti di atas)* |

### Tahap 1: Bukti Nyata TKT 3–4 (Sebelum 25 Desember)

1. **Mini Lab Hot-Press Test Rig** (estimasi modal ~Rp 600 rb–1,2 jt): Pemanas plat terkontrol 1–2 kW + cetakan uji aluminium 10×10×0,8 cm + 4× ungrounded Type-K (MAX6675) + 1× PZEM-004T v3.0 + ESP32.
2. **3 Skenario Uji Lab Nyata (30–50 kupon r-HDPE & r-PP):**
   - **Run A (Baseline Sehat):** Suhu merata 180–185°C → verifikasi ΔTmax, kWh/kg, & kupon datar.
   - **Run B (Simulasi Cold-Spot):** Isolasi/shunt termal di 1 sudut hingga ΔTmax > 15°C → bukti Solver mendeteksi cacat sebelum cetakan dibuka.
   - **Run C (Kontaminasi HDPE/PP & Lembab):** Mencetak campuran 70/30 dan cacahan lembab → merekam anomali kurva daya-suhu & void fisik.
3. **Benchmark Software & Load Test:** Eksperimen ML pada Zenodo 20309380/airtlab + simulasi Wokwi/3D HIL + uji beban 1.000 klien simultan Go/SSE.

### Tahap 2: Kalibrasi & Skala Pabrik TKT 5–6 (Bulan 2–4)

1. **Bulan 2 (Audit Listrik & Shadow Mode):** Bersama PT Konsulta Semen Gresik, audit panel mesin Robries (1-fasa vs 3-fasa 380V) dan tentukan dimensi blok probe tepi.
2. **Bulan 3 (Hardening Industri bersama CV REAM):** Fabrikasi blok probe SUS304/kuningan berisolasi keramik, migrasi ke MAX31855/RS-485 + meter 3-fasa Modbus DIN-rail + boks IP65 + *drag-chain*.
3. **Bulan 4 (Uji Lapangan ≥14 Hari bersama BeData & Robries):** Rekam 100–300 siklus produksi nyata dalam mode pasif untuk kalibrasi Grey-Box Cure Solver, lalu aktifkan *Operator Advisory Mode* & QR Carbon Passport.

> **Catatan Target:** Metrik penghematan aktual (% turun reject & kWh/kg) ditetapkan sebagai target verifikasi Bulan 4 bersama Robries, tidak diklaim lebih dulu di Bulan 1.

---

## 06. Business Model Canvas (BMC v1) & Ekosistem Hilirisasi B2B

Sesuai Bab 6.3 Buku Panduan, pelanggan pembayar awal adalah mitra industri pengolah plastik daur ulang (bukan konsumen akhir rumah tangga), dengan proposisi nilai pelindungan mutu produk daur ulang & bukti ESG.

### Key Partners

- **Robries:** Problem owner & lokasi uji pilot TKT 5–6.
- **PT Konsulta Semen Gresik:** Mentor otomasi & calon mitra integrator B2B.
- **CV REAM & BeData:** Mentor fabrikasi mekanikal & data pipeline.
- **PT LPII & STP UPNVJT:** Pembinaan bisnis, *Teaching Industry*, & Sentra HKI.
- **BRI / Komunal / SPIL / ADUPI / KADIN Jatim:** Akses KUR, modal kerja sewa, & asosiasi IKM.

### Key Activities

- Rakit, uji K3, & kalibrasi kit sensor IP54/IP65.
- Pengembangan Grey-Box Cure Solver & ledger imutabel MilkGraph.
- Validasi lapangan 14+ hari & pengurusan HKI (Hak Cipta + Paten Sederhana).

### Key Resources

- Kode inti MilkGraph (ledger anti-ubah + SSE 1.000 klien) & ChainGuard IoT.
- Dataset kalibrasi kurva termal-daya r-HDPE & r-PP.
- Tim multidisiplin (Teknis, Bisnis, Domain Plastik/K3).

### Value Propositions

- **Retrofit <2 Jam Tanpa Bongkar:** Pasang CT jepit + probe tepi tanpa memutus kabel safety PID.
- **Yield Protection (Waste-to-Value):** Cegah papan void/warp/scorch sebelum buka press & kurangi *regrind* perusak polimer.
- **Kontrol SEC (kWh/kg):** Deteksi *idle heater waste* & putus elemen secara instan.
- **QR Digital Product Passport:** Bukti asal limbah, kWh/kg, & Scope 2 CO₂e anti-manipulasi untuk audit PROPER/EPR & ekspor UE.

### Customer Relationships

- Kalibrasi kurva polimer awal per mesin (*high-touch onboarding*).
- Peringatan otomatis Bahasa Indonesia + 1 kartu aksi operator.
- Laporan bulanan SEC & sertifikat karbon batch.

### Channels

- Pabrik percontohan Robries ke ekosistem pemasok cacahan.
- Mitra integrator industri: PT Konsulta Semen Gresik.
- Demo Day SIH 2026, asosiasi ADUPI, & KADIN Jatim.

### Customer Segments

- **Beachhead:** Produsen *upcycling* plastik B2B/ekspor (Robries).
- **Fase 2:** IKM pencetak, *hot-press*, & ekstruder plastik daur ulang koridor Surabaya–Sidoarjo–Gresik–Pasuruan.
- **Penarik Permintaan (B2B2B):** Brand FMCG/kosmetik (mis. CV Raissa Beauty) butuh kepatuhan EPR P.75/2019 & pembeli ekspor arsitektur/furnitur (SG/MY/AU/ES/NL).

### Cost Structure

~45–50% COGS Kit Hardware (Meter Modbus/CT, Probe Type-K/IR, ESP32, PSU, boks IP65) · ~25% Cloud & R&D (VPS hemat tanpa GPU mahal) · ~25–30% Instalasi, HKI (PNBP DJKI) & Komisi Mitra Kanal.

### Revenue Streams (3 Skema Fleksibel)

1. **Starter (Capex-Light):** Kit Rp 8,5 jt/mesin + SaaS Rp 350 rb/bln
2. **Pro Circular (EaaS Sewa-Pakai):** Pasang Rp 1,5 jt + Rp 950 rb/mesin/bln (nol capex berat IKM)
3. **Enterprise ESG & DPP:** Integrasi Rp 12 jt/lini + Rp 1,75 jt/lini/bln (termasuk portal QR Digital Product Passport)

### 6.1 Sinergi Panel Business Matching (Hari ke-4) sebagai Mesin Pertumbuhan

| Mitra / Narasumber Resmi | Peran Strategis di Ekosistem KALORA | Mekanisme Kolaborasi Konkret |
|---|---|---|
| **PT Siklus Karya Global (Robries)** | Lighthouse Pilot & Penyebar Ekosistem Hulu | Uji coba di mesin *hot-press* Robries → paspor QR DPP meningkatkan daya saing ekspor (SG/MY/AU/ES/NL) → direkomendasikan ke pemasok *flakes* lokal. |
| **PT Konsulta Semen Gresik** (Ir. Irfan Zuchnufudin) | Certified Industrial Channel Partner (EPI) | KALORA fokus pada software analitik & Context Graph; KSG menjadi mitra audit listrik & instalasi panel 3-fasa untuk pabrik skala menengah-besar di Jatim. |
| **BRI** (Umi Hartatik) & **Komunal** (Rico Tedyono) | Akses Pembiayaan IKM (KUR & Modal Kerja EaaS) | BRI KUR Mikro (plafon Rp 10–100 jt, 6%/thn) membiayai IKM pembeli Tier 1; Komunal mendukung modal kerja penyediaan perangkat skema sewa Tier 2 EaaS. |
| **SPIL Ventures** (Sumarny E. Manurung) | Integrasi Logistik & Rantai Pasok Ekspor | Penautan QR Digital Product Passport dari MilkGraph dengan pengiriman kontainer domestik/ekspor material daur ulang. |
| **CV Raissa Beauty** (Farid Sri Lingganingrum) | Validator Sisi Pembeli B2B (Demand-Side) | Menguji apakah sertifikat DPP KALORA membantu merek kosmetik/F&B memenuhi laporan EPR PermenLHK P.75/2019 saat membeli kemasan/display daur ulang. |

---

## 07. Unit Economics, Estimasi BOM & Mekanisme Upsell Karbon DPP

### 7.1 Estimasi BOM 1 Node Kit Industri (Ilustratif)

| Komponen Kit (Per Mesin) | Estimasi Biaya Pasar |
|---|---|
| Meter 3-Fasa Modbus RS485 + 3× Split-Core CT 100A (atau PZEM 1-fasa untuk rig lab) | Rp 1,50 – 2,20 jt |
| 4× Probe Ungrounded Type-K + MAX31855/RS485 + Blok Bracket (atau IR Pyrometer) | Rp 1,80 – 2,50 jt |
| Edge Gateway ESP32-S3 + RTC + Isolator RS485 | Rp 0,75 – 1,10 jt |
| Enklosur IP65, PSU 24V, Fuse 0,5A, Drag-Chain | Rp 0,65 – 0,90 jt |
| Rakit, Kabel Tahan Panas, & Uji Burn-In 24 Jam | Rp 0,60 – 0,80 jt |
| **Total COGS Node (Titik Tengah ~Rp 6,0 jt)** | **Rp 5,30 – 7,50 jt** |

Target skala batch ≥10 unit: COGS turun ke ~Rp 4,5–5,0 jt. Biaya server cloud per mesin dijaga <Rp 25 rb/bln karena Solver & ML berjalan di CPU standar dan LLM hanya dipanggil *on-demand* (tanpa beban biaya AI per detik).

### 7.2 Struktur Harga 3 Tier

| Skema | Biaya Awal | Bulanan | Fokus Nilai |
|---|---|---|---|
| **Tier 1: Starter** (IKM Punya Kas Awal) | Rp 8,5 jt | Rp 350 rb | SEC kWh/kg, alarm idle, laporan PLN (Gross margin kit ~29%). |
| **Tier 2: Pro EaaS** (Zero Heavy Capex) | Rp 1,5 jt | Rp 950 rb | Sewa alat + ganti unit + Solver prediksi reject & venting. |
| **Tier 3: Enterprise** (Ekspor & Korporasi) | Rp 12,0 jt | Rp 1,75 jt | Multi-lini + QR Digital Product Passport + ekspor PROPER/EPR. |

**Mengapa DPP Meningkatkan ARPU 5× Lipat?**
Regulasi EU DPP Central Registry (aktif Jul 2026), Construction Products Regulation (EU 2024/3110), dan ESPR Furnitur (2028) serta kepatuhan PROPER Hijau/Emas & P.75/2019 mendorong pembeli B2B menuntut rekam jejak batch anti-ubah dari ledger MilkGraph.

### 7.3 Proyeksi Ilustratif Unit Economics & Dampak Karbon per 1 Mesin (22 Hari Kerja/Bln)

> **Acuan Publik Terverifikasi:** Tarif PLN I-1/I-2 = Rp 1.444,70/kWh · Faktor Emisi Grid Jamali ESDM = 0,85 kg CO₂e/kWh (rentang 0,84–0,88) · Selisih Embodied Carbon Virgin vs PCR (APR/Franklin LCA): HDPE 1,89 vs 0,56 kg CO₂e/kg; PP 1,84 vs 0,53 kg CO₂e/kg.
>
> **⚠️ ASUMSI SIMULASI — WAJIB VALIDASI BULAN 2**

| Metrik Ekonomi & Emisi per Mesin | IKM Kecil (Konservatif) | Produsen Menengah (Base) | Lini Multi-Shift (Ekspansi) |
|---|---|---|---|
| **Output & Asumsi Baseline Literatur** | 200 kg/hr (4.400 kg/bln); SEC 1,80 kWh/kg · hemat 8% · turun reject 3% | 400 kg/hr (8.800 kg/bln); SEC 1,80 kWh/kg · hemat 12% · turun reject 4% | 800 kg/hr (17.600 kg/bln); SEC 1,50 kWh/kg · hemat 12% · turun reject 4% |
| 1. Hemat Listrik Idle & Termal (PLN) | 633,6 kWh = Rp 915 rb | 1.900,8 kWh = Rp 2,75 jt | 3.168,0 kWh = Rp 4,58 jt |
| 2. Hemat Listrik Re-Melt (Cegah Regrind) | 237,6 kWh = Rp 343 rb | 633,6 kWh = Rp 915 rb | 1.056,0 kWh = Rp 1,53 jt |
| 3. Hindari Biaya Re-Shred / Scrap (~Rp 5 rb/kg) | 132 kg = Rp 660 rb | 352 kg = Rp 1,76 jt | 704 kg = Rp 3,52 jt |
| **Total Manfaat Ekonomi / Bulan** | **Rp 1,92 jt / bln** | **Rp 5,42 jt / bln** | **Rp 9,62 jt / bln** |
| **Payback Tier 1 (Rp 8,5 jt) / Rasio Tier 2** | ~5,4 bln · 2,0× biaya EaaS | ~1,7 bln · 5,7× biaya EaaS | <1,0 bln · Ideal Tier 3 |
| Reduksi Emisi Operasional (Scope 2) | ~8,89 tCO₂e / tahun | ~25,85 tCO₂e / tahun | ~43,08 tCO₂e / tahun |
| Preservasi Karbon Material (Hindari Scrap) | ~2,09 tCO₂e / tahun | ~5,58 tCO₂e / tahun | ~11,15 tCO₂e / tahun |

> **Integritas Akuntansi Karbon:** Pengurangan Scope 2 operasional (kWh) dan preservasi karbon material (scrap dicegah) dipisahkan ketat dari angka total paspor PCR-vs-Virgin (~139 tCO₂e/thn atas 105,6 ton output di skenario Base) agar tidak terjadi penghitungan ganda (*double-counting*) saat audit ESG.

---

## 08. Peta Jalan 5 Bulan, Strategi HKI & Matriks Keselamatan Kerja (K3)

| Fase & Waktu | Target Teknis & TKT | Validasi Bisnis & Sentra HKI | Exit Criteria (Lampiran C) |
|---|---|---|---|
| **Bulan 1: Seleksi** | **TKT 3–4:** Mini lab hot-press (30–50 kupon HDPE/PP) + ESP32 + bench test + uji ML Zenodo/airtlab. | Proposal fokus hilir pasca-sortir; verifikasi afiliasi & komposisi 3 peran tim; inventarisasi klaim kebaruan awal. | ☑ Problem Statement baku<br>☑ Kelengkapan tim<br>☑ Bukti konsep TKT 3–4 |
| **Bulan 2: Validasi** | Audit panel listrik mitra (1-fasa vs 3-fasa 380V) & pemetaan dimensi mesin bersama KSG. | Feasibility 4 aspek, BMC v1, Problem Owner Clinic, 3–5 wawancara IKM/buyer, NDA Bab 2.4, konsultasi Sentra HKI STP. | ☑ Feasibility 4 aspek<br>☑ BMC v1 & 3–5 wawancara<br>☑ Cek regulasi & K3 |
| **Bulan 3–4: Prototipe** | **TKT 5–6:** Rakit boks IP65 + Modbus 3-fasa + MAX31855 + drag-chain (CV REAM); uji lapangan ≥14 hari (BeData, KSG, Robries). | Kalibrasi data nyata menjadi BMC v2 (PT LPII); ajukan Hak Cipta Software (PNBP Rp 200 rb, terbit ~1–2 bln) & Paten Sederhana (PNBP Rp 200 rb). | ☑ Purwarupa TKT 5–6<br>☑ Pengajuan Sentra HKI<br>☑ BMC v2 selesai |
| **Bulan 5: Hack Down** | Demo live sensor, 3D Twin heatmap platen, & pindai QR Carbon Passport hasil uji lapangan. | Pitch Deck 7 bagian, One-Page Investment Profile, & Business Matching (LoI Pilot Robries, MoU KSG, BRI/Komunal). | ☑ Pitch Deck & Profil Bisnis<br>☑ Roadmap hilirisasi<br>☑ Peluang LoI Pilot |
| **Pasca-Program (Bln 6–12)** | Batch produksi awal 5–10 kit bersertifikat panel lokal (TKT 7–8). | Inkubasi IBT STP (Green Cycle), pendirian entitas spin-off, ekspansi klaster IKM lewat KADIN Jatim & ADUPI. | Konversi LoI ke kontrak berbayar & ekspansi 20+ mesin. |

### 8.1 Kepatuhan Keselamatan Kerja (K3 — Bab 2.3 & 2.5: Pelanggaran Berat Berujung Diskualifikasi)

| Kategori Risiko | Bahaya Spesifik di Lapangan & Lab | Rekayasa Teknis & Prosedur Wajib | APD & Perangkat Wajib |
|---|---|---|---|
| **1. Listrik Tegangan Tinggi (220V / 380V)** | Sengatan listrik & *arc flash* di panel press; PZEM-004T meledak jika salah pasang di 380V L-L; lonjakan tegangan jika CT terbuka tanpa beban (*open-secondary*). | Wajib prosedur **LOTO** (Lock-Out Tag-Out) saat MCB OFF oleh teknisi berwenang; gunakan CT berproteksi burden/TVS + fuse 0,5A; isolasi galvanik HV/LV & pakai meter 3-fasa CE/IEC di panel 380V. | Sarung tangan dielektrik, sepatu safety sol karet, kacamata safety, APAR CO₂/ABC (dilarang air). |
| **2. Luka Bakar Termal & Terjepit Hidrolik** | Plat/cetakan 180–240°C menyebabkan luka bakar serius; tangan terjepit langkah press; kabel sensor terpotong gerakan platen. | **Zero-Hand-in-Daylight Policy:** pasang probe hanya saat mesin dingin (≤40°C) & hidrolik terkunci; pemasangan di sisi luar/kantong samping + drag-chain + tak boleh halangi tombol E-Stop. | Sarung tangan Kevlar/kulit tahan ≥250–300°C, apron/baju katun (bukan sintetis), papan tanda panas. |
| **3. Asap VOC & Gas Beracun HCl (PVC)** | Plastik terlalu panas (>250°C) lepas asap VOC; bila tercampur PVC (kode 3), melepas gas HCl korosif & beracun saat dipanaskan! | **Uji Apung (Sink-Float Test) Wajib:** pisahkan plastik di air sebelum uji lab (HDPE/PP mengapung, PVC/PET tenggelam dibuang); uji lab wajib di bawah *fume hood* / exhaust; alarm software potong pemanasan di >215°C. | Respirator half-face cartridge OV/AG (Organic Vapor + Acid Gas), goggle kedap asap, eyewash darurat. |
| **4. Limbah Uji Lab (Bab 2.3)** | Sisa plastik hangus, PVC tersortir, & kain pembersih berminyak menumpuk di ruang uji. | Pisahkan kupon HDPE/PP bersih (untuk dicacah ulang) vs residu hangus ke wadah berlabel sesuai SOP Lab STP UPNVJT. | Wadah limbah terpilah berlabel & log pembuangan lab. |

---

## 09. Playbook Pertahanan 7 Serangan Juri & Rencana Aksi Segera

| Serangan Kritis | Juri & Dosen Penilai / Tahap | Jawaban Teknis & Bukti Kedap Peluru |
|---|---|---|
| **1.** "Ini cuma smart kWh meter + logger suhu ditempeli 3D Twin & label AI!" | Pak Aji (IMK) & Ir. Irfan (PT KSG) · Bln 1–2 | Beda mendasar ada di **Causal Context Graph + Grey-Box Cure Solver:** sensor diikat ke QR bahan baku & siklus press untuk menghitung Cure Index sebelum cetakan dibuka. Operator cukup melihat Traffic-Light 1 aksi; 3D Twin khusus supervisor untuk diagnosa cold-spot. |
| **2.** "Mesin sudah punya PID & thermocouple! Kabelnya nanti putus ganggu operator!" | Dr. Wahyu (Teknik Mesin) · Bln 1–2 | KALORA tidak memutus jalur PID keselamatan. PID hanya baca 1 titik dekat heater, buta terhadap sudut dingin platen. Sensor dipasang di lubang tepi luar platen + drag-chain (atau IR pyrometer non-kontak), nol gangguan ke tangan operator saat masukkan cetakan. |
| **3.** "Dataset Zenodo/airtlab itu Injection Molding, beda fisika dengan Hot-Press!" | Dr. Wahyu & Panel Akademisi · Bln 1 & 5 | Kami tidak menyalin bobot injection molding ke pabrik! Dataset publik dipakai murni menguji pipeline ML & deteksi anomali software; fisika hot-press dibuktikan lewat **Mini Lab Hot-Press Test Rig** (30–50 kupon r-HDPE/PP) sejak TKT 3–4 lalu dikalibrasi di fasilitas mitra Bulan 2–4. |
| **4.** "Di mana Waste-to-Value-nya? Bagaimana kalau cacat gara-gara plastik campur/basah?" | Yasmin, Prof. Rossyda & Robries · Bln 2 & 5 | QR chainguard-app mengikat komposisi bahan (HDPE vs PP vs lembab) ke kurva pemanasan. Uap air memicu anomali dT/dt (kalor laten 2.260 kJ/kg) sehingga sistem menyarankan venting. Cegah reject = selamatkan massa plastik dari downcycling + hasilkan QR Carbon Passport. |
| **5.** "PZEM-004T meledak di panel 380V 3-fasa! WiFi gudang lemot data hilang!" | PT Konsulta Semen Gresik & CV REAM · Bln 2–4 | PZEM-004T hanya dipakai pada uji lab 1-fasa 220V. Di panel pabrik 380V 3-fasa (TKT 5–6), wajib beralih ke **3-Phase Industrial DIN-Rail Modbus Meter + isolator RS485.** ESP32 memakai RTC DS3231 + LittleFS ring-buffer kontrak `seq`/`ack_seq`. |
| **6.** "UMKM plastik margin tipis, biaya AI & IoT lebih mahal dari hematnya!" | Investor (Spil, BRI, Komunal, PT LPII) · Bln 2 & 5 | Solver berjalan di Go/CPU tanpa GPU (cloud <Rp 25 rb/mesin/bln; LLM fallback template). Nilai jual utama adalah menyelamatkan papan cacat bernilai ratusan ribu + akses ekspor via DPP, ditambah opsi sewa Tier 2 EaaS (tanpa capex berat di muka). |
| **7.** "Operator pakai sarung tangan tebal gak bakal ngetik! Bagaimana NDA & HKI?" | Pak Aji, Robries & Sentra HKI · Bln 2–5 | **Zero-typing UX:** siklus dimulai otomatis dari arus, input cukup scan QR + 3 tombol fisik besar. Resep mitra diisolasi per `tenant_id` terenkripsi (Bab 2.4), sedangkan kebaruan HKI difokuskan pada metode fusi sensor termal-daya-bahan untuk komposit daur ulang (Bab 6.6). |

### Checklist Eksekusi Tim Sebelum Deadline Proposal (25 Desember 2026)

1. **Hari Ini / Minggu 1:** Konfirmasi WhatsApp panitia soal syarat anggota UPNVJT (website `/faq` vs PDF Bab 9) + kirim ringkasan arah KALORA ke Pak Aji untuk pengesahan topik Track 4.
2. **Minggu 1–2 (Software & Data):** Fork fondasi MilkGraph-Main + chainguard-app menjadi repo KALORA; jalankan eksperimen ML surrogate pada Zenodo 20309380 + airtlab `data.csv` dan uji simulasi 3D thermal platen.
3. **Minggu 2–3 (Uji Lab TKT 3–4):** Rakit rig uji lab (pemanas 1-fasa + 4× ungrounded Type-K MAX6675 + PZEM-004T + ESP32) dengan menerapkan uji apung anti-PVC & respirator OV/AG; cetak 30–50 kupon uji HDPE/PP (normal, cold-spot, lembab) sebagai Lampiran Bukti TKT 3–4 resmi.
4. **Minggu 3 (Finalisasi Dokumen Proposal):** Susun PDF proposal 10–15 halaman (≤5 MB) lengkap dengan Surat Pernyataan bermeterai Rp 10.000 & kartu identitas tim di portal `app.hackathonupnvjt.id` sebelum 25 Desember 2026.
