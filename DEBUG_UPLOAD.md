# Video Upload Debug Kılavuzu

## Hata Ayıklama Adımları

Yaptığım değişikliklerle artık çok daha detaylı log ve hata mesajları alacaksınız. İşte hatayı bulmak için adımlar:

### 1. Browser Console'u Kontrol Edin

1. Developer Tools'u açın (F12)
2. **Console** tab'ine geçin
3. Bir video yüklemeyi deneyin
4. Console'da şu bilgileri göreceksiniz:
   - `Uploading chunk X/Y` - Hangi parça yükleniyor
   - `Chunk X response` - Her parçanın upload sonucu
   - Hata varsa detaylı hata mesajı

**Örnek Console Çıktısı:**
```
Uploading chunk 1/3 {uploadId: "...", fileName: "video.mp4", chunkSize: 5242880}
Chunk 1 response: {status: 200, statusText: "OK", ok: true}
...
```

### 2. Network Tab'i Kontrol Edin

1. Developer Tools → **Network** tab
2. Video yüklemeyi başlatın
3. `upload-chunk` isteklerini bulun
4. Herhangi bir kırmızı (failed) istek varsa tıklayın:
   - **Preview/Response** tab'inde hata mesajını göreceksiniz
   - **Headers** tab'inde HTTP status code'u göreceksiniz

**Yaygın HTTP Kodları:**
- `200 OK` - Başarılı
- `404 Not Found` - Route bulunamadı
- `419 Page Expired` - CSRF token hatası
- `422 Unprocessable Entity` - Validation hatası
- `500 Internal Server Error` - Backend hatası

### 3. Laravel Log Dosyasını Kontrol Edin

Terminal'de şu komutu çalıştırın:
```powershell
Get-Content storage\logs\laravel.log -Tail 100
```

veya canlı log takibi için:
```powershell
Get-Content storage\logs\laravel.log -Wait -Tail 50
```

**Log'da Aranacak Bilgiler:**
- `Chunk upload request received` - İstek geldi mi?
- `Chunk saved successfully` - Parça kaydedildi mi?
- `Received chunk X/Y` - Kaç parça başarıyla alındı?
- `ERROR` ile başlayan satırlar - Hatalar

### 4. Yaygın Sorunlar ve Çözümleri

#### Sorun: 404 Not Found
**Sebep:** Route tanımlı değil veya yanlış URL
**Çözüm:**
1. `routes/web.php` dosyasında route'un olduğundan emin olun:
   ```php
   Route::post('upload-chunk', [ChunkUploadController::class, 'upload'])->name('upload.chunk');
   ```
2. Route cache'i temizleyin:
   ```bash
   php artisan route:clear
   php artisan route:cache
   ```

#### Sorun: 419 Page Expired (CSRF Token)
**Sebep:** CSRF token eksik veya geçersiz
**Çözüm:**
1. Sayfayı yenileyin (F5)
2. `resources/views/app.blade.php` veya layout dosyasında CSRF meta tag olduğundan emin olun:
   ```html
   <meta name="csrf-token" content="{{ csrf_token() }}">
   ```

#### Sorun: 422 Validation Error
**Sebep:** Gönderilen veri validation kurallarına uymuyor
**Çözüm:**
1. Network tab'de request payload'ı kontrol edin
2. Console'da validation hatalarını okuyun
3. Gerekli alanların gönderildiğinden emin olun:
   - chunk (file)
   - chunkIndex (number)
   - totalChunks (number)
   - uploadId (string)
   - fileName (string)
   - fileSize (number)

#### Sorun: 500 Internal Server Error
**Sebep:** Backend'de beklenmeyen bir hata oluştu
**Çözüm:**
1. Laravel log dosyasını kontrol edin
2. Dosya izinlerini kontrol edin:
   ```powershell
   # Temp klasörü var mı?
   Test-Path storage\app\temp-uploads
   # Yoksa oluşturun:
   New-Item -Path storage\app\temp-uploads -ItemType Directory -Force
   ```

#### Sorun: Chunk kaydedilemiyor
**Sebep:** Dosya yazma izni yok veya disk dolu
**Çözüm:**
1. Storage klasörüne yazma izni olduğundan emin olun
2. Disk alanını kontrol edin
3. Log'da "Failed to save chunk" mesajını arayın

### 5. Test İçin Küçük Bir Video Kullanın

İlk testte çok büyük bir video yerine:
- 20-50MB arası bir video deneyin
- Chunk upload devreye girdiğinden emin olun (>10MB)
- Ama çok büyük olmadığı için hızlı test edebilirsiniz

### 6. Manuel Test

Postman veya cURL ile manuel test yapabilirsiniz:

**cURL örneği:**
```bash
curl -X POST http://localhost:8000/upload-chunk \
  -H "X-CSRF-TOKEN: YOUR_TOKEN_HERE" \
  -F "chunk=@path/to/test/file.txt" \
  -F "chunkIndex=0" \
  -F "totalChunks=1" \
  -F "uploadId=test-123" \
  -F "fileName=test.txt" \
  -F "fileSize=1024"
```

### 7. Bana Bildirin

Yukarıdaki adımları izledikten sonra şu bilgileri paylaşın:
1. Browser console'daki hata mesajları
2. Network tab'deki response
3. Laravel log'daki son 20-30 satır
4. HTTP status code

Bu bilgilerle sorunu çok daha hızlı çözebilirim!

## Hızlı Kontrol Listesi

- [ ] `npm run build` çalıştı mı?
- [ ] Route tanımlı mı? (`php artisan route:list | grep upload-chunk`)
- [ ] CSRF token var mı? (Sayfa kaynağında `<meta name="csrf-token"...>`)
- [ ] Storage klasörü yazılabilir mi?
- [ ] Browser console'da hata var mı?
- [ ] Laravel log'da hata var mı?
