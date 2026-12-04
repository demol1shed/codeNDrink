# SPEC.md — "Robot musun?" Teknik Şartname ve Faz Planı

## 0. Temel Tasarım Kuralı (tüm aşamaları ve tüm geliştiricileri bağlar)
Bu CAPTCHA **geçilemez**: kullanıcı hiçbir zaman "doğrulanmış" olmaz, "bitti" ekranı yoktur. Şaka budur.

* **Challenge'lar sürekli ve rastgele döner.** Ekibin seçtiği challenge havuzundan (`registry.ts`) bir aşama rastgele seçilir; bitince (`onPass`) ya da başarısız olunca sıradaki yine rastgele seçilir. Sabit sıra yoktur, aynı aşama art arda bile gelebilir, döngü sonsuzdur.
* **`onPass` artık "CAPTCHA geçildi" demek değildir**, yalnızca "bu challenge bitti, havuzdan yenisini ver" demektir. Durum (şüphe puanı, toplam deneme, geçen süre) tur boyunca birikir.
* **Her aşama tekrar tekrar mount edilebilir.** Aşama bileşeni kendi state'ini mount'ta sıfırlar ve içeriğini (doğru hücre, hedef değer, yönerge vb.) her mount'ta rastgele üretir; sabit cevap tutmaz.
* **`HumanityCertificate` final değil, ara ekrandır (karar: ara ekran).** Her `CERTIFICATE_EVERY = 5` tamamlanan challenge'dan sonra araya girer: konfeti, süre, deneme, insan yüzdesi gösterilir, ama sonuç her zaman yetersizdir ("sertifika basılamadı"). **"Tekrar Kanıtla"** butonu challenge döngüsüne geri döner. Sabit `App.tsx`'te tutulur, aralığı değiştirmek tek satırdır.

## 1. Teknoloji Yığını (Stack) ve Zorunlu Kısıtlar
Bu proje, **"Code and Drink"** yarışma sunucusunun kurallarına %100 uyumlu olacak şekilde tasarlanmıştır:

* **Dil ve Çatı:** React + TypeScript (AI Studio standart Vite yapısı; kökte `index.html`, giriş noktası `<script type="module" src="/index.tsx"></script>`).
* **Yönlendirme (Routing):** `react-router-dom` **YASAKTIR**. Ekranlar ve aşamalar arası geçiş tamamen React `useState` ile `App.tsx` üzerinden yönetilir.
* **İzinli NPM Paketleri (YALNIZCA BUNLAR):**
  * `react`, `react-dom`
  * `lucide-react` (ikonlar)
  * `motion`, `framer-motion` (animasyonlar)
  * `clsx`, `tailwind-merge`, `tailwindcss` (stil)
  * `canvas-confetti` (final kutlaması)
* **Stil ve Fontlar:** `index.css` içinde `@import "tailwindcss";` (Tailwind v4) ve gerekirse `@theme` kullanılır. `@plugin`, `@config` ve `tailwind.config` kullanılmaz. Dış font/CDN yasaktır; sistem fontları (`system-ui, sans-serif` ve `ui-monospace, SFMono-Regular, Menlo, monospace`) kullanılır.
* **Medya ve Ses:** Dış URL/CDN yasaktır. Görseller `public/` altında yerel dosya (`.png`, `.jpg`, `.webp`, `.svg`) veya inline SVG/Canvas ile üretilir. Ses efektleri `AudioContext` (Web Audio API) ile koddan üretilir.
* **Tarayıcı Kısıtları:** `alert()`, `confirm()`, `prompt()`, `fetch()`, `eval()`, Web Worker, kamera/mikrofon erişimi kesinlikle kullanılmaz. Tüm formlar `event.preventDefault()` ile işlenir; bildirimler özel React modal/toast bileşenleriyle gösterilir.

---

## 2. Çakışmasız Çalışma Mimarisi (3 Geliştirici)
**Ali Kaan**, **Arda** ve **Doğukan** birbirinin dosyasına dokunmadan paralel çalışır. Her aşama `src/types/captcha.ts` içindeki `StageProps` arayüzünü uygular ve yalnızca **Faz 2**'de `src/stages/registry.ts` dosyasına tek satırla eklenir.

