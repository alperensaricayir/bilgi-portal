# Video Yükleme Optimizasyonu

## Yapılan Değişiklikler

### 1. Chunk-Based Upload Sistemi
Video yükleme sorununu çözmek için parçalı (chunk-based) yükleme sistemi ekledik.

#### Frontend Değişiklikleri:
- **`resources/js/hooks/use-chunked-upload.ts`**: Yeni bir React hook oluşturuldu
  - Büyük dosyaları 5MB'lık parçalara bölerek yükler
  - Her parçanın upload durumunu takip eder
  - Progress tracking ile kullanıcıya geri bildirim sağlar
  
- **`resources/js/Pages/Contents/Create.tsx`**: Upload formu güncellendi
  - 10MB'dan büyük video dosyaları için otomatik olarak chunk upload kullanır
  - Küçük dosyalar ve dökümanlar için normal upload kullanılır
  - Real-time ilerleme göstergesi eklendi

#### Backend Değişiklikleri:
- **`app/Http/Controllers/ChunkUploadController.php`**: Yeni controller oluşturuldu
  - Gelen parçaları geçici klasörde saklar
  - Tüm parçalar yüklendiğinde dosyayı birleştirir
  - Yükleme tamamlandığında geçici dosyaları temizler

- **`app/Http/Controllers/ContentController.php`**: Güncellendi
  - Hem normal hem de chunk upload'ı destekler
  - `file_path` parametresi eklendi (chunk upload için)

- **`routes/web.php`**: Yeni route eklendi
  - `POST /upload-chunk`: Dosya parçalarını yüklemek için

### 2. Avantajlar

✅ **Daha Güvenilir Yükleme**
- Büyük dosyalar küçük parçalara bölündüğü için timeout riski azalır
- Bağlantı kopsa bile, sadece o parça tekrar yüklenir

✅ **İlerleme Takibi**
- Kullanıcı dosya yükleme ilerlemesini gerçek zamanlı olarak görür
- Yüzde bazında ilerleme göstergesi

✅ **Bellek Optimizasyonu**
- Dosyanın tamamı belleğe yüklenmez
- Her seferinde sadece 5MB işlenir

✅ **Performans**
- Sunucu kaynakları daha verimli kullanılır
- PHP memory limit sorunları önlenir

### 3. Nasıl Çalışır?

1. Kullanıcı 10MB'dan büyük bir video seçer
2. Frontend dosyayı 5MB'lık parçalara böler
3. Her parça sırayla `/upload-chunk` endpoint'ine gönderilir
4. Backend her parçayı geçici klasörde saklar  
5. Son parça geldiğinde:
   - Tüm parçalar birleştirilir
   - Dosya `storage/app/public/videos/` klasörüne taşınır
   - Geçici dosyalar silinir
6. Form submission ile içerik database'e kaydedilir

### 4. Konfigürasyon

#### Chunk Boyutu Değiştirme
`resources/js/Pages/Contents/Create.tsx` dosyasında:
```typescript
chunkSize: 5 * 1024 * 1024, // 5MB (değiştirilebilir)
```

#### Minimum Dosya Boyutu (Chunk Upload İçin)
```typescript
const shouldUseChunkedUpload =
    data.type === 'video' &&
    selectedFile &&
    selectedFile.size > 10 * 1024 * 1024; // 10MB (değiştirilebilir)
```

### 5. Mevcut PHP Ayarları

PHP ayarlarınız zaten yeterli:
- `upload_max_filesize: 4000M`
- `post_max_size: 4000M`
- `max_execution_time: 0` (unlimited)
- `max_input_time: -1` (unlimited)
- `memory_limit: 512M`

### 6. Test

Büyük bir video dosyası (örn. 100MB+) yükleyerek test edebilirsiniz:

1. Login olun
2. Contents > Upload New Content
3. Type: Video seçin
4. Büyük bir video dosyası seçin
5. İlerleme çubuğunu izleyin
6. Yükleme tamamlanınca içerik listesinde göreceksiniz

### 7. Sorun Giderme

**Sorun**: Chunk upload çalışmıyor
- Browser console'da hata var mı kontrol edin
- Network tab'de `/upload-chunk` isteklerine bakın
- Laravel log dosyasını kontrol edin: `storage/logs/laravel.log`

**Sorun**: Geçici dosyalar silinmiyor
- `storage/app/temp-uploads/` klasörünü manuel olarak temizleyin
- Controller'daki `cleanupTempDir()` fonksiyonunu kontrol edin

**Sorun**: CSRF token hatası
- Sayfayı yenileyip tekrar deneyin
- Meta tag'in olduğundan emin olun: `<meta name="csrf-token" content="...">`

## Sonuç

Artık video yükleme işlemi daha güvenilir ve kullanıcı dostu. Büyük dosyalar sorunsuz bir şekilde yüklenebilir ve kullanıcı ilerlemeyi takip edebilir.
