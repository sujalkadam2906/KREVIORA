<?php

namespace App\Exceptions;

use RuntimeException;

class EntitlementDeniedException extends RuntimeException
{
    public function __construct(
        public readonly string $capability,
        string $message = 'Your current workspace plan does not permit this action.'
    ) {
        parent::__construct($message);
    }
}
