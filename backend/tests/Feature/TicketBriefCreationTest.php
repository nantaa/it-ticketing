<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\BriefTemplateSeeder;
use Database\Seeders\TrainingCourseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TicketBriefCreationTest extends TestCase
{
    use RefreshDatabase;

    public function test_ticket_creation_with_brief_assigns_queue_and_allows_owner_to_fetch_brief(): void
    {
        $this->seed([TrainingCourseSeeder::class, BriefTemplateSeeder::class]);
        $owner = User::factory()->create(['role' => 'user', 'name' => 'Rifai', 'email' => 'rifai@delta.co.id']);
        $other = User::factory()->create(['role' => 'user']);

        $create = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/tickets', [
                'service_type'        => 'design',
                'brief_template_slug' => 'training_special',
                'answers'             => [
                    'training_type'    => 'Ahli K3 Umum',
                    'jp'               => 120,
                    'days'             => 12,
                    'method'           => 'Classical',
                    'dates'            => ['2027-03-01', '2027-03-02'],
                    'location'         => 'Bekasi, TC Delta',
                    'diploma_level'    => 'D3',
                    'cp_mode'          => 'Dikosongkan',
                ],
            ]);

        $create->assertCreated()
            ->assertJsonPath('queue_number', 1)
            ->assertJsonPath('brief.answers_json.requester.name', 'Rifai')
            ->assertJsonPath('brief.answers_json.requester.email', 'rifai@delta.co.id');

        $ticketId = $create->json('id');

        $this->actingAs($owner, 'sanctum')
            ->getJson("/api/tickets/{$ticketId}/brief")
            ->assertOk()
            ->assertJsonPath('answers_json.training.type', 'Ahli K3 Umum');

        // Another regular user cannot view private brief answers
        $this->actingAs($other, 'sanctum')
            ->getJson("/api/tickets/{$ticketId}/brief")
            ->assertForbidden();
    }
}

