# Ekipano

Türkçe, gerçek zamanlı bir takım panosu. Aynı panoyu iki sekmede açarak görevlerin oluşturulmasını, düzenlenmesini, taşınmasını ve silinmesini canlı izleyebilirsiniz.

## Çalıştırma

Node.js 24.2 veya üzeri ve güncel bir tarayıcı gerekir. Proje Node.js 25.7.0 üzerinde sınandı. Harici paket, derleme veya ayrı bir veritabanı hizmeti gerekmez.

Proje klasöründe çalıştırın.

```powershell
node --version
node server.js
```

[Panoyu açın](http://127.0.0.1:3000). Sunucuyu durdurmak için terminalde Ctrl+C kullanın. Port doluysa PowerShell'de önce `$env:PORT = 3100` çalıştırıp sunucuyu başlatın ve terminalin gösterdiği adresi açın. Sunucu başlangıçta arayüz dosyalarını belleğe alır. Kod değişikliklerinden sonra sunucuyu yeniden başlatıp sayfayı yenileyin.

## Kullanım

- **Görev ekle** ile yeni kart açın. Sütun başlığındaki **+** düğmesi durumu önceden seçer.
- Düzenlemek için kart başlığını seçin. Üç nokta menüsünde düzenleme, taşıma ve onaylı silme seçenekleri bulunur.
- Kartları sürükleyin veya klavye ve dokunmatik ekran için menüden hedef sütunu seçin. Tab ve Shift+Tab ile gezinin, Enter ile seçin, Escape ile pencereyi kapatın.
- Başlık, açıklama, etiket ve kişi adına göre arayın. Öncelik ve ekip üyesi filtrelerini birlikte kullanabilirsiniz. Sütunlardaki sayılar görünen görevleri gösterir.
- Pano ve liste aynı verileri kullanır. Dar ekranlarda sütunlar alt alta gelir. Durumlar metin ve simgelerle, öncelikler renk ve metinle gösterilir.

## Mimari

- `server.js` yerleşik HTTP sunucusunu, JSON API'yi ve SQLite sorgularını barındırır. Yalnızca izin verilen arayüz dosyalarını sunar. Görevler otomatik artan kimlik ve doğrulanmış JSON metni olarak `data/board.sqlite` içinde saklanır. Bu klasör Git kapsamı dışındadır.
- `seed.js` içindeki 10 görev yalnızca tablo ilk oluşturulduğunda tek işlemde eklenir. Tüm görevler silinirse pano yeniden başlatıldığında boş kalır.
- `live.js` aynı sunucuda `/live` WebSocket bağlantılarını yönetir. Başarılı her yazma sonrasında bağlı istemcilere `1` metin mesajı yollar. İstemciler API'den son listeyi alır. Bu yöntem küçük bir panoda eksik olayların telafisini kolaylaştırır.
- `public/app.js` tarayıcıdaki görünümü yönetir. Eski isteklerin geç dönen yanıtlarını eler. Bağlantı kesildiğinde iki saniye sonra yeniden bağlanmayı dener ve bağlanınca listeyi tazeler. `public/model.js` izin verilen seçenekleri sunucu ve tarayıcı arasında paylaşır.

## API

| Yöntem | Yol | Başarılı yanıt |
| --- | --- | --- |
| GET | `/api/tasks` | 200 · En yeni kimlikten başlayarak tüm görevler |
| POST | `/api/tasks` | 201 · Yeni görev |
| PATCH | `/api/tasks/ID` | 200 · Güncellenmiş görev |
| DELETE | `/api/tasks/ID` | 200 · Silinen görevin kimliği |

POST ve PATCH isteklerinde `Content-Type: application/json` kullanın. Örnek oluşturma gövdesi aşağıdadır.

```json
{
  "title": "Mobil menüyü kontrol et",
  "description": "Dar ekranda klavye sırasını doğrula.",
  "state": "Yapılacak",
  "priority": "Orta",
  "owner": "Ayşe Yılmaz",
  "tag": "Test"
}
```

Oluştururken yalnızca `title` zorunludur. Başlık 1–120, açıklama en fazla 1000 karakter olabilir. Varsayılanlar Yapılacak, Orta, Atanmadı ve Tasarım değerleridir. Taşımak için PATCH ile yalnızca `{"state":"Yapılıyor"}` gönderilebilir. Hatalarda JSON yanıtının `error` alanına bakın. Geçersiz veri 400, bulunmayan görev 404, 16 KiB sınırını aşan gövde 413, hatalı içerik türü 415 döndürür.

## Testler

```powershell
node --check public/app.js
node --test
```

`board.test.js` rastgele yerel portlarda geçici sunucular açar. Bellek içi SQLite ve geçici bir dosya kullanır. Asıl panoya yazmaz.

1. Örnek görev sayısı, arayüz dosyaları ve veritabanı dosyasının HTTP üzerinden sunulmaması.
2. İki gerçek WebSocket bağlantısına oluşturma, düzenleme, üç duruma taşıma ve silme bildirimlerinin ulaşması ve API'deki sonuçlar.
3. Hatalı alanların, aşırı büyük isteklerin ve desteklenmeyen içerik türünün reddedilmesi.
4. SQLite dosyası kapatılıp tekrar açıldığında yeni görevin ve ardından boş panonun korunması.

İlk doğrulamada dört otomatik test geçti. Tarayıcıda masaüstü ve 375 piksel genişlikte yerleşim incelendi. Geçici kart ekleme, menüden Bitti'ye taşıma ve onaylı silme denendi. Otomatik testler tarayıcıyı çalıştırmaz.

Ek elle kontrol için iki sekmede **Canlı** göstergesini bekleyin. Birinde kart oluşturup diğerinde başlığını değiştirin. İlk sekmede sürükleyerek taşıyın. İkinci sekmede yeni durumu sayfayı yenilemeden doğrulayın. Sunucuyu durdurup yeniden başlatarak bağlantının geri geldiğini kontrol edin.

## Sınırlamalar

- Sunucu yalnızca 127.0.0.1 üzerinde dinler. Tek ortak pano vardır. Üyeler ve profil örnektir. Oturum açma, yetkilendirme ve TLS yoktur. Bu haliyle internete açılmamalıdır.
- Aynı alan için son kaydedilen değer geçerlidir. Düzenleme formu tüm alanları gönderdiğinden başka bir kişinin eşzamanlı değişikliği kaybolabilir. Çevrimdışı yazma kuyruğu ve geri alma yoktur.
- Sütun içi sıra kimliğe bağlıdır. Elle sıralama yoktur. Arama, filtre ve görünüm tercihleri sekmeye özeldir.
- Eşzamanlı SQLite işlemleri, her değişiklikte tüm listenin alınması ve süreç içi bağlantı listesi küçük ölçekli demo için seçildi. WebSocket uygulaması yalnızca bildirim ve temel kontrol çerçevelerini destekler.
- Gerçek telefon, ekran okuyucu ve kapsamlı tarayıcı uyumluluk testleri yapılmadı.