```text
/
├── index.html                     # Giriş HTML (<script type="module" src="/index.tsx"></script>)
├── index.tsx                      # React root render
├── index.css                      # @import "tailwindcss"; ve @theme ayarları
├── App.tsx                        # State tabanlı aşama yöneticisi
├── captchaFikirleri.txt           # Fikir referans dosyası
├── CLAUDE.md                      # Yarışma kuralları ve ekip kılavuzu
├── SPEC.md                        # Bu doküman
├── public/
│   └── images/
│       └── arda/                  # SADECE Arda (Yerel görseller - boşluksuz, Türkçe karaktersiz)
└── src/
    ├── types/
    │   └── captcha.ts             # Faz 0 (Ortak kontrat - kilitli)
    ├── utils/
    │   ├── cn.ts                  # Faz 0 (clsx + tailwind-merge)
    │   └── audio.ts               # Faz 0 (Web Audio API ses efektleri)
    ├── components/
    │   ├── layout/                # SADECE Ali Kaan (HUD, 10$ Butonu, Özel Modal/Toast)
    │   └── certificate/           # SADECE Doğukan (Final Sertifikası)
    └── stages/
        ├── registry.ts            # Faz 2'de herkes kendi aşamalarını tek satırla kaydeder
        ├── ali-kaan/              # SADECE Ali Kaan
        ├── arda/                  # SADECE Arda
        └── dogukan/               # SADECE Doğukan
```

---

## 3. Faz 0 — Ortak İskelet ve Kontratlar (Kurulum)
> **Sorumlu:** Tek seferde kurulup ekiple paylaşılır (Ali Kaan).
> **Amaç:** Faz 1 başlamadan önce tüm ortak tipleri, ses altyapısını ve temel kabuğu sabitlemek.

1. **Giriş ve Stil Dosyaları:** `index.html`, `index.tsx` ve `index.css` (`@import "tailwindcss";` + sistem fontları) oluşturulur.
2. **Ortak Tip Kontratı (`src/types/captcha.ts`):**
   ```ts
   export interface StageResult {
     attempts: number;
     timeSpentMs: number;
     note?: string;
   }

   export interface StageProps {
     onPass: (result?: StageResult) => void;
     onFail: (reason: string, suspicionDelta?: number) => void;
     onInteraction?: () => void;
   }
   ```
3. **Yardımcı Araçlar:**
   * `src/utils/cn.ts`: `clsx` + `tailwind-merge` birleştiricisi.
   * `src/utils/audio.ts`: Harici dosya gerektirmeyen `AudioContext` tabanlı ses fonksiyonları (`playBoing`, `playFailTrombone`, `playTick`, `playSuccess`).
4. **State Tabanlı Akış (`App.tsx`):** §0'daki rastgele ve sonsuz döngüyü yönetir; `suspicionScore`, `totalAttempts` (hatalı deneme sayısı) ve `elapsedMs` tur boyunca birikir.

**Faz 0 kararları:**
* Şüphe puanı 50'den başlar; `onFail` `suspicionDelta` (varsayılan 10) ekler, `onPass` 5 düşürür; 0–100 arasında kalır.
* Animasyon için yalnızca `motion` kullanılır (`import { motion } from 'motion/react'`).
* `onPass` ve `onFail` ikisi de challenge'ı bitirir (§0): `App.tsx` rastgele yenisini mount eder, hata mesajı toast olarak görünür. Aşama içinde tekrar denenecek bir adım için `onFail` çağrılmaz.
* `onPass`/`onFail` her render'da yeni referans alır; aşamalar bunları effect dependency listesine koymamalı (gerekirse ref'te tutun).
* Aşama bileşenleri `default export` edilir. `registry.ts` kayıtları `StageDef`, sertifika prop'ları `CertificateProps` tipindedir (`src/types/captcha.ts`).
* `canvas-confetti` varsayılan olarak Web Worker kullanır; sunucuda çalışmadığı için `confetti.create(canvas, { useWorker: false })` kullanılmalıdır.
* Yerel geliştirme: `npm install`, `npm run dev`, `npm run typecheck`. `package.json`, `tsconfig.json` ve `vite.config.ts` yarışma sunucusunda dikkate alınmaz.

