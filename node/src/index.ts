export interface TwilinkerConfig {
  /** Sanctum API key or Passport OAuth Bearer token. */
  token: string;
  /** Numeric WhatsApp sender ID in Twilinker. */
  senderId: number | string;
  /** Base Messaging API URL (defaults to https://api.twilinker.com/api/messaging). */
  baseUrl?: string;
  /** Request timeout in milliseconds (defaults to 30000). */
  timeoutMs?: number;
}

export type MediaType = "image" | "document" | "audio" | "video";

export class TwilinkerError extends Error {
  public readonly status: number;
  public readonly code: string | null;
  public readonly body: unknown;

  constructor(message: string, status: number, body: unknown = null, code: string | null = null) {
    super(message);
    this.name = "TwilinkerError";
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

export class TwilinkerClient {
  private readonly token: string;
  private readonly senderId: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(config: TwilinkerConfig) {
    if (!config.token || !config.token.trim()) {
      throw new Error("TwilinkerClient requires a non-empty token.");
    }
    if (config.senderId === undefined || config.senderId === null || String(config.senderId).trim() === "") {
      throw new Error("TwilinkerClient requires a senderId.");
    }

    this.token = config.token.trim();
    this.senderId = String(config.senderId).trim();
    this.baseUrl = (config.baseUrl ?? "https://api.twilinker.com/api/messaging").replace(/\/+$/, "");
    this.timeoutMs = config.timeoutMs ?? 30_000;
  }

  /* ---- Sending ---- */

  sendText(to: string, body: string, extra: Record<string, unknown> = {}) {
    return this.quickSend({
      to,
      type: "text",
      text: { body },
      ...extra,
    });
  }

  sendMedia(
    to: string,
    type: MediaType,
    media: { link: string; caption?: string; filename?: string },
    extra: Record<string, unknown> = {}
  ) {
    return this.quickSend({
      to,
      type,
      [type]: media,
      ...extra,
    });
  }

  sendTemplate(
    to: string,
    template: string,
    language = "en_US",
    components: Array<Record<string, unknown>> = [],
    extra: Record<string, unknown> = {}
  ) {
    return this.request("POST", `/${this.senderId}/quick-send/template`, {
      body: { to, template, language, components, ...extra },
    });
  }

  quickSend(payload: Record<string, unknown>) {
    return this.request("POST", `/${this.senderId}/quick-send`, { body: payload });
  }

  sendBatch(payload: Record<string, unknown>) {
    return this.request("POST", `/${this.senderId}/send`, { body: payload });
  }

  typing(to: string, state: "typing" | "paused" = "typing") {
    return this.request("POST", `/${this.senderId}/typing`, { body: { to, state } });
  }

  markAsRead(messageId: number | string) {
    return this.request("POST", `/${this.senderId}/read/${messageId}`);
  }

  /* ---- Sender, Messages, Dispatches, Groups & Webhooks ---- */

  getSender() {
    return this.request("GET", `/${this.senderId}`);
  }

  getStatus() {
    return this.request("GET", `/${this.senderId}/status`);
  }

  listTemplates() {
    return this.request("GET", `/${this.senderId}/templates`);
  }

  listMessages(params?: Record<string, string | number | undefined>) {
    return this.request("GET", `/${this.senderId}/messages`, { query: params });
  }

  getMessage(messageId: number | string) {
    return this.request("GET", `/${this.senderId}/messages/${messageId}`);
  }

  listDispatches(params?: Record<string, string | number | undefined>) {
    return this.request("GET", `/${this.senderId}/dispatches`, { query: params });
  }

  getDispatch(dispatchId: number | string) {
    return this.request("GET", `/${this.senderId}/dispatches/${dispatchId}`);
  }

  listDispatchMessages(dispatchId: number | string, params?: Record<string, string | number | undefined>) {
    return this.request("GET", `/${this.senderId}/dispatches/${dispatchId}/messages`, { query: params });
  }

  retryDispatch(dispatchId: number | string) {
    return this.request("POST", `/${this.senderId}/dispatches/${dispatchId}/retry`);
  }

  listGroups(params?: Record<string, string | number | undefined>) {
    return this.request("GET", `/${this.senderId}/groups`, { query: params });
  }

  syncGroups() {
    return this.request("POST", `/${this.senderId}/groups/sync`);
  }

  getWebhooks() {
    return this.request("GET", `/${this.senderId}/webhooks`);
  }

  updateWebhooks(payload: { webhook_url?: string | null; bot_webhook_url?: string | null }) {
    return this.request("PUT", `/${this.senderId}/webhooks`, { body: payload });
  }

  listWebhookLogs(params?: Record<string, string | number | undefined>) {
    return this.request("GET", `/${this.senderId}/webhook-logs`, { query: params });
  }

  /* ---- Low-level HTTP ---- */

  async request<T = Record<string, unknown>>(
    method: string,
    path: string,
    options: { query?: Record<string, string | number | undefined>; body?: unknown } = {}
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v !== undefined && v !== null && v !== "") {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const res = await fetch(url.toString(), {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/json",
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (!res.ok) {
      const obj = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : null;
      const message =
        (obj && typeof obj.message === "string" && obj.message) ||
        `Twilinker API error (${res.status})`;
      const code = obj && typeof obj.code === "string" ? obj.code : null;
      throw new TwilinkerError(message, res.status, data, code);
    }

    return data as T;
  }
}

export default TwilinkerClient;

