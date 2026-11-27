# twilinker-messaging (Python)

Zero-dependency Python (3.9+) client for the **Twilinker Messaging API**.

## Usage

```python
from twilinker_messaging import TwilinkerClient

client = TwilinkerClient(
    token="YOUR_TWILINKER_TOKEN",
    sender_id=123,
    # Optional: base_url="https://api.twilinker.com/api/messaging"
)

# Send a text message
client.send_text("+212600000000", "Hello from Twilinker!")

# Send an approved Cloud API template
client.send_template(
    "+212600000000",
    template="order_shipped",
    language="en_US",
    components=[{"type": "body", "parameters": [{"type": "text", "text": "ORD-4821"}]}],
)

# Inspect sender status & recent messages
status = client.get_status()
messages = client.list_messages({"direction": "in", "page_size": 10})
```

