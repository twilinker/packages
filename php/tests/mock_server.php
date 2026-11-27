<?php

declare(strict_types=1);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = $_SERVER['REQUEST_URI'] ?? '/';
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$raw = file_get_contents('php://input') ?: '';
$body = $raw !== '' ? json_decode($raw, true) : null;

header('Content-Type: application/json');

if ($uri === '/api/messaging/999/quick-send') {
    http_response_code(402);
    echo json_encode([
        'message' => 'Your subscription has ended.',
        'code' => 'subscription_required',
    ]);
    exit;
}

http_response_code(200);
echo json_encode([
    'ok' => true,
    'method' => $method,
    'uri' => $uri,
    'auth' => $auth,
    'body' => $body,
]);

