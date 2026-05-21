<?php

namespace App\Jobs;

use App\Models\Notification;
use App\Events\NotificationCreated;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendNotificationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(
        public int $userId,
        public string $type,
        public string $title,
        public string $body,
        public array $data = [],
    ) {
        $this->onQueue('notifications');
    }

    public function handle(): void
    {
        $notification = Notification::create([
            'user_id' => $this->userId,
            'type'    => $this->type,
            'title'   => $this->title,
            'body'    => $this->body,
            'data'    => $this->data,
        ]);

        // Broadcast real-time notification
        broadcast(new NotificationCreated($notification))->toOthers();
    }
}
