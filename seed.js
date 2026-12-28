import {states, priorities, people, tags} from './public/model.js'
export default [
  ['Kullanıcı akışlarını çiz','Kayıt ve giriş adımlarını Figma üzerinde görselleştir.',0,0,0,0],
  ['Bildirim servisini oluştur','E-posta bildirimleri için gönderim kuyruğunu hazırla.',0,1,1,2],
  ['Rakip analizi yap','Benzer ürünlerin ilk kullanım deneyimlerini karşılaştır.',0,2,2,3],
  ['API rehberini güncelle','Yeni uç noktalar için örnek istekler ekle.',0,1,3,5],
  ['Profil sayfasını geliştir','Kişisel bilgiler ve hesap ayarları için form bileşenlerini oluştur.',1,0,3,1],
  ['Renk paletini güncelle','Açık ve koyu temada kontrast oranlarını kontrol et.',1,1,2,0],
  ['Oturum yönetimini test et','Süresi dolan oturumlar için test senaryoları yaz.',1,1,1,4],
  ['Veritabanı şemasını hazırla','Kullanıcı ve proje tabloları arasındaki ilişkileri tanımla.',2,0,1,2],
  ['Buton bileşenlerini oluştur','Farklı boyut ve durumlar için ortak bir buton bileşeni geliştir.',2,1,0,1],
  ['Kullanıcı görüşmeleri','İlk beş görüşmenin bulgularını ekiple paylaş.',2,2,2,3]
].map(([title,description,s,p,o,t])=>({title,description,state:states[s],priority:priorities[p],owner:people[o],tag:tags[t]}))
