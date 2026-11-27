<?php

declare(strict_types=1);

namespace Twilinker\Messaging;

use InvalidArgumentException;

/**
 * Zero-dependency PHP 8.1+ client for the Twilinker Messaging API.
 */
class TwilinkerClient
{
    private string $token;

    private string $senderId;

    private string $baseUrl;

    private int $timeout;

    public function __construct(
        string $token,
        int|string $senderId,
        string $baseUrl = 'https://api.twilinker.com/api/messaging',
        int $timeout = 30,
    ) {
        $token = trim($token);
        $senderId = trim((string) $senderId);

        if ($token === '') {
            throw new InvalidArgumentException('TwilinkerClient requires a non-empty token.');
        }

        if ($senderId === '') {
            throw new InvalidArgumentException('TwilinkerClient requires a senderId.');
        }

        $this->token = $token;
        $this->senderId = $senderId;
        $this->baseUrl = rtrim($baseUrl, '/');
        $this->timeout = max(1, $timeout);
    }

    /* ---- Sending ---- */

    public function sendText(string $to, string $body, array $extra = []): mixed
    {
        return $this->quickSend(array_merge([
            'to' => $to,
            'type' => 'text',
            'text' => ['body' => $body],
        ], $extra));
    }

    public function sendMedia(
        string $to,
        string $type,
        string $link,
        ?string $caption = null,
        ?string $filename = null,
        array $extra = [],
    ): mixed {
        $media = ['link' => $link];
        if ($caption !== null) {
            $media['caption'] = $caption;
        }
        if ($filename !== null) {
            $media['filename'] = $filename;
        }

        return $this->quickSend(array_merge([
            'to' => $to,
            'type' => $type,
            $type => $media,
        ], $extra));
    }

    public function sendTemplate(
        string $to,
        string $template,
        string $language = 'en_US',
        array $components = [],
        array $extra = [],
    ): mixed {
        return $this->request('POST', "/{$this->senderId}/quick-send/template", body: array_merge([
            'to' => $to,
            'template' => $template,
            'language' => $language,
            'components' => $components,
        ], $extra));
    }

    public function quickSend(array $payload): mixed
    {
        return $this->request('POST', "/{$this->senderId}/quick-send", body: $payload);
    }

    public function sendBatch(array $payload): mixed
    {
        return $this->request('POST', "/{$this->senderId}/send", body: $payload);
    }

    public function typing(string $to, string $state = 'typing'): mixed
    {
        return $this->request('POST', "/{$this->senderId}/typing", body: [
            'to' => $to,
            'state' => $state,
        ]);
    }

    public function markAsRead(int|string $messageId): mixed
    {
        return $this->request('POST', "/{$this->senderId}/read/{$messageId}");
    }

    /* ---- Sender, Messages, Dispatches, Groups & Webhooks ---- */

    public function getSender(): mixed
    {
        return $this->request('GET', "/{$this->senderId}");
    }

    public function getStatus(): mixed
    {
        return $this->request('GET', "/{$this->senderId}/status");
    }

    public function listTemplates(): mixed
    {
        return $this->request('GET', "/{$this->senderId}/templates");
    }

    public function listMessages(array $params = []): mixed
    {
        return $this->request('GET', "/{$this->senderId}/messages", query: $params);
    }

    public function getMessage(int|string $messageId): mixed
    {
        return $this->request('GET', "/{$this->senderId}/messages/{$messageId}");
    }

    public function listDispatches(array $params = []): mixed
    {
        return $this->request('GET', "/{$this->senderId}/dispatches", query: $params);
    }

    public function getDispatch(int|string $dispatchId): mixed
    {
        return $this->request('GET', "/{$this->senderId}/dispatches/{$dispatchId}");
    }

    public function listDispatchMessages(int|string $dispatchId, array $params = []): mixed
    {
        return $this->request('GET', "/{$this->senderId}/dispatches/{$dispatchId}/messages", query: $params);
    }

    public function retryDispatch(int|string $dispatchId): mixed
    {
        return $this->request('POST', "/{$this->senderId}/dispatches/{$dispatchId}/retry");
    }

    public function listGroups(array $params = []): mixed
    {
        return $this->request('GET', "/{$this->senderId}/groups", query: $params);
    }

    public function syncGroups(): mixed
    {
        return $this->request('POST', "/{$this->senderId}/groups/sync");
    }

    public function getWebhooks(): mixed
    {
        return $this->request('GET', "/{$this->senderId}/webhooks");
    }

    public function updateWebhooks(?string $webhookUrl = null, ?string $botWebhookUrl = null): mixed
    {
        $payload = [];
        if ($webhookUrl !== null) {
            $payload['webhook_url'] = $webhookUrl;
        }
        if ($botWebhookUrl !== null) {
            $payload['bot_webhook_url'] = $botWebhookUrl;
        }

        return $this->request('PUT', "/{$this->senderId}/webhooks", body: $payload);
    }

    public function listWebhookLogs(array $params = []): mixed
    {
        return $this->request('GET', "/{$this->senderId}/webhook-logs", query: $params);
    }

    /* ---- Low-level HTTP ---- */

    public function request(string $method, string $path, array $query = [], ?array $body = null): mixed
    {
        $url = $this->baseUrl.$path;

        $filtered = array_filter($query, static fn ($v) => $v !== null && $v !== '');
        if ($filtered !== []) {
            $url .= '?'.http_build_query($filtered);
        }

        $ch = curl_init($url);
        if ($ch === false) {
            throw new TwilinkerException('Unable to initialize cURL.');
        }

        $headers = [
            'Authorization: Bearer '.$this->token,
            'Accept: application/json',
        ];

        $options = [
            CURLOPT_CUSTOMREQUEST => strtoupper($method),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $this->timeout,
            CURLOPT_HTTPHEADER => $headers,
        ];

        if ($body !== null) {
            $headers[] = 'Content-Type: application/json';
            $options[CURLOPT_HTTPHEADER] = $headers;
            $options[CURLOPT_POSTFIELDS] = json_encode($body, JSON_THROW_ON_ERROR);
        }

        curl_setopt_array($ch, $options);

        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);

        if ($raw === false) {
            throw new TwilinkerException('Twilinker request failed: '.$curlError, 0);
        }

        $decoded = $raw !== '' ? json_decode($raw, true) : null;
        $data = json_last_error() === JSON_ERROR_NONE ? $decoded : $raw;

        if ($status < 200 || $status >= 300) {
            $message = is_array($data) && is_string($data['message'] ?? null)
                ? $data['message']
                : "Twilinker API error ({$status})";
            $code = is_array($data) && is_string($data['code'] ?? null) ? $data['code'] : null;

            throw new TwilinkerException($message, $status, $data, $code);
        }

        return $data;
    }
}

