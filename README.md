# spritetools
buat ngukur fanta cuy, enak jir gampang

---

# SpriteTool (inti Rust + shell Android)

APK offline kecil: UI web Material 3 di WebView (`android/assets/`, dikerjakan
terpisah), inti native Rust arm64 (`rust/`), shell Java (`android/java/`).
Tanpa Gradle, tanpa dependensi Rust — build sepenuhnya offline.

## Build

```sh
./build.sh        # -> dist/SpriteTool.apk
cd rust && cargo test --offline
```

Toolchain yang dipakai (bisa dioverride lewat env `ANDROID_SDK`, `JDK17`,
`CARGO`, `NDK_VERSION`, `BUILD_TOOLS_VERSION`): SDK di
`~/workspace/tools/android-sdk` (build-tools 36.0.0, platform android-36,
NDK 27.3.13750724), JDK 17 di `~/workspace/tools/jdk17`.
Keystore debug dibuat sekali di `debug.keystore` bila belum ada (jangan
dihapus, supaya APK berikutnya bisa install-over).
Bila `android/assets/index.html` belum ada, build.sh membuat placeholder;
file yang sudah ada tidak pernah ditimpa.

## Bridge JavaScript

Objek bridge terekspos sebagai **`SpriteToolNative`** (alias `NativeBridge`):

| Metode | Keterangan |
|---|---|
| `packJson(json)` | Packer Rust (MaxRects/shelf). JSON in/out, error = `{"error":"..."}` |
| `plistJson(json)` | Generator plist Cocos2d format 2 (Rust). Teks plist atau `{"error":...}` |
| `characterXmlJson(json)` | Generator XML karakter (Rust). Teks XML atau `{"error":...}` |
| `saveBase64(name, base64)` | Simpan ke `Download/SpriteTool/` via MediaStore. Return path relatif atau `"ERROR: ..."` |
| `setLocalhost(bool)` | Start/stop server aset `127.0.0.1:8765`. Return string status |
| `isNativeLoaded()` / `isLocalhostRunning()` | Status |
| `reEngineStatus()` | Auto-lock fitur ReEngine: `unlocked` bila folder `Internal Storage/NarutoSenkiReEngine` terdeteksi, selain itu `locked-nofolder`/`locked-noperm` |
| `requestReEngineAccess()` | Buka Settings izin akses semua file untuk deteksi folder ReEngine |

## Auto-lock fitur eksklusif ReEngine (0.8.0)

Audit vs source asli `Classes/`: dari 29 event hanya **fpsTarget**,
**setMonGo**, dan **setCinematic** yang eksklusif NarutoSenki ReEngine
(26 event lain + 16 setCommand + 19 varian hit = asli game, bebas).
Ketiganya default terkunci (chip 🔒, panel fpsTarget nonaktif, tidak
bisa ditambah, tidak ikut export XML; data project tidak dihapus) dan
terbuka otomatis bila folder `NarutoSenkiReEngine` terdeteksi di
Internal Storage. Deteksi ulang saat aplikasi dibuka/resume/fokus.
Tanpa izin akses semua file folder tidak bisa dideteksi, jadi banner
terkunci menyediakan tombol izin; sesudah izin diberikan dan kembali
ke aplikasi, deteksi jalan lagi otomatis.

### packJson

```json
// input (default: padding 2, maxSize 2048, allowRotate true, pot false, algorithm "maxrects")
{"frames":[{"name":"a.png","w":64,"h":32}],"padding":2,"maxSize":2048,
 "allowRotate":true,"pot":false,"algorithm":"maxrects"}   // atau "shelf"
// output — w/h placement = ukuran terpasang (tertukar bila rotated);
// padding dijaga antar frame dan di semua tepi
{"width":68,"height":36,
 "placements":[{"name":"a.png","x":2,"y":2,"w":64,"h":32,"rotated":false}]}
```

### plistJson

Input: `{"texture":"sheet.png","width":256,"height":128,"frames":[{name,x,y,w,h,rotated,offsetX,offsetY,sourceW,sourceH,sourceX,sourceY}]}`.
`w`/`h` = ukuran terpasang dari packer; rect `frame` di plist menyimpan
ukuran tak-terputar (sesuai konvensi Cocos2d).

### characterXmlJson

Input: `{"character":"Gojo","animations":[{"name":"Idle","frames":[{"frameName":"G_01.png","delay":0.1,"events":[{"name":"setCommand","value":"..."}]}]}]}`.

## Shell Android

- `app.spritetool`, label SpriteTool, minSdk 29, targetSdk 36, portrait,
  izin INTERNET hanya untuk localhost.
- WebView fullscreen memuat `file:///android_asset/index.html`, JavaScript +
  DOM storage aktif, file chooser `<input type="file">` termasuk multiple.
- Dynamic color Monet (Android 12+): CSS variables `--accent`, `--accent2`,
  `--surface`, `--on-surface`, `--bg`, `--dark` di-inject ke `:root` setelah
  halaman termuat dan saat uiMode berubah; event `spritetool-theme` juga
  di-dispatch. Mode gelap mengikuti sistem.
