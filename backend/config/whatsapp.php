<?php

return [

    /*
    |==========================================================================
    | WhatsApp Provider Configuration
    |==========================================================================
    |
    | Switch between providers by changing WHATSAPP_PROVIDER in .env:
    |   - "meta"   → Meta / Facebook Cloud API (official, free tier)
    |   - "wablas" → WABLAS third-party gateway (easier setup, paid)
    |
    */

    'provider' => env('WHATSAPP_PROVIDER', 'meta'),

    /*
    |--------------------------------------------------------------------------
    | META / Facebook Cloud API
    |--------------------------------------------------------------------------
    | Documentation: https://developers.facebook.com/docs/whatsapp/cloud-api
    |
    | Required .env keys (WHATSAPP_PROVIDER=meta):
    |   WHATSAPP_META_API_URL=https://graph.facebook.com/v19.0
    |   WHATSAPP_META_PHONE_NUMBER_ID=<your_phone_number_id>
    |   WHATSAPP_META_ACCESS_TOKEN=<your_permanent_access_token>
    |   WHATSAPP_META_WEBHOOK_SECRET=<your_webhook_verify_token>
    |
    | Setup steps (see WHATSAPP_SETUP.md for full guide):
    |   1. Create a Meta App at https://developers.facebook.com
    |   2. Add WhatsApp product
    |   3. Get a test phone number → copy Phone Number ID
    |   4. Generate a permanent System User token
    |   5. Set Webhook URL to: https://your-domain.com/api/webhook/whatsapp
    |   6. Subscribe to the "messages" webhook field
    */
    'meta' => [
        'api_url'        => env('WHATSAPP_META_API_URL', 'https://graph.facebook.com/v19.0'),
        'phone_number_id'=> env('WHATSAPP_META_PHONE_NUMBER_ID', ''),
        'access_token'   => env('WHATSAPP_META_ACCESS_TOKEN', ''),
        'webhook_secret' => env('WHATSAPP_META_WEBHOOK_SECRET', ''),
    ],

    /*
    |--------------------------------------------------------------------------
    | WABLAS Gateway API
    |--------------------------------------------------------------------------
    | Documentation: https://wablas.com/documentation
    |
    | Required .env keys (WHATSAPP_PROVIDER=wablas):
    |   WHATSAPP_WABLAS_API_URL=https://console.wablas.com/api
    |   WHATSAPP_WABLAS_TOKEN=<your_api_token>
    |   WHATSAPP_WABLAS_WEBHOOK_SECRET=<optional_secret_for_incoming_hook>
    |
    | Setup steps:
    |   1. Register at https://wablas.com and purchase a plan
    |   2. Connect your WhatsApp number via QR scan in the WABLAS dashboard
    |   3. Go to Settings → API Token → copy the token
    |   4. Go to Webhook → set URL to: https://your-domain.com/api/webhook/wablas
    |   5. Enable "Incoming Message" webhook events
    |
    | WABLAS send message endpoint:
    |   POST {api_url}/send-message
    |   Authorization: {token}
    |   Body: { "phone": "628xxx", "message": "hello" }
    |
    | WABLAS incoming webhook shape (differs from Meta):
    |   { "phone": "628xxx", "message": "text", "messageId": "xxx", "pushName": "name" }
    */
    'wablas' => [
        'api_url'        => env('WHATSAPP_WABLAS_API_URL', 'https://console.wablas.com/api'),
        'token'          => env('WHATSAPP_WABLAS_TOKEN', ''),
        'webhook_secret' => env('WHATSAPP_WABLAS_WEBHOOK_SECRET', ''),
    ],

    /*
    |--------------------------------------------------------------------------
    | Shared settings (apply to all providers)
    |--------------------------------------------------------------------------
    */
    'spam_limit' => env('WHATSAPP_SPAM_LIMIT', 5),   // max open tickets per phone per day
    'queue'      => env('WHATSAPP_QUEUE', 'whatsapp'),

];
