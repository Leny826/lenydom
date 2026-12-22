<?php
declare(strict_types=1);

$dataFile = __DIR__ . '/data/patients.json';

function respond(int $status, ?array $payload = null): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    if ($payload !== null) {
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    exit;
}

function readPatients(string $dataFile): array
{
    if (!is_file($dataFile)) {
        return [];
    }

    $contents = file_get_contents($dataFile);
    if ($contents === false) {
        throw new RuntimeException('Data pasien tidak dapat dibaca.');
    }

    $patients = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($patients)) {
        throw new RuntimeException('Format data pasien tidak valid.');
    }

    return $patients;
}

function savePatients(string $dataFile, array $patients): void
{
    $contents = json_encode(
        array_values($patients),
        JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
    );

    if (file_put_contents($dataFile, $contents . PHP_EOL, LOCK_EX) === false) {
        throw new RuntimeException('Data pasien tidak dapat disimpan.');
    }
}

if (isset($_GET['api'])) {
    if ($_GET['api'] !== 'patients') {
        respond(404, ['error' => 'Endpoint tidak ditemukan.']);
    }

    try {
        $method = $_SERVER['REQUEST_METHOD'];

        if ($method === 'GET') {
            respond(200, ['patients' => readPatients($dataFile)]);
        }

        if ($method === 'POST') {
            $input = json_decode(file_get_contents('php://input') ?: '', true);
            if (!is_array($input)) {
                respond(400, ['error' => 'Data yang dikirim tidak valid.']);
            }

            $nameValue = $input['name'] ?? null;
            $ageValue = $input['age'] ?? null;
            $genderValue = $input['gender'] ?? null;
            $complaintValue = $input['complaint'] ?? null;
            $visitDateValue = $input['visitDate'] ?? null;
            $name = is_string($nameValue) ? trim($nameValue) : '';
            $age = is_int($ageValue) || is_string($ageValue)
                ? filter_var($ageValue, FILTER_VALIDATE_INT)
                : false;
            $gender = is_string($genderValue) ? $genderValue : '';
            $complaint = is_string($complaintValue) ? trim($complaintValue) : '';
            $visitDate = is_string($visitDateValue) ? $visitDateValue : '';
            $validGenders = ['Perempuan', 'Laki-laki'];
            $date = DateTime::createFromFormat('!Y-m-d', $visitDate);

            if (
                $name === '' || mb_strlen($name) > 100 ||
                $age === false || $age < 1 || $age > 120 ||
                !in_array($gender, $validGenders, true) ||
                $complaint === '' || mb_strlen($complaint) > 500 ||
                !$date || $date->format('Y-m-d') !== $visitDate
            ) {
                respond(400, ['error' => 'Periksa kembali nama, usia, jenis kelamin, keluhan, dan tanggal kunjungan.']);
            }

            $patients = readPatients($dataFile);
            $patient = [
                'id' => 'PS-' . strtoupper(bin2hex(random_bytes(3))),
                'name' => $name,
                'age' => $age,
                'gender' => $gender,
                'complaint' => $complaint,
                'visitDate' => $visitDate,
                'status' => 'Menunggu',
            ];
            array_unshift($patients, $patient);
            savePatients($dataFile, $patients);
            respond(201, ['patient' => $patient]);
        }

        if ($method === 'DELETE') {
            $id = trim((string) ($_GET['id'] ?? ''));
            if ($id === '') {
                respond(400, ['error' => 'ID pasien wajib disertakan.']);
            }

            $patients = readPatients($dataFile);
            $remaining = array_values(array_filter(
                $patients,
                static fn (array $patient): bool => ($patient['id'] ?? '') !== $id
            ));

            if (count($remaining) === count($patients)) {
                respond(404, ['error' => 'Pasien tidak ditemukan.']);
            }

            savePatients($dataFile, $remaining);
            respond(204);
        }

        header('Allow: GET, POST, DELETE');
        respond(405, ['error' => 'Metode permintaan tidak didukung.']);
    } catch (JsonException | RuntimeException $error) {
        respond(500, ['error' => $error->getMessage()]);
    } catch (Throwable $error) {
        respond(500, ['error' => 'Terjadi kesalahan saat memproses data pasien.']);
    }
}
?>
<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f5f8fc">
    <title>Dashboard Pasien | SehatKita</title>
    <link rel="stylesheet" href="assets/app.css">
    <script src="assets/app.js" defer></script>
