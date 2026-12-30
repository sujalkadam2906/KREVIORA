<?php

namespace App\Http\Controllers;

use App\Services\RazorpayWebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RazorpayWebhookController extends Controller
{
    public function handle(Request $request, RazorpayWebhookService $webhooks): JsonResponse
    {
        $rawBody = (string) $request->getContent();
        $signature = (string) $request->header('X-Razorpay-Signature', '');
        $eventId = $request->header('X-Razorpay-Event-Id');

        $result = $webhooks->handleRaw(
            $rawBody,
            $signature,
            is_string($eventId) ? $eventId : null
        );

        return response()->json([
            'status' => $result['status'],
            'message' => $result['message'],
        ], $result['http_status']);
    }
}