---

## 4. Faz 1 — Paralel Geliştirme (Sıfır Çakışma)

### A. Ali Kaan — Global Kabuk, "10$ Ver" Trolü ve UI İşkenceleri
**Sahiplik:** `src/components/layout/` ve `src/stages/ali-kaan/`

1. **Global Kabuk & HUD (`src/components/layout/GameShell.tsx`):**
   * Köşede canlı **Şüphe Metre** (`Robotluk Olasılığı: %XX`) ve **Harcanan Ömür Sayacı**.
   * Alaycı hata bildirimleri (toast) ve tarayıcı `alert()` yerine özel React modal altyapısı.
   * Standart laptop ekranına (`1280x720`) taşmadan sığan merkezi düzen.
2. **Global "10$ Ver İnsan Ol" Bileşeni (`src/components/layout/TenDollarBait.tsx`):**
   * Her aşamada ekranda aşırı rahatsız edici, yanıp sönen ve dikkat dağıtan **"Sadece 10$ Ver, Direkt İnsan Ol!"** butonu/banner'ı.
   * Dış ödeme API'si yasak olduğu için tıklandığında sayfa içi sahte/trol bir React modalı açar (*"Kart reddedildi: Botlara taksit yapmıyoruz"* vb.).
3. **Aşama 1 — Kaçan ve Şüpheci Checkbox (`src/stages/ali-kaan/RunawayCheckboxStage.tsx`):**
   * Gerçekçi "Ben robot değilim" kutusu; imleç yaklaştıkça yana kaçar, kenarlardan seker (`framer-motion` ile akıcı hareket).
   * Yakalanıp tıklandıktan sonra tik kendi kendine silinir ve *"Emin olamadım, bir daha bas"* uyarısı verir. Klavyeyle (`Tab + Space`) erişilebilirlik korunur.
4. **Aşama 2 — Ters Psikoloji & Gizli Nokta (`src/stages/ali-kaan/ReversePsychologyStage.tsx`):**
   * Ekranın %80'ini kaplayan yanıp sönen **"EVET, BEN BİR ROBOTUM"** butonu.
   * Gerçek "İnsanım" seçeneği, sayfanın altındaki gizlilik politikası metninin içinde 6 puntoluk tek bir noktalama işaretine gizlenir.

---

### B. Arda — Görsel, Optik ve Kişisel Sorgulama Aşamaları
**Sahiplik:** `src/stages/arda/` ve `public/images/arda/`

1. **Aşama 3 — Aşırı Spesifik Görsel Seçimleri (`src/stages/arda/AbsurdGridStage.tsx`):**
   * Klasik 3x3 görsel ızgarasında absürt yönergeler: *"Trafik lambası olmayan ama olsaydı yakışacak kareler"*, *"Hafif melankoli barındıran kareler"*, *"Şifresi '123456' gibi duran kişiler"* veya *"Hangisi aslında kek?"*.
   * Görseller `public/images/arda/` altında yerel dosya veya inline SVG olarak tutulur.
2. **Aşama 4 — Micro-Fark Gridler (`src/stages/arda/MicroDiffGridStage.tsx`):**
   * 3x3 veya 4x4 ızgarada tamamen inline SVG ile çizilmiş trafik lambaları.
   * Bir tanesinin genişliği diğerlerinden tam **2 piksel** daha geniştir; kullanıcıdan bunu bulması istenir. Yanlış seçimde `onFail` ile alaycı hata tetiklenir.
