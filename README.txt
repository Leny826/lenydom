SEHATKITA - DASHBOARD PASIEN

Fitur:
- Dashboard ringkas: total pasien, kunjungan hari ini, dan pasien menunggu.
- Form input pasien dengan validasi di browser dan PHP.
- Daftar pasien yang diperbarui dengan manipulasi DOM JavaScript.
- Pencarian pasien dan hapus data.
- Data tersimpan pada data/patients.json melalui endpoint PHP (GET, POST, DELETE).
- Tampilan responsif untuk desktop dan ponsel.

Menjalankan dengan XAMPP:
1. Salin folder clinic-dashboard ke C:\xampp\htdocs\
2. Pastikan Apache aktif.
3. Buka http://localhost/clinic-dashboard/

Alternatif dengan PHP built-in server:
Jalankan dari folder clinic-dashboard:
php -S 127.0.0.1:8000
Lalu buka http://127.0.0.1:8000/

Pastikan folder data dapat ditulis oleh PHP agar data pasien bisa disimpan.
