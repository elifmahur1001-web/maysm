# MEDAS V0.1
Sıfırdan oluşturulan Next.js prototipi. Klinik kullanım için onaylı değildir.

## Çalıştırma
Node.js 22 önerilir. `npm install`, ardından `npm run dev`. Tarayıcıda http://localhost:3000. Üretim kontrolü: `npm run build` ve `npm start`.
GitHub'a klasör içeriğini yükleyip Vercel'de Next.js projesi olarak içe aktarın. Gerçek sağlık verisi girmeyin. API anahtarı bu sürümde gerekmez.

## Mevcut
23 modül ekranına navigasyon, Türkçe modül araması, tema ve favori saklama, açılış, 112 telefon bağlantısı, temel VKİ hesabı, resmî kaynak bağlantıları, sunucu durum endpointi `/api/health`.

## Eksik
AI bağlantısı, veri tabanı, kimlik doğrulama, klinik içerik, service worker, tam PWA kurulumu ve mobil paketler yoktur. Manifest başlangıç hazırlığıdır. Klinik ve güvenlik doğrulaması yapılmamıştır. Gerçek cihaz ve üretim testleri gereklidir.
