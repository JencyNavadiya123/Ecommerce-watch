<?php
// Database credentials. Defaults match a stock XAMPP install (user "root", no password).
// Change these for your own MySQL setup, or set them as environment variables.
return [
    'host'    => getenv('DB_HOST') ?: '127.0.0.1',
    'port'    => getenv('DB_PORT') ?: '3306',
    'name'    => getenv('DB_NAME') ?: 'tiquor',
    'user'    => getenv('DB_USER') ?: 'root',
    'pass'    => getenv('DB_PASS') ?: '',
    // Origins allowed to call this API from the browser (your Vite dev server, etc.).
    // Use ['*'] to allow any origin while developing.
    'cors_allow_origins' => ['http://localhost:5173', 'http://127.0.0.1:5173'],
    // Shared secret required for write endpoints (create/update/delete). Change it!
    'admin_token' => getenv('ADMIN_TOKEN') ?: 'change-me-please',
];
