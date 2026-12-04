# CLAUDE.md — "Robot musun?" CAPTCHA Projesi

## 1. Proje Özeti ve Bağlam
Bu proje, **"Code and Drink"** yarışması için 3 kişilik bir ekip tarafından geliştirilen React + TypeScript tabanlı bir **"Robot musun?"** testidir.

- **Fikir Kaynağı:** Uygulamada yer alacak CAPTCHA fikirleri ve mekanikleri kök dizindeki `captchaFikirleri.txt` dosyasında yer alır. Yeni bir aşama, görev veya özellik tasarlamadan önce mutlaka `captchaFikirleri.txt` dosyasını oku.
- **Yol Haritası ve Spesifikasyon:** Proje faz faz ilerleyecektir. Her fazın teknik detayları, görev dağılımı ve kabul kriterleri daha sonra oluşturulacak olan `SPEC.md` dosyasında tanımlanacaktır. `SPEC.md` mevcut olduğunda tüm geliştirmeler oradaki faz planına göre yapılır.
- **Teslim ZIP'i (ekip kararı):** ZIP, AI Studio'dan değil bu repodan üretilir (`git archive --format=zip -o robot-musun.zip HEAD -- . ':(exclude).gitignore' ':(exclude)vite.config.ts'`). `git archive` yalnızca izlenen dosyaları alır (`.git`, `node_modules` girmez) ama `.gitignore`'u alır; nokta ile başlayan ad yasak olduğu için dışlama pathspec'i şarttır. `vite.config.ts` yalnızca yerel geliştirme içindir; izinli listede olmayan paketler import ettiği için o da dışlanır. `index.html` ve `index.tsx` repo kökünde durmalıdır.

---

## 2. Yarışma Sistem Promptu (ZORUNLU — BİREBİR)

Bu proje "Code and Drink" yarışması için bir "Robot musun?" testidir. Proje React + TypeScript ile yazılacak. Takım, AI Studio'nun "Download" ile verdiği ZIP'i HİÇ DEĞİŞTİRMEDEN yükleyecek; yarışma sunucusu projeyi kendisi derleyip (npm install veya npm run build çalıştırmadan, hiçbir script veya config dosyası çalıştırmadan) internet erişimi olmayan, sıkı güvenlik kurallı bir statik sunucuda yayınlayacak. Takımın bilgisayarında Node.js olması gerekmez. Aşağıdaki kurallara KESİNLİKLE uy.

