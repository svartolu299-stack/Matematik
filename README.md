# Matematik Yardımcısı (1–12. sınıf)

Dosyalar: `server.js` (sunucu), `index.html` (uygulama), `package.json`.
Sunucu, soruları Claude API'ye gönderir. API anahtarı yalnızca sunucuda durur.

## Gerekenler
1. Node.js 18 veya üstü
2. Anthropic API anahtarı: platform.claude.com adresinden hesap açın, API Keys bölümünden anahtar oluşturun. Aynı sayfadan aylık harcama limiti koyun.

## Bilgisayarda çalıştırma
```
export ANTHROPIC_API_KEY=sk-ant-...      (Windows: set ANTHROPIC_API_KEY=sk-ant-...)
node server.js
```
Sonra tarayıcıda http://localhost:3000 adresini açın.

## İnternette yayınlama
1. Üç dosyayı bir GitHub deposuna yükleyin.
2. Render, Railway, Fly.io gibi bir Node barındırma hizmetinde yeni servis açın. Start command: `npm start`.
3. Ortam değişkenleri: `ANTHROPIC_API_KEY` ve `TRUST_PROXY=1`.
4. Hizmetin verdiği HTTPS adresi uygulamanızın adresidir. İsterseniz kendi alan adınızı bağlayın.

Bölge kuralı: Anthropic yalnızca desteklenen bölgelerde hizmet verir. Türkmenistan listede, ama şirketinizin ya da kuruluşunuzun da desteklenen bir bölgede kurulu olması gerekir. Güncel liste: https://www.anthropic.com/legal/supported-regions

## Ayarlar (isteğe bağlı ortam değişkenleri)
- `MODEL`: varsayılan `claude-sonnet-5-5`. `claude-haiku-5-5` daha ucuz ve hızlıdır, ama zor sorularda daha çok hata yapabilir.
- `RATE_LIMIT`: bir kişinin 10 dakikadaki istek sayısı (varsayılan 20).
- `DAILY_MAX`: günlük toplam istek sınırı (varsayılan 2000). Faturayı sınırlamak için düşürün.

## Yayından önce test edin
- Her sınıftan en az 3 soru deneyin (aritmetik, cebir, geometri).
- Türkmence, Rusça ve Türkçe çözümleri ayrı ayrı okuyun. Türkmence kaliteyi bir öğretmenle kontrol edin.
- Defter fotoğrafından soru okutun.
- Geometri sorularında şeklin doğru çizildiğini kontrol edin.

## Sınırlar
- Çözümleri yapay zeka üretir ve yanılabilir. Ekrandaki uyarıyı kaldırmayın.
- Sınıf konu listeleri yaklaşıktır (`server.js` içindeki `SC`). Ders kitaplarına göre düzeltin.
- Soru geçmişi yalnızca sayfa açıkken tutulur.
