from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional, Union

from .errors import TwilinkerError


class TwilinkerClient:
    """Zero-dependency Python client for the Twilinker Messaging API."""

    def __init__(
        self,
        token: str,
        sender_id: Union[int, str],
        base_url: str = "https://api.twilinker.com/api/messaging",
        timeout: float = 30.0,
    ) -> None:
        if not token or not token.strip():
            raise ValueError("TwilinkerClient requires a non-empty token.")
        if sender_id is None or str(sender_id).strip() == "":
            raise ValueError("TwilinkerClient requires a sender_id.")

        self.token = token.strip()
        self.sender_id = str(sender_id).strip()
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    # ---- Sending ----

    def send_text(self, to: str, body: str, **extra: Any) -> Any:
        return self.quick_send({"to": to, "type": "text", "text": {"body": body}, **extra})

    def send_media(
        self,
        to: str,
        media_type: str,
        link: str,
        caption: Optional[str] = None,
        filename: Optional[str] = None,
        **extra: Any,
    ) -> Any:
        media: Dict[str, Any] = {"link": link}
        if caption is not None:
            media["caption"] = caption
        if filename is not None:
            media["filename"] = filename
        return self.quick_send({"to": to, "type": media_type, media_type: media, **extra})

    def send_template(
        self,
        to: str,
        template: str,
        language: str = "en_US",
        components: Optional[List[Dict[str, Any]]] = None,
        **extra: Any,
    ) -> Any:
        payload: Dict[str, Any] = {
            "to": to,
            "template": template,
            "language": language,
            "components": components or [],
            **extra,
        }
        return self.request("POST", f"/{self.sender_id}/quick-send/template", body=payload)

    def quick_send(self, payload: Dict[str, Any]) -> Any:
        return self.request("POST", f"/{self.sender_id}/quick-send", body=payload)

    def send_batch(self, payload: Dict[str, Any]) -> Any:
        return self.request("POST", f"/{self.sender_id}/send", body=payload)

    def typing(self, to: str, state: str = "typing") -> Any:
        return self.request("POST", f"/{self.sender_id}/typing", body={"to": to, "state": state})

    def mark_as_read(self, message_id: Union[int, str]) -> Any:
        return self.request("POST", f"/{self.sender_id}/read/{message_id}")

    # ---- Sender, Messages, Dispatches, Groups & Webhooks ----

    def get_sender(self) -> Any:
        return self.request("GET", f"/{self.sender_id}")

    def get_status(self) -> Any:
        return self.request("GET", f"/{self.sender_id}/status")

    def list_templates(self) -> Any:
        return self.request("GET", f"/{self.sender_id}/templates")

    def list_messages(self, params: Optional[Dict[str, Any]] = None) -> Any:
        return self.request("GET", f"/{self.sender_id}/messages", query=params)

    def get_message(self, message_id: Union[int, str]) -> Any:
        return self.request("GET", f"/{self.sender_id}/messages/{message_id}")

    def list_dispatches(self, params: Optional[Dict[str, Any]] = None) -> Any:
        return self.request("GET", f"/{self.sender_id}/dispatches", query=params)

    def get_dispatch(self, dispatch_id: Union[int, str]) -> Any:
        return self.request("GET", f"/{self.sender_id}/dispatches/{dispatch_id}")

    def list_dispatch_messages(
        self, dispatch_id: Union[int, str], params: Optional[Dict[str, Any]] = None
    ) -> Any:
        return self.request(
            "GET", f"/{self.sender_id}/dispatches/{dispatch_id}/messages", query=params
        )

    def retry_dispatch(self, dispatch_id: Union[int, str]) -> Any:
        return self.request("POST", f"/{self.sender_id}/dispatches/{dispatch_id}/retry")

    def list_groups(self, params: Optional[Dict[str, Any]] = None) -> Any:
        return self.request("GET", f"/{self.sender_id}/groups", query=params)

    def sync_groups(self) -> Any:
        return self.request("POST", f"/{self.sender_id}/groups/sync")

    def get_webhooks(self) -> Any:
        return self.request("GET", f"/{self.sender_id}/webhooks")

    def update_webhooks(
        self,
        webhook_url: Optional[str] = None,
        bot_webhook_url: Optional[str] = None,
    ) -> Any:
        payload: Dict[str, Any] = {}
        if webhook_url is not None:
            payload["webhook_url"] = webhook_url
        if bot_webhook_url is not None:
            payload["bot_webhook_url"] = bot_webhook_url
        return self.request("PUT", f"/{self.sender_id}/webhooks", body=payload)

    def list_webhook_logs(self, params: Optional[Dict[str, Any]] = None) -> Any:
        return self.request("GET", f"/{self.sender_id}/webhook-logs", query=params)

    # ---- Low-level HTTP ----

    def request(
        self,
        method: str,
        path: str,
        query: Optional[Dict[str, Any]] = None,
        body: Optional[Dict[str, Any]] = None,
    ) -> Any:
        url = f"{self.base_url}{path}"
        if query:
            filtered = {k: v for k, v in query.items() if v is not None and v != ""}
            if filtered:
                url = f"{url}?{urllib.parse.urlencode(filtered)}"

        headers = {
            "Authorization": f"Bearer {self.token}",
            "Accept": "application/json",
        }
        data: Optional[bytes] = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode("utf-8")

        req = urllib.request.Request(url, data=data, headers=headers, method=method.upper())

        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                raw = resp.read().decode("utf-8")
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as err:
            raw = err.read().decode("utf-8", errors="replace")
            try:
                parsed = json.loads(raw) if raw else None
            except json.JSONDecodeError:
                parsed = raw

            message = (
                parsed.get("message")
                if isinstance(parsed, dict) and isinstance(parsed.get("message"), str)
                else f"Twilinker API error ({err.code})"
            )
            code = parsed.get("code") if isinstance(parsed, dict) else None
            raise TwilinkerError(message, err.code, body=parsed, code=code) from err

