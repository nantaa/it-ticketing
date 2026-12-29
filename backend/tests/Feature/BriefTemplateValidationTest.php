<?php

namespace Tests\Feature;

use App\Models\BriefTemplate;
use App\Models\User;
use Database\Seeders\BriefTemplateSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BriefTemplateValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([BriefTemplateSeeder::class]);
        $this->user = User::factory()->create(['role' => 'user']);
        $this->admin = User::factory()->create(['role' => 'admin']);
    }

    public function test_lists_active_brief_templates_by_service_type(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/brief-templates?service_type=design');

        $response->assertOk()
            ->assertJsonFragment(['slug' => 'training_special'])
            ->assertJsonFragment(['slug' => 'zoom_background'])
            ->assertJsonFragment(['slug' => 'banner']);
    }

    public function test_banner_standard_variant_does_not_require_custom_fields(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', [
                'service_type'        => 'design',
                'brief_template_slug' => 'banner',
                'variant'             => 'standard',
                'title'               => 'Banner Event Tahunan',
                'answers'             => [
                    'checklist' => ['logo_delta', 'tanggal_event'],
                ],
            ]);

        $response->assertCreated()
            ->assertJsonPath('brief.variant', 'standard');
    }

    public function test_banner_custom_variant_requires_dimensions_when_custom(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', [
                'service_type'        => 'design',
                'brief_template_slug' => 'banner',
                'variant'             => 'custom',
                'title'               => 'Banner Custom Booth',
                'answers'             => [],
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['answers.dimensions']);
    }

    public function test_rejects_invalid_dropdown_option(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', [
                'service_type'        => 'design',
                'brief_template_slug' => 'zoom_background',
                'title'               => 'Zoom BG Seminar',
                'answers'             => [
                    'format' => 'INVALID_OPTION_XYZ',
                ],
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['answers.format']);
    }

    public function test_admin_can_update_template_and_bump_version(): void
    {
        $template = BriefTemplate::where('slug', 'zoom_background')->firstOrFail();
        $oldVersion = $template->version;

        $response = $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/admin/brief-templates/{$template->id}", [
                'name'        => 'Custom Zoom Background v2',
                'schema_json' => $template->schema_json,
            ]);

        $response->assertOk()
            ->assertJsonPath('version', $oldVersion + 1)
            ->assertJsonPath('name', 'Custom Zoom Background v2');
    }
}

