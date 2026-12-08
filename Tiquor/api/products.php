<?php
// GET /products.php                -> all products (newest first)
// GET /products.php?slug=xyz       -> one product
// GET /products.php?brand=Timex    -> filter by brand
// GET /products.php?gender=men     -> filter by gender
require __DIR__ . '/db.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') fail('Use GET.', 405);

// Single product by slug.
if (!empty($_GET['slug'])) {
    $stmt = $pdo->prepare('SELECT * FROM products WHERE slug = ?');
    $stmt->execute([$_GET['slug']]);
    $row = $stmt->fetch();
    if (!$row) fail('Product not found.', 404);
    send_json(shape_row($row));
}

// List with optional filters.
$sql = 'SELECT * FROM products';
$where = [];
$args  = [];
if (!empty($_GET['brand']))  { $where[] = 'brand = ?';  $args[] = $_GET['brand']; }
if (!empty($_GET['gender'])) { $where[] = 'gender = ?'; $args[] = $_GET['gender']; }
if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
$sql .= ' ORDER BY id DESC';

$stmt = $pdo->prepare($sql);
$stmt->execute($args);
send_json(array_map('shape_row', $stmt->fetchAll()));
