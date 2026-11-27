# twilinker/messaging (PHP)

Zero-dependency PHP (8.1+) client for the **Twilinker Messaging API**.

## Usage

```php
<?php

use Twilinker\Messaging\TwilinkerClient;

$client = new TwilinkerClient(
    token: getenv('TWILINKER_TOKEN'),
    senderId: 123,
    // Optional: baseUrl: 'https://api.twilinker.com/api/messaging'
);

// Send a text message
$client->sendText('+212600000000', 'Hello from Twilinker!');

// Send an approved Cloud API template
$client->sendTemplate('+212600000000', 'order_shipped', 'en_US', [
    ['type' => 'body', 'parameters' => [['type' => 'text', 'text' => 'ORD-4821']]],
]);

// Inspect sender status & recent messages
$status = $client->getStatus();
$messages = $client->listMessages(['direction' => 'in', 'page_size' => 10]);
```

