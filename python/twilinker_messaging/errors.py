from __future__ import annotations

from typing import Any, Optional


class TwilinkerError(Exception):
    """Raised when the Twilinker Messaging API returns a non-2xx response."""

    def __init__(
        self,
        message: str,
        status: int,
        body: Any = None,
        code: Optional[str] = None,
    ) -> None:
        super().__init__(message)
        self.status = status
        self.body = body
        self.code = code