3. **Aşama 5 — "Bu Adam Kim?" (`src/stages/arda/DoYouKnowHimStage.tsx`):**
   * `public/images/arda/gizemli-adam.jpeg` (ekibin koyduğu yerel fotoğraf) ekranda gösterilir.
   * 6 şık (Mustafa Eren Okumuş, Doğu Karagöz, Doğukan Kamyoncu, Yusuf Efe Taşdelemeyen, Arda Kaan Taşer, Kenan İmirzalıoğlu) her mount'ta rastgele sıralanır. Doğru cevap **Kenan İmirzalıoğlu**.
   * Doğru cevap hemen `onPass` çağırır (sıradaki rastgele challenge'a geçilir, tamamlama/kutlama ekranı yok, toast çıkmaz). Yanlış cevap yalnızca "denileni yapsana lan hamsi kafalı" toast'ıyla `onFail` çağırır.

---

### C. Doğukan — Fizik, Zamanlama ve Final Ödülü
**Sahiplik:** `src/stages/dogukan/` ve `src/components/certificate/`

1. **Aşama 6 — Hızlanan 10 Saniye Countdown (`src/stages/dogukan/SabotageCountdownStage.tsx`):**
   * `10.00` saniyeden geriye sayan sayaç.
   * Her mouse hareketi, tıklama veya klavye girişinde geri sayım ivmelenerek hızlanır. Kullanıcı hareket etmeden sabırla bekleyerek (veya doğru anda durarak) aşamayı geçer.
2. **Aşama 7 — Sapan Kaydırıcı / Slingshot Slider (`src/stages/dogukan/SlingshotSliderStage.tsx`):**
   * Angry Birds fırlatma mekaniği: Kullanıcı kaydırıcıyı geriye çekip bırakır; `requestAnimationFrame` tabanlı fizik/sürtünme simülasyonuyla imleç ileri fırlar.
   * Hedef, tam olarak istenen ondalık sayı değerinin (örn. `73.42` ± küçük tolerans) üzerine denk getirmektir. Klavye desteği (basılı tutup bırakma) eklenir.
3. **Ara Ekran — Saçma İnsanlık Sertifikası (`src/components/certificate/HumanityCertificate.tsx`):**
   * Her `CERTIFICATE_EVERY` challenge'da bir (bkz. §0) `canvas-confetti` ile kutlama yapar; final değildir, CAPTCHA geçilmez.
   * Toplam geçen süre, başarısız deneme sayısı, hesaplanan insan olma yüzdesi (örn. `%68.4`, her zaman geçme eşiğinin altında), tahmini sinir seviyesi ve **"Tekrar Kanıtla"** butonu (challenge döngüsüne döner).

---

## 5. Faz 2 — Entegrasyon ve Tırmanış (Escalation) Akışı
> **Sorumlu:** 3 geliştirici sırayla `src/stages/registry.ts` dosyasını günceller.

Sabit sıra yoktur (bkz. §0). `registry.ts` aşağıdaki challenge **havuzunu** tutar, `App.tsx` havuzdan rastgele seçer ve her `CERTIFICATE_EVERY` challenge'da bir `HumanityCertificate` ara ekranını gösterir (havuza girmez):
* `RunawayCheckboxStage` (Ali Kaan)
* `AbsurdGridStage` (Arda)
* `MicroDiffGridStage` (Arda)
* `SabotageCountdownStage` (Doğukan)
* `DoYouKnowHimStage` (Arda)
* `SlingshotSliderStage` (Doğukan)
* `ReversePsychologyStage` (Ali Kaan)

---

## 6. Faz 3 — Yarışma Kuralları Denetimi ve Teslim
ZIP paketi alınmadan önce aşağıdaki kontroller eksiksiz yapılır:
* **Paket Kontrolü:** Tüm `.ts` ve `.tsx` dosyalarında izinli 9 paket dışında hiçbir npm import'u olmamalı.
* **Dış Kaynak Kontrolü:** Hiçbir `.html`, `.css`, `.ts`, `.tsx` dosyasında `http://`, `https://`, Google Fonts, `@fontsource`, `@plugin`, `@config` bulunmamalı.
* **Yasaklı API Kontrolü:** `fetch`, `XMLHttpRequest`, `WebSocket`, `alert`, `confirm`, `prompt`, `eval`, `new Function`, `process.env`, `import.meta.glob`, `?react`, `?inline` kullanımları sıfır olmalı.
* **Ekran & Erişilebilirlik:** `1280x720` laptop ekranında taşma olmamalı, tüm aşamalar klavyeyle de geçilebilmeli, tarayıcı konsolunda hata bulunmamalı.
* **Dosya & Boyut:** `public/` dosya adları nokta ile başlamamalı, boşluk/`:`/`%`/`\` içermemeli; toplam ZIP boyutu 20 MiB'ın altında olmalı.