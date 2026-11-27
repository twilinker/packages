export class TwilinkerError extends Error {
    status;
    code;
    body;
    constructor(message, status, body = null, code = null) {
        super(message);
        this.name = "TwilinkerError";
        this.status = status;
        this.code = code;
        this.body = body;
    }
}
export class TwilinkerClient {
    token;
    senderId;
    baseUrl;
    timeoutMs;
    constructor(config) {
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
    sendText(to, body, extra = {}) {
        return this.quickSend({
            to,
            type: "text",
            text: { body },
            ...extra,
        });
    }
    sendMedia(to, type, media, extra = {}) {
        return this.quickSend({
            to,
            type,
            [type]: media,
            ...extra,
        });
    }
    sendTemplate(to, template, language = "en_US", components = [], extra = {}) {
        return this.request("POST", `/${this.senderId}/quick-send/template`, {
            body: { to, template, language, components, ...extra },
        });
    }
    quickSend(payload) {
        return this.request("POST", `/${this.senderId}/quick-send`, { body: payload });
    }
    sendBatch(payload) {
        return this.request("POST", `/${this.senderId}/send`, { body: payload });
    }
    typing(to, state = "typing") {
        return this.request("POST", `/${this.senderId}/typing`, { body: { to, state } });
    }
    markAsRead(messageId) {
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
    listMessages(params) {
        return this.request("GET", `/${this.senderId}/messages`, { query: params });
    }
    getMessage(messageId) {
        return this.request("GET", `/${this.senderId}/messages/${messageId}`);
    }
    listDispatches(params) {
        return this.request("GET", `/${this.senderId}/dispatches`, { query: params });
    }
    getDispatch(dispatchId) {
        return this.request("GET", `/${this.senderId}/dispatches/${dispatchId}`);
    }
    listDispatchMessages(dispatchId, params) {
        return this.request("GET", `/${this.senderId}/dispatches/${dispatchId}/messages`, { query: params });
    }
    retryDispatch(dispatchId) {
        return this.request("POST", `/${this.senderId}/dispatches/${dispatchId}/retry`);
    }
    listGroups(params) {
        return this.request("GET", `/${this.senderId}/groups`, { query: params });
    }
    syncGroups() {
        return this.request("POST", `/${this.senderId}/groups/sync`);
    }
    getWebhooks() {
        return this.request("GET", `/${this.senderId}/webhooks`);
    }
    updateWebhooks(payload) {
        return this.request("PUT", `/${this.senderId}/webhooks`, { body: payload });
    }
    listWebhookLogs(params) {
        return this.request("GET", `/${this.senderId}/webhook-logs`, { query: params });
    }
    /* ---- Low-level HTTP ---- */
    async request(method, path, options = {}) {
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
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        }
        catch {
            data = text;
        }
        if (!res.ok) {
            const obj = typeof data === "object" && data !== null ? data : null;
            const message = (obj && typeof obj.message === "string" && obj.message) ||
                `Twilinker API error (${res.status})`;
            const code = obj && typeof obj.code === "string" ? obj.code : null;
            throw new TwilinkerError(message, res.status, data, code);
        }
        return data;
    }
}
export default TwilinkerClient;
