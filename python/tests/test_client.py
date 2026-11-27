import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

from twilinker_messaging import TwilinkerClient, TwilinkerError


class _MockHandler(BaseHTTPRequestHandler):
    requests = []

    def log_message(self, format, *args):
        pass

    def _handle(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8") if length > 0 else ""
        body = json.loads(raw) if raw else None
        self.requests.append(
            {
                "method": self.command,
                "path": self.path,
                "auth": self.headers.get("Authorization"),
                "body": body,
            }
        )

        if self.path == "/api/messaging/999/quick-send":
            self.send_response(402)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(
                json.dumps(
                    {
                        "message": "Your subscription has ended.",
                        "code": "subscription_required",
                    }
                ).encode("utf-8")
            )
            return

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(
            json.dumps({"ok": True, "method": self.command, "path": self.path, "body": body}).encode("utf-8")
        )

    def do_GET(self):
        self._handle()

    def do_POST(self):
        self._handle()

    def do_PUT(self):
        self._handle()


class TwilinkerClientTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        _MockHandler.requests = []
        cls.server = HTTPServer(("127.0.0.1", 0), _MockHandler)
        cls.port = cls.server.server_port
        cls.base_url = f"http://127.0.0.1:{cls.port}/api/messaging"
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        _MockHandler.requests.clear()

    def test_constructor_validation(self):
        with self.assertRaises(ValueError):
            TwilinkerClient("", 123)
        with self.assertRaises(ValueError):
            TwilinkerClient("tok", "")

    def test_send_and_query_endpoints(self):
        client = TwilinkerClient(token="py-token", sender_id=42, base_url=self.base_url)

        res = client.send_text("+212600000000", "Hello Python!")
        self.assertTrue(res["ok"])
        self.assertEqual(_MockHandler.requests[0]["method"], "POST")
        self.assertEqual(_MockHandler.requests[0]["path"], "/api/messaging/42/quick-send")
        self.assertEqual(_MockHandler.requests[0]["auth"], "Bearer py-token")
        self.assertEqual(
            _MockHandler.requests[0]["body"],
            {"to": "+212600000000", "type": "text", "text": {"body": "Hello Python!"}},
        )

        client.send_template("+212600000000", "order_shipped", "en_US", [{"type": "body", "parameters": []}])
        self.assertEqual(_MockHandler.requests[1]["path"], "/api/messaging/42/quick-send/template")

        client.list_messages({"direction": "in", "page_size": 10})
        self.assertEqual(_MockHandler.requests[2]["method"], "GET")
        self.assertEqual(_MockHandler.requests[2]["path"], "/api/messaging/42/messages?direction=in&page_size=10")

        client.update_webhooks(webhook_url="https://example.com/hook")
        self.assertEqual(_MockHandler.requests[3]["method"], "PUT")
        self.assertEqual(_MockHandler.requests[3]["path"], "/api/messaging/42/webhooks")

        client.get_status()
        self.assertEqual(_MockHandler.requests[4]["path"], "/api/messaging/42/status")

    def test_raises_twilinker_error_on_402(self):
        client = TwilinkerClient(token="py-token", sender_id=999, base_url=self.base_url)
        with self.assertRaises(TwilinkerError) as ctx:
            client.send_text("+212600000000", "Hi")
        self.assertEqual(ctx.exception.status, 402)
        self.assertEqual(ctx.exception.code, "subscription_required")


if __name__ == "__main__":
    unittest.main()