- Localhost: `setLocalhost(true)` menyajikan assets di
  `http://127.0.0.1:8765/`. Dari laptop: `adb forward tcp:8765 tcp:8765`
  lalu buka alamat itu di browser laptop (loopback saja, tidak terekspos
  ke jaringan lokal).

## Struktur

```
rust/                 crate cdylib libspritetool.so (nol dependensi)
  src/pack.rs         MaxRects (Best Short Side Fit) + Basic shelf
  src/generate.rs     plist Cocos2d + XML karakter
  src/json.rs         parser JSON minimal
  src/jni.rs          JNI manual (tanpa crate jni), modified UTF-8 benar
android/
  AndroidManifest.xml
  java/app/spritetool/  MainActivity, NativeBridge, LocalhostServer
  res/                tema light/night, ikon adaptif pixel-S
  assets/             UI web (di luar cakupan dokumen ini)
build.sh              Rust -> strip -> aapt2 -> javac -> d8 -> zipalign -> apksigner
dist/SpriteTool.apk   hasil build
```

## Project .stprj + auto-save (0.2.0)

- Buka pertama kosong (tidak ada data contoh).
- `.stprj` = ZIP berisi `project.json` + `frames/NNNN.png`: gambar asli tiap
  frame, kategori, offset, event, actions/hitbox XML, pengaturan pack.
- Auto-save ke IndexedDB tiap perubahan (debounce), dipulihkan saat dibuka
  lagi. Save manual menulis `.stprj` ke `Download/SpriteTool/`, Buka Project
  membaca `.stprj`. Delete Project mengosongkan project + membersihkan
  auto-save.

## Base XML fondasi + Shadow Offset (0.4.0)

- Export XML memakai fondasi Hashirama asli Rifky: 20 action
  (Idle..skill12) dengan date persis, isi frame dikosongkan lalu diisi
  frameName/event pengguna per kategori. `attackType` Idle kosong di
  fondasi, terisi nama karakter dari kolom Nama karakter saat export
  (nama sama dengan file `Nama.png/.plist/.xml`). Kategori di luar
  fondasi (Lainnya) ditambah di akhir dengan pola sama.
- Toggle **Shadow Offset** di Editor: frame sebelumnya sekategori
  digambar sebagai siluet ungu transparan di belakang frame aktif,
  anchor Sumbu/Kaki-nya ditempel persis ke anchor frame aktif sebagai
  tolak ukur penyelarasan offset. Frame pertama menampilkan petunjuk
  tidak ada frame sebelumnya. Keadaan toggle tersimpan di project
  (.stprj + auto-save).

## fpsTarget per action (0.5.0)

- Event baru `fpsTarget` di panel chip XML (29 event) dengan popup info,
  plus kartu **fpsTarget action aktif** (Set/Hapus) di tab XML.
  Setelan per action/skill, bukan per frame.
- Opsional: tanpa fpsTarget action berjalan **10 fps bawaan game** dan
  export **tidak menuliskan** fpsTarget untuk action itu. Hanya action
  yang diset yang mendapat `<eventName type="fpsTarget">15</eventName>`
  sekali di awal `<frame>` action tersebut (15 = smooth).
- Animasi memakai fpsTarget action aktif (atau bawaan 10) sebagai
  kecepatan putar; slider hanya uji manual sementara yang menimpa,
  label sumber fps selalu menunjukkan mana yang aktif, dan ada tombol
  kembali ke fpsTarget/bawaan. Ganti kategori mereset uji manual.
- Import/“Terapkan XML” membaca fpsTarget per action (termasuk
  skill06–12 fondasi) dan export ulang mempertahankannya; action tanpa
  fpsTarget di teks berarti tidak diset. Nilai invalid (bukan angka,
  0, negatif, >120) ditolak/diabaikan tanpa mengubah data.
- Tersimpan di `.stprj`/auto-save (`fpsTargets`) dan ikut undo/redo.
  Project lama yang menyimpan fpsTarget sebagai event per frame
  diangkat otomatis jadi setelan per action saat dibuka.

## Zoom Animasi + Sheet sebelumnya overlay (0.6.0)

- Tab Animasi: pinch zoom, pan satu jari, wheel, ketuk dua kali reset,
  plus tombol − / persen / + di canvas (persen = reset 100%). Transform
  berpusat di anchor offset, jadi anchor tetap titik pusat putaran saat
  dizoom; onion skin ikut. Ganti kategori mereset zoom.
- Toggle Editor berganti nama **Sheet sebelumnya** (dulu Shadow Offset;
  key project `shadowOffset` dipertahankan supaya .stprj/auto-save lama
  tetap terbaca): frame sebelumnya sekategori digambar sebagai gambar
  ASLI-nya, transparan (alpha 0,55), sebagai overlay lapisan paling atas
  menimpa frame yang sedang diukur, anchor ditempel sejajar frame aktif,
  dengan garis putus-putus + label nama. Bukan siluet lagi, supaya
  titik/point karakter sebelumnya terlihat jelas. Frame pertama
  menampilkan petunjuk tidak ada frame sebelumnya.
