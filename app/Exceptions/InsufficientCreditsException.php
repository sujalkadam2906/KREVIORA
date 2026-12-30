<?php

namespace App\Exceptions;

use RuntimeException;

class InsufficientCreditsException extends RuntimeException
{
    public function __construct(
        public readonly int $required,
        public readonly int $available,
        string $message = ''
    ) {
        parent::__construct(
            $message !== ''
                ? $message
                : "Insufficient AI credits: this operation requires {$required} credits, but only {$available} are available."
        );
    }
}
