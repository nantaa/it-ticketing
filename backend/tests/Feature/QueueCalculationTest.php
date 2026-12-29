<?php

namespace Tests\Feature;

use App\Models\Ticket;
use App\Models\User;
use App\Services\QueueService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QueueCalculationTest extends TestCase
{
    use RefreshDatabase;

    private User $requester;
    private User $otherUser;
    private User $agent;

    protected function setUp(): void
    {
        parent::setUp();
        $this->requester = User::factory()->create(['role' => 'user']);
        $this->otherUser = User::factory()->create(['role' => 'user']);
        $this->agent = User::factory()->create(['role' => 'agent']);
    }

    public function test_separate_queues_for_design_and_it_support_with_priority_and_fifo(): void
    {
        $designLow = Ticket::create([
            'ticket_number' => 'DLT-1001',
            'title'         => 'Design Low',
            'description'   => 'Secret client note A',
            'service_type'  => 'design',
            'priority'      => 'low',
            'status'        => 'open',
            'source'        => 'web',
            'user_id'       => $this->requester->id,
        ]);
        $designHigh = Ticket::create([
            'ticket_number' => 'DLT-1002',
            'title'         => 'Design High',
            'description'   => 'Secret client note B',
            'service_type'  => 'design',
            'priority'      => 'high',
            'status'        => 'open',
            'source'        => 'web',
            'user_id'       => $this->requester->id,
        ]);
        $itTicket = Ticket::create([
            'ticket_number' => 'DLT-1003',
            'title'         => 'Laptop WiFi',
            'description'   => 'Cannot connect',
            'service_type'  => 'it_support',
            'priority'      => 'medium',
            'status'        => 'open',
            'source'        => 'web',
            'user_id'       => $this->requester->id,
        ]);

        app(QueueService::class)->recompute('design');
        app(QueueService::class)->recompute('it_support');

        $this->assertEquals(1, $designHigh->fresh()->queue_number);
        $this->assertEquals(2, $designLow->fresh()->queue_number);
        $this->assertEquals(1, $itTicket->fresh()->queue_number);

        // Anonymized public queue leaks no private description
        $response = $this->actingAs($this->otherUser, 'sanctum')
            ->getJson('/api/queue?service_type=design');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.ticket_number', 'DLT-1002')
            ->assertJsonPath('data.0.queue_number', 1)
            ->assertJsonPath('data.1.ticket_number', 'DLT-1001')
            ->assertJsonPath('data.1.queue_number', 2);

        $this->assertStringNotContainsString('Secret client note', $response->getContent());
    }

    public function test_waiting_info_removes_ticket_from_active_queue_and_recomputes(): void
    {
        $first = Ticket::create([
            'ticket_number' => 'DLT-2001',
            'title'         => 'First',
            'description'   => 'First desc',
            'service_type'  => 'design',
            'priority'      => 'medium',
            'status'        => 'open',
            'source'        => 'web',
            'user_id'       => $this->requester->id,
        ]);
        $second = Ticket::create([
            'ticket_number' => 'DLT-2002',
            'title'         => 'Second',
            'description'   => 'Second desc',
            'service_type'  => 'design',
            'priority'      => 'medium',
            'status'        => 'open',
            'source'        => 'web',
            'user_id'       => $this->requester->id,
        ]);

        app(QueueService::class)->recompute('design');
        $this->assertEquals(1, $first->fresh()->queue_number);
        $this->assertEquals(2, $second->fresh()->queue_number);

        $this->actingAs($this->agent, 'sanctum')
            ->postJson("/api/tickets/{$first->id}/status", ['status' => 'waiting_info'])
            ->assertOk();

        $this->assertNull($first->fresh()->queue_number);
        $this->assertEquals(1, $second->fresh()->queue_number);
    }

    public function test_manual_reorder_requires_reason_and_logs_audit_entry(): void
    {
        $ticket = Ticket::create([
            'ticket_number' => 'DLT-3001',
            'title'         => 'Urgent Banner',
            'description'   => 'Board meeting',
            'service_type'  => 'design',
            'priority'      => 'low',
            'status'        => 'open',
            'source'        => 'web',
            'user_id'       => $this->requester->id,
        ]);

        $this->actingAs($this->agent, 'sanctum')
            ->postJson("/api/tickets/{$ticket->id}/reorder", ['priority' => 'critical'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['reason']);

        $this->actingAs($this->agent, 'sanctum')
            ->postJson("/api/tickets/{$ticket->id}/reorder", [
                'priority' => 'critical',
                'reason'   => 'Diminta direktur untuk acara besok pagi',
            ])
            ->assertOk()
            ->assertJsonPath('priority', 'critical')
            ->assertJsonPath('priority_override_reason', 'Diminta direktur untuk acara besok pagi');

        $this->assertDatabaseHas('ticket_logs', [
            'ticket_id' => $ticket->id,
            'action'    => 'priority_override',
        ]);
    }
}

