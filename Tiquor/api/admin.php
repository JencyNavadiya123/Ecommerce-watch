<?php
// Admin CRUD for products. Protected by the X-Admin-Token header (see config.php).
//
//   POST   /admin.php            body: {brand,name,type,mrp,price,image,gender,credit?}  -> create
//   PUT    /admin.php?slug=xyz   body: any subset of the same fields                      -> update
//   DELETE /admin.php?slug=xyz                                                            -> delete
//
// Every request must send header:  X-Admin-Token: <your token>
require __DIR__ . '/db.php';

require_admin($config);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Build the slug the same way the frontend's slugify() does.
function make_slug(string $text): string {
    $text = strtolower(trim($text));
    if (function_exists('iconv')) {
        $ascii = @iconv('UTF-8', 'ASCII//TRANSLIT', $text);
        if ($ascii !== false) $text = $ascii;
    }
    $text = preg_replace('/[^a-z0-9]+/', '-', $text);
    return trim($text, '-');
}

$FIELDS = ['brand', 'name', 'type', 'mrp', 'price', 'image', 'gender', 'credit'];

/* ---- CREATE ----------------------------------------------------------- */
if ($method === 'POST') {
    $body = read_body();
    if (empty($body['name']) || empty($body['brand'])) fail('name and brand are required.');

    $slug = make_slug($body['name']);
    $credit = isset($body['credit']) && $body['credit'] !== null
        ? json_encode($body['credit'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        : null;

    $stmt = $pdo->prepare(
        'INSERT INTO products (slug, brand, name, type, mrp, price, image, gender, credit)
         VALUES (:slug, :brand, :name, :type, :mrp, :price, :image, :gender, :credit)'
    );
    try {
        $stmt->execute([
            ':slug'   => $slug,
            ':brand'  => $body['brand'],
            ':name'   => $body['name'],
            ':type'   => $body['type']   ?? null,
            ':mrp'    => $body['mrp']    ?? null,
            ':price'  => $body['price']  ?? null,
            ':image'  => $body['image']  ?? null,
            ':gender' => $body['gender'] ?? null,
            ':credit' => $credit,
        ]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') fail('A product with that slug already exists.', 409);
        fail('Could not create product.', 500);
    }
    $row = $pdo->query('SELECT * FROM products WHERE id = ' . (int) $pdo->lastInsertId())->fetch();
    send_json(shape_row($row), 201);
}

/* ---- UPDATE ----------------------------------------------------------- */
if ($method === 'PUT') {
    $slug = $_GET['slug'] ?? '';
    if ($slug === '') fail('slug query parameter is required.');
    $body = read_body();

    $set = [];
    $args = [':slug' => $slug];
    foreach ($FIELDS as $f) {
        if (!array_key_exists($f, $body)) continue;
        if ($f === 'credit') {
            $set[] = 'credit = :credit';
            $args[':credit'] = $body['credit'] !== null
                ? json_encode($body['credit'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
                : null;
        } else {
            $set[] = "$f = :$f";
            $args[":$f"] = $body[$f];
        }
    }
    if (!$set) fail('No updatable fields supplied.');

    $stmt = $pdo->prepare('UPDATE products SET ' . implode(', ', $set) . ' WHERE slug = :slug');
    $stmt->execute($args);
    if ($stmt->rowCount() === 0) {
        // rowCount 0 can also mean "no change"; check existence to be accurate.
        $exists = $pdo->prepare('SELECT 1 FROM products WHERE slug = ?');
        $exists->execute([$slug]);
        if (!$exists->fetch()) fail('Product not found.', 404);
    }
    $row = $pdo->prepare('SELECT * FROM products WHERE slug = ?');
    $row->execute([$slug]);
    send_json(shape_row($row->fetch()));
}

/* ---- DELETE ----------------------------------------------------------- */
if ($method === 'DELETE') {
    $slug = $_GET['slug'] ?? '';
    if ($slug === '') fail('slug query parameter is required.');
    $stmt = $pdo->prepare('DELETE FROM products WHERE slug = ?');
    $stmt->execute([$slug]);
    if ($stmt->rowCount() === 0) fail('Product not found.', 404);
    send_json(['deleted' => $slug]);
}

fail('Method not allowed.', 405);
