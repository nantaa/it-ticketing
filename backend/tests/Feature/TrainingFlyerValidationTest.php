<?php

namespace Tests\Feature;

use App\Models\BriefTemplate;
use App\Models\TrainingCourse;
use App\Models\User;
use Database\Seeders\BriefTemplateSeeder;
use Database\Seeders\TrainingCourseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TrainingFlyerValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        $this->seed([TrainingCourseSeeder::class, BriefTemplateSeeder::class]);
        $this->user = User::factory()->create(['role' => 'user']);
    }

    private function validBlendedPayload(array $overrides = []): array
    {
        return array_replace_recursive([
            'service_type'        => 'design',
            'brief_template_slug' => 'training_special',
            'answers'             => [
                'due_date'         => '2027-01-05',
                'has_client_logo'  => false,
                'training_type'    => 'Ahli K3 Elevator & Eskalator',
                'jp'               => 120,
                'days'             => 12,
                'method'           => 'Blended',
                'dates_online'     => ['2027-01-11', '2027-01-12'],
                'dates_offline'    => ['2027-01-18', '2027-01-19'],
                'location'         => 'Bekasi, TC Delta',
                'diploma_level'    => 'D3',
                'diploma_major'    => 'Teknik',
                'exclude_computer' => true,
                'exclude_other'    => '',
                'req_ktp'          => true,
                'req_photo'        => true,
                'photo_background' => 'Merah',
                'req_work_letter'  => true,
                'min_2_years'      => false,
                'req_statement'    => true,
                'req_cv'           => true,
                'req_health'       => true,
                'safety_shoes'     => true,
                'safety_helmet'    => true,
                'phone'            => true,
                'laptop'           => true,
                'emodul'           => true,
                'ebahan_presentasi'=> true,
                'pin_ahli_k3'      => true,
                'training_kit_souvenir' => true,
                'lunch'            => true,
                'sertifikat'       => true,
                'skp'              => true,
                'lisensi'          => true,
                'esertifikat'      => true,
                'cp_mode'          => 'Dikosongkan',
                'extra_info'       => 'Mohon warna biru tua.',
            ],
        ], $overrides);
    }

    public function test_training_courses_endpoint_returns_seeded_master_list(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/training-courses');

        $response->assertOk()
            ->assertJsonCount(115)
            ->assertJsonFragment([
                'name'               => 'Ahli K3 Elevator & Eskalator',
                'certification_body' => 'KEMNAKER',
                'jp'                 => 120,
                'days'               => 12,
                'default_method'     => 'Classical',
            ])
            ->assertJsonFragment([
                'name'               => 'Ahli K3 Umum',
                'certification_body' => 'KEMNAKER',
                'jp'                 => 120,
                'days'               => 12,
            ])
            ->assertJsonFragment([
                'name'               => 'Fire Safety Manager (FSM)',
                'certification_body' => 'BNSP',
                'jp'                 => 30,
                'days'               => 3,
                'default_method'     => 'Online',
            ]);
    }

    public function test_creates_flyer_ticket_with_exact_title_and_json_structure(): void
    {
        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $this->validBlendedPayload());

        $response->assertCreated()
            ->assertJsonPath('title', 'Request flyer: Ahli K3 Elevator & Eskalator (2027-01-11 to 2027-01-19)')
            ->assertJsonPath('service_type', 'design')
            ->assertJsonPath('brief.answers_json.training.type', 'Ahli K3 Elevator & Eskalator')
            ->assertJsonPath('brief.answers_json.training.jp', 120)
            ->assertJsonPath('brief.answers_json.schedule.method', 'Blended')
            ->assertJsonPath('brief.answers_json.schedule.location', 'Bekasi, TC Delta')
            ->assertJsonPath('brief.answers_json.cp', null);

        // Day count mismatch (4 selected vs 12 days) warns, does not block
        $warnings = $response->json('warnings');
        $this->assertNotEmpty($warnings);

        // Blended lunch text appears in summary
        $summary = $response->json('brief.summary_text');
        $this->assertStringContainsString('Makan siang & coffee break 2x saat sesi offline', $summary);
    }

    public function test_rejects_overlapping_dates_for_blended_method(): void
    {
        $payload = $this->validBlendedPayload([
            'answers' => [
                'dates_online'  => ['2027-01-11', '2027-01-12'],
                'dates_offline' => ['2027-01-12', '2027-01-18'],
            ],
        ]);

        $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['answers.dates_offline']);
    }

    public function test_online_method_strips_location_and_forces_lunch_off(): void
    {
        $payload = $this->validBlendedPayload([
            'answers' => [
                'method'   => 'Online',
                'dates'    => ['2027-02-01', '2027-02-02'],
                'location' => 'Should Be Omitted',
                'lunch'    => true,
            ],
        ]);
        unset($payload['answers']['dates_online'], $payload['answers']['dates_offline']);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $payload);

        $response->assertCreated();
        $schedule = $response->json('brief.answers_json.schedule');
        $facilities = $response->json('brief.answers_json.facilities');

        $this->assertArrayNotHasKey('location', $schedule);
        $this->assertNotContains('lunch', $facilities);
    }

    public function test_lainnya_training_requires_custom_name_and_manual_jp_days(): void
    {
        $payload = $this->validBlendedPayload([
            'answers' => [
                'training_type' => 'Lainnya',
                'jp'            => null,
                'days'          => null,
            ],
        ]);

        $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['answers.training_custom', 'answers.jp', 'answers.days']);
    }

    public function test_cp_text_required_only_when_cp_mode_is_isi_sendiri(): void
    {
        $payload = $this->validBlendedPayload([
            'answers' => [
                'cp_mode' => 'Isi sendiri',
                'cp_text' => '',
            ],
        ]);

        $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['answers.cp_text']);

        $payload['answers']['cp_text'] = 'Budi - 081234567890';
        $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $payload)
            ->assertCreated()
            ->assertJsonPath('brief.answers_json.cp', 'Budi - 081234567890');
    }

    public function test_client_logo_required_only_when_has_client_logo_is_true(): void
    {
        $payload = $this->validBlendedPayload([
            'answers' => ['has_client_logo' => true],
        ]);

        $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['client_logo']);

        $logo = UploadedFile::fake()->image('client-logo.png', 200, 200);
        $multipart = array_merge($payload, ['client_logo' => $logo]);

        $this->actingAs($this->user, 'sanctum')
            ->post('/api/tickets', $multipart, ['Accept' => 'application/json'])
            ->assertCreated();
    }

    public function test_hidden_conditional_fields_are_omitted_from_saved_json(): void
    {
        $payload = $this->validBlendedPayload([
            'answers' => [
                'req_photo'        => false,
                'photo_background' => 'Biru',
                'req_work_letter'  => false,
                'min_2_years'      => true,
            ],
        ]);

        $response = $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/tickets', $payload);

        $response->assertCreated();
        $requirements = $response->json('brief.answers_json.requirements');
        $this->assertArrayNotHasKey('photo_background', $requirements);
        $this->assertArrayNotHasKey('min_2_years', $requirements);
    }
}

