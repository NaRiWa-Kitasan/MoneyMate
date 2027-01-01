<?php
session_start();
header('Content-Type: application/json; charset=utf-8');

date_default_timezone_set('Asia/Jakarta');
require __DIR__ . '/config.php';

try {
    $pdo = new PDO(
        "mysql:host={$host};dbname={$dbname};charset=utf8mb4",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Koneksi database gagal. Cek config.php.']);
    exit;
}

$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) {
    $in = $_POST;
}

$a = trim((string)($_GET['a'] ?? ($in['a'] ?? '')));

function out($data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function q(string $sql, array $params = []): PDOStatement
{
    global $pdo;
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function uid(): int
{
    if (empty($_SESSION['u'])) {
        out(['error' => 'Silakan masuk dulu.'], 401);
    }
    return (int)$_SESSION['u'];
}

function hasPin(int $id): bool
{
    $h = (string)q('SELECT pin_hash FROM users WHERE id = ?', [$id])->fetchColumn();
    return $h !== '' && !password_verify('654321', $h); // 654321 = PIN bawaan lama
}

function g(string $key): string
{
    global $in;
    return trim((string)($in[$key] ?? ''));
}

try {
    switch ($a) {
        case '':
            out([
                'ok' => true,
                'service' => 'MoneyMate API',
                'message' => 'API aktif. Gunakan parameter ?a=login, register, me, tx_list, tx_add, goals, goal_add, deposit, atau logout.'
            ]);

        case 'register':
            $name = g('name');
            $email = strtolower(g('email'));
            $pass = (string)($in['pass'] ?? '');

            if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 6) {
                out(['error' => 'Isi nama, email valid, dan password min. 6 karakter.'], 422);
            }

            if (q('SELECT id FROM users WHERE email = ?', [$email])->fetch()) {
                out(['error' => 'Email sudah terdaftar.'], 409);
            }

            q(
                'INSERT INTO users (name, email, pass_hash, pin_hash) VALUES (?, ?, ?, ?)',
                [
                    $name,
                    $email,
                    password_hash($pass, PASSWORD_DEFAULT),
                    password_hash('654321', PASSWORD_DEFAULT),
                ]
            );

            $_SESSION['u'] = (int)$pdo->lastInsertId();
            out(['name' => $name, 'email' => $email, 'hasPin' => false]);

        case 'login':
            $email = strtolower(g('email'));
            $pass = (string)($in['pass'] ?? '');
            $user = q('SELECT id, name, email, pass_hash FROM users WHERE email = ?', [$email])->fetch();

            if (!$user || !password_verify($pass, $user['pass_hash'])) {
                out(['error' => 'Email atau password salah.'], 401);
            }

            $_SESSION['u'] = (int)$user['id'];
            out(['name' => $user['name'], 'email' => $user['email'], 'hasPin' => hasPin((int)$user['id'])]);

        case 'google_config':
            out(['clientId' => $googleClientId]);

        case 'google':
            $ch = curl_init('https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode(g('credential')));
            curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10]);
            $t = json_decode((string)curl_exec($ch), true);

            if ($googleClientId === '' || ($t['aud'] ?? '') !== $googleClientId
                || !in_array($t['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)
                || (int)($t['exp'] ?? 0) < time() || ($t['email_verified'] ?? '') !== 'true') {
                out(['error' => 'Login Google gagal diverifikasi.'], 401);
            }

            $email = strtolower($t['email']);
            $user = q('SELECT id, name FROM users WHERE email = ?', [$email])->fetch();
            if (!$user) {
                $user = ['name' => $t['name'] ?? $email];
                q('INSERT INTO users (name, email, pass_hash, pin_hash) VALUES (?, ?, ?, ?)', [
                    $user['name'], $email,
                    password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT),
                    password_hash('654321', PASSWORD_DEFAULT),
                ]);
                $user['id'] = $pdo->lastInsertId();
            }
            session_regenerate_id(true);
            $_SESSION['u'] = (int)$user['id'];
            out(['name' => $user['name'], 'email' => $email, 'hasPin' => hasPin((int)$user['id'])]);

        case 'profile_update':
            $userId = uid();
            $name = g('name');
            $pass = (string)($in['pass'] ?? '');
            if ($name === '' || ($pass !== '' && strlen($pass) < 6)) {
                out(['error' => 'Nama wajib diisi dan password min. 6 karakter.'], 422);
            }
            q('UPDATE users SET name = ? WHERE id = ?', [$name, $userId]);
            if ($pass !== '') {
                q('UPDATE users SET pass_hash = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $userId]);
            }
            out(['user' => ['name' => $name]]);

        case 'pin_set':
            $userId = uid();
            $new = g('pin');
            if (!preg_match('/^\d{6}$/', $new) || $new === '654321') {
                out(['error' => 'PIN harus 6 angka dan bukan 654321.'], 422);
            }
            if (hasPin($userId)) {
                $h = q('SELECT pin_hash FROM users WHERE id = ?', [$userId])->fetchColumn();
                if (!password_verify(g('old'), $h)) {
                    out(['error' => 'PIN lama salah.'], 403);
                }
            }
            q('UPDATE users SET pin_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $userId]);
            out(['ok' => 1]);

        case 'logout':
            $_SESSION = [];
            if (session_status() === PHP_SESSION_ACTIVE) {
                session_destroy();
            }
            out(['ok' => 1]);

        case 'me':
            $user = q('SELECT name, email FROM users WHERE id = ?', [uid()])->fetch();
            if (!$user) {
                out(['error' => 'Sesi tidak valid.'], 401);
            }
            $user['hasPin'] = hasPin(uid());
            out($user);

        case 'tx_list':
            $rows = q(
                'SELECT id, type, amount, category, tx_date AS d, note FROM transactions WHERE user_id = ? ORDER BY tx_date DESC, id DESC',
                [uid()]
            )->fetchAll();
            out($rows);

        case 'tx_add':
            $userId = uid();
            $amt = (int)($in['amount'] ?? 0);
            $type = g('type');
            $category = g('category');
            $date = g('date') !== '' ? g('date') : date('Y-m-d');
            $note = g('note');

            if ($amt <= 0 || !in_array($type, ['in', 'out'], true)) {
                out(['error' => 'Jumlah dan jenis transaksi tidak valid.'], 422);
            }

            q(
                'INSERT INTO transactions (user_id, type, amount, category, tx_date, note) VALUES (?, ?, ?, ?, ?, ?)',
                [$userId, $type, $amt, $category, $date, $note]
            );
            out(['ok' => 1]);

        case 'goals':
            $userId = uid();
            $goals = q(
                'SELECT id, name, target, due FROM goals WHERE user_id = ? ORDER BY id DESC',
                [$userId]
            )->fetchAll();

            foreach ($goals as &$goal) {
                $goal['hist'] = q(
                    'SELECT amount, note FROM deposits WHERE goal_id = ? ORDER BY id ASC',
                    [$goal['id']]
                )->fetchAll();
            }
            unset($goal);

            out($goals);

        case 'goal_add':
            $userId = uid();
            $name = g('name');
            $target = (int)($in['target'] ?? 0);
            $due = g('due') !== '' ? g('due') : null;

            if ($name === '' || $target <= 0) {
                out(['error' => 'Isi nama dan jumlah target.'], 422);
            }

            q(
                'INSERT INTO goals (user_id, name, target, due) VALUES (?, ?, ?, ?)',
                [$userId, $name, $target, $due]
            );
            out(['ok' => 1]);

        case 'deposit':
            $userId = uid();
            $goalId = (int)($in['goal_id'] ?? 0);
            $amt = (int)($in['amount'] ?? 0);
            $pin = (string)($in['pin'] ?? '');
            $source = g('source');
            $note = g('note') !== '' ? g('note') : 'Menabung Rutin';

            $row = q(
                'SELECT u.pin_hash, g.name FROM goals g JOIN users u ON u.id = g.user_id WHERE g.id = ? AND g.user_id = ?',
                [$goalId, $userId]
            )->fetch();

            if (!$row || $amt <= 0) {
                out(['error' => 'Data setoran tidak valid.'], 422);
            }

            if (!hasPin($userId) || !password_verify($pin, $row['pin_hash'])) {
                out(['error' => 'PIN salah. Coba lagi.'], 403);
            }

            $code = '#TRX' . random_int(10000, 99999);
            q(
                'INSERT INTO deposits (goal_id, amount, source, note, trx_code) VALUES (?, ?, ?, ?, ?)',
                [$goalId, $amt, $source, $note, $code]
            );

            out([
                'amount' => $amt,
                'goal' => $row['name'],
                'source' => $source,
                'date' => date('d M Y'),
                'id' => $code,
            ]);

        default:
            out(['error' => 'Aksi tidak dikenal.'], 404);
    }
} catch (Throwable $e) {
    out(['error' => 'Kesalahan server.'], 500);
}