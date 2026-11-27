# Twilinker Messaging SDKs

Official zero-dependency SDKs for the **Twilinker Messaging API** (`/api/messaging`), available for **Node.js / TypeScript**, **Python**, and **PHP**.

Every SDK is initialized with just your **API / OAuth Bearer token** and your **WhatsApp `sender_id`**.

---

## Packages

| Language | Package | Path | Runtime |
| :--- | :--- | :--- | :--- |
| **Node.js / TypeScript** | `@twilinker/messaging` | [`node/`](./node) | Node.js 18+ (built-in `fetch`) |
| **Python** | `twilinker-messaging` | [`python/`](./python) | Python 3.9+ (stdlib `urllib`) |
| **PHP** | `twilinker/messaging` | [`php/`](./php) | PHP 8.1+ (`ext-curl`, `ext-json`) |

---

## Quick Examples

### Node.js / TypeScript
```ts
import { TwilinkerClient } from "@twilinker/messaging";

const client = new TwilinkerClient({
  token: process.env.TWILINKER_TOKEN!,
  senderId: 123,
});

await client.sendText("+212600000000", "Hello from Twilinker!");
```

### Python
```python
from twilinker_messaging import TwilinkerClient

client = TwilinkerClient(token="YOUR_TWILINKER_TOKEN", sender_id=123)
client.send_text("+212600000000", "Hello from Twilinker!")
```

### PHP
```php
<?php

use Twilinker\Messaging\TwilinkerClient;

$client = new TwilinkerClient(token: getenv('TWILINKER_TOKEN'), senderId: 123);
$client->sendText('+212600000000', 'Hello from Twilinker!');
```

---

## Supported Methods

All three SDKs expose the same Messaging API surface:

- **Sending**: `sendText` / `send_text`, `sendMedia` / `send_media`, `sendTemplate` / `send_template`, `quickSend` / `quick_send`, `sendBatch` / `send_batch`, `typing`, `markAsRead` / `mark_as_read`
- **Sender & Groups**: `getSender`, `getStatus`, `listTemplates`, `listGroups`, `syncGroups`
- **Messages & Dispatches**: `listMessages`, `getMessage`, `listDispatches`, `getDispatch`, `listDispatchMessages`, `retryDispatch`
- **Webhooks**: `getWebhooks`, `updateWebhooks`, `listWebhookLogs`

---

## Running Tests

```bash
# Node.js
cd node && npm test

# Python
cd python && PYTHONPATH=. python3 -m unittest discover -s tests -v

# PHP
cd php && php tests/TwilinkerClientTest.php
```

---

## Documentation

Full API reference and OAuth scope documentation: **https://api.twilinker.com/docs/messaging**
