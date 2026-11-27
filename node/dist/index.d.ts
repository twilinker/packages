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
export declare class TwilinkerError extends Error {
    readonly status: number;
    readonly code: string | null;
    readonly body: unknown;
    constructor(message: string, status: number, body?: unknown, code?: string | null);
}
export declare class TwilinkerClient {
    private readonly token;
    private readonly senderId;
    private readonly baseUrl;
    private readonly timeoutMs;
    constructor(config: TwilinkerConfig);
    sendText(to: string, body: string, extra?: Record<string, unknown>): Promise<Record<string, unknown>>;
    sendMedia(to: string, type: MediaType, media: {
        link: string;
        caption?: string;
        filename?: string;
    }, extra?: Record<string, unknown>): Promise<Record<string, unknown>>;
    sendTemplate(to: string, template: string, language?: string, components?: Array<Record<string, unknown>>, extra?: Record<string, unknown>): Promise<Record<string, unknown>>;
    quickSend(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
    sendBatch(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
    typing(to: string, state?: "typing" | "paused"): Promise<Record<string, unknown>>;
    markAsRead(messageId: number | string): Promise<Record<string, unknown>>;
    getSender(): Promise<Record<string, unknown>>;
    getStatus(): Promise<Record<string, unknown>>;
    listTemplates(): Promise<Record<string, unknown>>;
    listMessages(params?: Record<string, string | number | undefined>): Promise<Record<string, unknown>>;
    getMessage(messageId: number | string): Promise<Record<string, unknown>>;
    listDispatches(params?: Record<string, string | number | undefined>): Promise<Record<string, unknown>>;
    getDispatch(dispatchId: number | string): Promise<Record<string, unknown>>;
    listDispatchMessages(dispatchId: number | string, params?: Record<string, string | number | undefined>): Promise<Record<string, unknown>>;
    retryDispatch(dispatchId: number | string): Promise<Record<string, unknown>>;
    listGroups(params?: Record<string, string | number | undefined>): Promise<Record<string, unknown>>;
    syncGroups(): Promise<Record<string, unknown>>;
    getWebhooks(): Promise<Record<string, unknown>>;
    updateWebhooks(payload: {
        webhook_url?: string | null;
        bot_webhook_url?: string | null;
    }): Promise<Record<string, unknown>>;
    listWebhookLogs(params?: Record<string, string | number | undefined>): Promise<Record<string, unknown>>;
    request<T = Record<string, unknown>>(method: string, path: string, options?: {
        query?: Record<string, string | number | undefined>;
        body?: unknown;
    }): Promise<T>;
}
export default TwilinkerClient;
