# @twilinker/messaging (Node.js / TypeScript)

Zero-dependency Node.js (18+) & TypeScript client for the **Twilinker Messaging API**.

## Usage

```ts
import { TwilinkerClient } from "@twilinker/messaging";

const client = new TwilinkerClient({
  token: process.env.TWILINKER_TOKEN!,
  senderId: 123,
  // Optional: baseUrl: "https://api.twilinker.com/api/messaging"
});

// Send a text message
await client.sendText("+212600000000", "Hello from Twilinker!");

// Send an approved Cloud API template
await client.sendTemplate("+212600000000", "order_shipped", "en_US", [
  { type: "body", parameters: [{ type: "text", text: "ORD-4821" }] },
]);

// Inspect sender status & recent messages
const status = await client.getStatus();
const messages = await client.listMessages({ direction: "in", page_size: 10 });
```

