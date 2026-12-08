<?php
// Shared bootstrap: CORS handling, JSON helpers, and the PDO connection.
// Every endpoint does `require __DIR__ . '/db.php';`.

$config = require __DIR__ . '/config.php';

/* ---- CORS ------------------------------------------------------------- */
$origin  = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = $config['cors_allow_origins'];
if (in_array('*', $allowed, true)) {
    header('Access-Control-Allow-Origin: *');
} elseif ($origin && in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Admin-Token');
header('Content-Type: application/json; charset=utf-8');

// Browsers send a preflight OPTIONS request before POST/PUT/DELETE — answer it and stop.
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* ---- Helpers ---------------------------------------------------------- */
function send_json($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): void {
    send_json(['error' => $message], $status);
}

// Read and JSON-decode the request body (for POST/PUT).
function read_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) return [];
    $data = json_decode($raw, true);
    if (!is_array($data)) fail('Request body must be a JSON object.');
    return $data;
}

// Guard write endpoints with the shared admin token.
function require_admin(array $config): void {
    $sent = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    if (!hash_equals($config['admin_token'], $sent)) fail('Unauthorized.', 401);
}

// Turn a DB row into the shape the frontend expects (decode credit JSON, cast numbers).
function shape_row(array $row): array {
    return [
        'id'     => $row['slug'],                         // frontend already keys products by slug
        'slug'   => $row['slug'],
        'brand'  => $row['brand'],
        'name'   => $row['name'],
        'type'   => $row['type'],
        'mrp'    => $row['mrp'] !== null ? (int) $row['mrp'] : null,
        'price'  => $row['price'] !== null ? (int) $row['price'] : null,
        'image'  => $row['image'],
        'gender' => $row['gender'],
        'credit' => $row['credit'] ? json_decode($row['credit'], true) : null,
    ];
}

/* ---- PDO connection --------------------------------------------------- */
try {
    $dsn = "mysql:host={$config['host']};port={$config['port']};dbname={$config['name']};charset=utf8mb4";
    $pdo = new PDO($dsn, $config['user'], $config['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
} catch (PDOException $e) {
    fail('Database connection failed.', 500);
}
