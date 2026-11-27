<?php

declare(strict_types=1);

namespace Twilinker\Messaging;

use RuntimeException;

class TwilinkerException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $status = 0,
        public readonly mixed $body = null,
        public readonly ?string $errorCode = null,
    ) {
        parent::__construct($message, $status);
    }
}