PROJE YAPISI
- AI Studio'nun standart React + Vite + TypeScript yapısını kullan: kökte index.html, giriş dosyası index.tsx (veya src/main.tsx), bileşenler .tsx dosyalarında. index.html giriş dosyasını <script type="module" src="/index.tsx"></script> ile yüklemeli.
- YALNIZCA şu npm paketlerini import et: react, react-dom, lucide-react, motion, framer-motion, clsx, tailwind-merge, tailwindcss, canvas-confetti. Sunucuda başka paket YOK; listede olmayan bir paket (ör. axios, @google/genai, react-router-dom, recharts, three, @fontsource/*) derlemeyi durdurur. Yönlendirme gerekiyorsa ekranları state ile değiştir.
- Kendi dosyalarını göreli yolla (./components/Robot) veya @/ ile içe aktar. Görseller, fontlar, JSON ve CSS dosyaları import edilebilir; public/ klasöründeki dosyalar sitenin köküne kopyalanır.
- Sunucu vite.config, tsconfig paths, postcss/tailwind config, Vite eklentisi ve package.json script'lerini ÇALIŞTIRMAZ. import.meta.glob, "?react"/"?inline" gibi Vite'ye özgü içe aktarmalar ve dekoratörler kullanma.
- Stil için Tailwind kullanabilirsin: CSS dosyasında @import "tailwindcss"; ile (Tailwind v4) ve tema ayarları için @theme ile. @plugin ve @config DESTEKLENMEZ. index.html'deki Tailwind CDN script'i yerel Tailwind ile değiştirilir ama tailwind.config ayarları okunmaz.
- CSS dosyalarında @import ile YALNIZCA ZIP'teki kendi CSS dosyalarını göreli yolla (ör. @import "./theme.css";) ve "tailwindcss" paketini içe aktar. npm paketlerinin CSS dosyalarını (ör. @import "@fontsource/inter/400.css", "normalize.css", "animate.css") veya http/https adreslerini @import etme; derleme durur. Aynı kural JS/TSX'teki CSS importları için de geçerlidir (ör. import "@fontsource/roboto" YASAK).
- public/ içinde yalnızca şu izinli dosya uzantıları kullan: .html, .css, .js, .mjs, .json, .wasm, .png, .jpg, .jpeg, .webp, .gif, .svg, .avif, .ico, .woff, .woff2, .ttf, .mp3, .ogg, .wav, .mp4, .webm.

DIŞ KAYNAK YASAK
- Çalışma anında hiçbir dış adrese erişilemez. CDN, Google Fonts, Font Awesome, dış görsel/video/ses, iframe, YouTube gömme YASAK. Font için sistem fontlarını kullan (ör. font-family: system-ui, sans-serif; kod/terminal görünümü için ui-monospace, SFMono-Regular, Menlo, monospace). Özel font şartsa .woff2 dosyasını ZIP'e koy ve @font-face içinde göreli yolla bağla; @fontsource paketleri ve Google Fonts KULLANILAMAZ.
- fetch/XMLHttpRequest/WebSocket ile dış adrese istek atma; herkese açık API'ler dahil çalışmaz.
- Gemini API, @google/genai, OpenAI veya herhangi bir yapay zekâ / backend servisi ÇAĞIRMA; demoda çalışmaz ve derleme hata verir. Soruları, cevapları ve "yapay zekâ" davranışını sayfanın içinde, sabit veri ve kurallarla üret. API anahtarı veya process.env ile gizli değer kullanma (process.env değerleri boş gelir).
- Görseller ve fontlar proje içinde dosya olarak bulunmalı veya CSS/SVG/Canvas ile üretilmeli; data: URI yalnızca görsel, SVG ve font için geçerlidir.
- Ses ve video ZIP içi dosya, blob: URL veya Web Audio API (AudioContext) ile olmalı; ses/video için data: URI kullanma (engellenir).

TARAYICI KISITLARI
- Kamera, mikrofon, konum, ödeme ve USB erişimi kapalıdır; kullanma.
- Web Worker ve Service Worker çalışmaz.
- eval() ve new Function() çalışmaz; bunlara ihtiyaç duyan kütüphane kullanma.
- form-action 'none' aynı adres dahil tüm yerel ve dış form gönderimlerini engeller; form gönderimini submit olayında event.preventDefault() ile JavaScript'te işle.
- Sandbox'ta allow-modals yoktur: alert(), confirm() ve prompt() çalışmaz; <a download> ile dosya indirme de güvenilir değildir. Yerine sayfa içi mesaj veya özel modal kullan.
- Yeni pencere/pop-up veya dış sayfaya yönlendirmeye dayanma.
- Veri saklamak için yalnızca localStorage/sessionStorage kullan.

BOYUT
- ZIP 20 MiB'ı, derlenmiş demo 100 MiB'ı, dosya sayısı 1000'i geçmemeli. Gereksiz büyük medya ekleme.
- Dosya ve klasör adları nokta ile başlamasın; boşluk, ":", "%" ve "\" içermesin.

KALİTE
- Normal laptop ekranında taşmadan görünmeli, klavyeyle kullanılabilmeli, konsolda hata olmamalı.
- Sunucu tür denetimi yapmaz ama sözdizimi hatası derlemeyi durdurur; hata dosya adı ve satırıyla takıma gösterilir.

SON KONTROL
- Bitirmeden önce bütün .ts, .tsx ve .css dosyalarını tara: listede olmayan paket importu, paket CSS'i @import'u, CDN adresi veya @fontsource kalmamalı. Varsa kaldır ve yerine izinli bir çözüm koy.

Bu kurallarla çelişen bir istek gelirse, kurallara uygun bir alternatifle karşıla ve kısaca nedenini açıkla.

---

## 3. 3 Kişilik Ekip Çalışma Mimarisi ve İzolasyon Kuralları

3 geliştirici aynı anda farklı CAPTCHA aşamaları üzerinde çalışacaktır. Merge çakışmalarını (conflict) en aza indirmek için aşağıdaki modüler yapıya kesinlikle uy:

### Önerilen Dizin Yapısı
```text
/
├── index.html                 # <script type="module" src="/index.tsx"></script>
├── index.tsx                  # React giriş noktası
├── index.css                  # @import "tailwindcss"; ve @theme ayarları
├── App.tsx                    # Ekranlar arası state tabanlı akış (router yok)
├── captchaFikirleri.txt       # Fikir listesi (yalnızca referans)
├── SPEC.md                    # Faz faz teknik şartname
├── public/                    # Yerel statik medya dosyaları (izinli uzantılar, boşluksuz isimler)
└── src/
    ├── types/
    │   └── captcha.ts         # Ortak aşama (Stage) arayüzü ve global state tipleri
    ├── components/
    │   └── layout/            # Ortak kabuk (Shell), global overlay'ler, özel modallar
    ├── utils/
    │   ├── audio.ts           # Web Audio API tabanlı ses efektleri (dış dosya gerekmeden)
    │   └── cn.ts              # clsx + tailwind-merge yardımcısı
    └── stages/
        ├── registry.ts        # Tüm CAPTCHA aşamalarının kayıt edildiği tek merkez dosya
        ├── stage-01/          # Geliştirici bazlı tamamen izole aşama klasörleri
        ├── stage-02/
        └── ...
```

### Ortak Aşama Kontratı (`StageProps`)
Her CAPTCHA fikri kendi klasöründe (`src/stages/<asama-adi>/`) bağımsız bir bileşen olarak geliştirilir ve ortak bir prop arayüzünü uygular:
- `onPass: (meta?: StageResult) => void` — Aşama başarıyla geçildiğinde çağrılır.
- `onFail: (reason: string, suspicionDelta?: number) => void` — Hatalı denemede global state'i (şüphe puanı, hata sayacı, alaycı bildirim) günceller.
- `onInteraction?: () => void` — Gerekli aşamalarda global etkileşim takibi için kullanılır.

### Çakışma Önleme Kuralları
1. **Dosya İzolasyonu:** Bir geliştirici kendi sorumlu olduğu `src/stages/<asama-adi>/` klasöründe çalışır; diğer geliştiricilerin stage klasörlerine dokunmaz.
2. **Merkezi Kayıt:** Yeni biten bir aşama yalnızca `src/stages/registry.ts` listesine tek satır olarak eklenir.
3. **Ortak Bileşenlere Dokunma:** Global kabuk (`App.tsx`, `src/components/layout/`, `src/types/captcha.ts`) değişiklikleri yalnızca faz başlangıçlarında veya ortak karar sonrası yapılır.
4. **Dosya Adlandırma:** Tüm dosya ve klasör adları küçük harf, tire (`-`) veya camelCase kullanmalı; **asla** nokta ile başlamamalı, boşluk, Türkçe karakter, `:`, `%`, `\` içermemelidir.