</head>
<body>
    <div class="app-shell">
        <aside class="sidebar" aria-label="Navigasi utama">
            <a class="brand" href="#" aria-label="SehatKita beranda">
                <span class="brand-mark" aria-hidden="true">+</span>
                <span>sehat<span class="brand-light">kita</span></span>
            </a>
            <div class="nav-caption">MENU UTAMA</div>
            <a class="nav-link active" href="#dashboard"><span class="nav-icon" aria-hidden="true">▦</span> Dashboard</a>
            <a class="nav-link" href="#pasien"><span class="nav-icon" aria-hidden="true">♙</span> Data Pasien</a>
            <div class="sidebar-note">
                <span class="note-icon" aria-hidden="true">♡</span>
                <strong>Rawat dengan sepenuh hati</strong>
                <span>Data pasien tersimpan aman di perangkat ini.</span>
            </div>
            <div class="profile">
                <span class="avatar">DR</span>
                <span><strong>Admin Klinik</strong><small>Administrator</small></span>
                <span class="profile-dots" aria-hidden="true">···</span>
            </div>
        </aside>

        <main class="main-content" id="dashboard">
            <header class="topbar">
                <div class="breadcrumb">Halaman <span>/</span> <strong>Dashboard</strong></div>
                <div class="topbar-right">
                    <span class="today" id="today-label"></span>
                    <span class="topbar-avatar" aria-hidden="true">DR</span>
                </div>
            </header>

            <section class="page-heading">
                <div>
                    <p class="eyebrow">RINGKASAN KLINIK</p>
                    <h1>Dashboard</h1>
                    <p class="subheading">Pantau data kunjungan dan kelola informasi pasien.</p>
                </div>
                <a class="button button-primary" href="#form-pasien"><span aria-hidden="true">＋</span> Tambah Pasien</a>
            </section>

            <section class="stats-grid" aria-label="Ringkasan data pasien">
                <article class="stat-card">
                    <div class="stat-top"><span>Total Pasien</span><span class="stat-icon mint" aria-hidden="true">♙</span></div>
                    <strong class="stat-value" id="total-count">0</strong>
                    <span class="stat-caption">Data pasien terdaftar</span>
                </article>
                <article class="stat-card">
                    <div class="stat-top"><span>Kunjungan Hari Ini</span><span class="stat-icon blue" aria-hidden="true">▣</span></div>
                    <strong class="stat-value" id="today-count">0</strong>
                    <span class="stat-caption">Pasien dijadwalkan hari ini</span>
                </article>
                <article class="stat-card">
                    <div class="stat-top"><span>Menunggu</span><span class="stat-icon orange" aria-hidden="true">◷</span></div>
                    <strong class="stat-value" id="waiting-count">0</strong>
                    <span class="stat-caption">Perlu mendapatkan layanan</span>
                </article>
            </section>

            <section class="content-grid">
                <article class="panel patient-panel" id="pasien">
                    <div class="panel-heading">
                        <div>
                            <h2>Daftar Pasien</h2>
                            <p>Data pasien yang telah didaftarkan</p>
                        </div>
                        <label class="search-box">
                            <span aria-hidden="true">⌕</span>
                            <input type="search" id="patient-search" placeholder="Cari pasien..." aria-label="Cari pasien">
                        </label>
                    </div>
                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Nama Pasien</th>
                                    <th>Usia</th>
                                    <th>Keluhan</th>
                                    <th>Tanggal Kunjungan</th>
                                    <th>Status</th>
                                    <th><span class="sr-only">Aksi</span></th>
                                </tr>
                            </thead>
                            <tbody id="patient-list">
                                <tr><td class="empty-state" colspan="6">Memuat data pasien...</td></tr>
                            </tbody>
                        </table>
                    </div>
                    <div class="table-footer"><span id="patient-summary">Menampilkan 0 pasien</span><span>Data diperbarui otomatis</span></div>
                </article>

                <article class="panel form-panel" id="form-pasien">
                    <div class="form-heading">
                        <span class="form-icon" aria-hidden="true">＋</span>
                        <div><h2>Input Data Pasien</h2><p>Lengkapi informasi kunjungan</p></div>
                    </div>
                    <form id="patient-form">
                        <label for="name">Nama lengkap <span>*</span></label>
                        <input id="name" name="name" type="text" maxlength="100" placeholder="Contoh: Nadia Putri" required>

                        <div class="form-row">
                            <div>
                                <label for="age">Usia <span>*</span></label>
                                <div class="input-suffix"><input id="age" name="age" type="number" min="1" max="120" placeholder="25" required><span>tahun</span></div>
                            </div>
                            <div>
                                <label for="gender">Jenis kelamin <span>*</span></label>
                                <select id="gender" name="gender" required>
                                    <option value="">Pilih</option>
                                    <option value="Perempuan">Perempuan</option>
                                    <option value="Laki-laki">Laki-laki</option>
                                </select>
                            </div>
                        </div>

                        <label for="complaint">Keluhan <span>*</span></label>
                        <textarea id="complaint" name="complaint" rows="3" maxlength="500" placeholder="Tuliskan keluhan pasien..." required></textarea>

                        <label for="visit-date">Tanggal kunjungan <span>*</span></label>
                        <input id="visit-date" name="visitDate" type="date" required>

                        <p class="form-error" id="form-error" role="alert" hidden></p>
                        <button class="button button-primary submit-button" type="submit"><span aria-hidden="true">＋</span> Simpan Data Pasien</button>
                        <p class="form-footnote">* Wajib diisi. Data disimpan pada server lokal.</p>
                    </form>
                </article>
            </section>
            <footer class="footer">SehatKita <span>•</span> Sistem pencatatan pasien sederhana</footer>
        </main>
    </div>
</body>
</html>
