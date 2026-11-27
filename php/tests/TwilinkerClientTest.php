<?php

declare(strict_types=1);

require __DIR__.'/../src/TwilinkerException.php';
require __DIR__.'/../src/TwilinkerClient.php';

use Twilinker\Messaging\TwilinkerClient;
use Twilinker\Messaging\TwilinkerException;

$passed = 0;
$failed = 0;

function assertSame(mixed $expected, mixed $actual, string $label): void
{
    global $passed, $failed;
    if ($expected === $actual) {
        $passed++;
    } else {
        $failed++;
        fwrite(STDERR, "FAIL: {$label}\n  Expected: ".json_encode($expected)."\n  Actual:   ".json_encode($actual)."\n");
    }
}

// 1. Constructor validation
$threw = false;
try {
    new TwilinkerClient('', 123);
} catch (InvalidArgumentException) {
    $threw = true;
}
assertSame(true, $threw, 'empty token throws InvalidArgumentException');

$threw = false;
try {
    new TwilinkerClient('tok', '');
} catch (InvalidArgumentException) {
    $threw = true;
}
assertSame(true, $threw, 'empty senderId throws InvalidArgumentException');

// 2. Start local PHP mock server
$port = random_int(19000, 29000);
$cmd = sprintf(
    '%s -S 127.0.0.1:%d %s > /dev/null 2>&1 & echo $!',
    escapeshellarg(PHP_BINARY),
    $port,
    escapeshellarg(__DIR__.'/mock_server.php')
);
$pid = (int) trim((string) shell_exec($cmd));

register_shutdown_function(static function () use ($pid): void {
    if ($pid > 0) {
        exec("kill {$pid} 2>/dev/null");
    }
});

// Wait briefly for mock server
for ($i = 0; $i < 20; $i++) {
    $conn = @fsockopen('127.0.0.1', $port);
    if ($conn !== false) {
        fclose($conn);
        break;
    }
    usleep(50_000);
}

$baseUrl = "http://127.0.0.1:{$port}/api/messaging";
$client = new TwilinkerClient('php-token', 42, $baseUrl);

// 3. sendText
$res = $client->sendText('+212600000000', 'Hello PHP!');
assertSame(true, $res['ok'] ?? null, 'sendText ok');
assertSame('POST', $res['method'] ?? null, 'sendText method');
assertSame('/api/messaging/42/quick-send', $res['uri'] ?? null, 'sendText uri');
assertSame('Bearer php-token', $res['auth'] ?? null, 'sendText auth header');
assertSame('Hello PHP!', $res['body']['text']['body'] ?? null, 'sendText body');

// 4. sendTemplate
$res = $client->sendTemplate('+212600000000', 'order_shipped', 'en_US', [['type' => 'body', 'parameters' => []]]);
assertSame('/api/messaging/42/quick-send/template', $res['uri'] ?? null, 'sendTemplate uri');
assertSame('order_shipped', $res['body']['template'] ?? null, 'sendTemplate name');

// 5. listMessages with query params
$res = $client->listMessages(['direction' => 'in', 'page_size' => 10]);
assertSame('GET', $res['method'] ?? null, 'listMessages method');
assertSame('/api/messaging/42/messages?direction=in&page_size=10', $res['uri'] ?? null, 'listMessages query');

// 6. updateWebhooks
$res = $client->updateWebhooks(webhookUrl: 'https://example.com/hook');
assertSame('PUT', $res['method'] ?? null, 'updateWebhooks method');
assertSame('/api/messaging/42/webhooks', $res['uri'] ?? null, 'updateWebhooks uri');

// 7. getStatus
$res = $client->getStatus();
assertSame('/api/messaging/42/status', $res['uri'] ?? null, 'getStatus uri');

// 8. 402 subscription_required -> TwilinkerException
$expiredClient = new TwilinkerClient('php-token', 999, $baseUrl);
$caught = null;
try {
    $expiredClient->sendText('+212600000000', 'Hi');
} catch (TwilinkerException $e) {
    $caught = $e;
}
assertSame(402, $caught?->status, '402 status');
assertSame('subscription_required', $caught?->errorCode, '402 errorCode');

echo "PHP SDK tests: {$passed} assertions passed, {$failed} failed.\n";
exit($failed > 0 ? 1 : 0);

