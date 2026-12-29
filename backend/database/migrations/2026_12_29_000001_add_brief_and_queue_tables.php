<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('brief_templates', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 80)->unique();
            $table->string('name');
            $table->enum('service_type', ['design', 'it_support'])->default('design');
            $table->unsignedInteger('version')->default(1);
            $table->boolean('is_active')->default(true);
            $table->json('schema_json');
            $table->timestamps();

            $table->index(['service_type', 'is_active']);
        });

        Schema::create('training_courses', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->unsignedSmallInteger('jp');
            $table->unsignedSmallInteger('days');
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->enum('service_type', ['design', 'it_support'])->default('it_support')->after('description');
            $table->unsignedInteger('estimated_turnaround_hours')->default(24)->after('service_type');
            $table->foreignId('default_brief_template_id')->nullable()->after('estimated_turnaround_hours')
                ->constrained('brief_templates')->nullOnDelete();
        });

        Schema::table('tickets', function (Blueprint $table) {
            $table->enum('service_type', ['design', 'it_support'])->default('it_support')->after('category_id');
            $table->string('status', 30)->default('open')->change();
            $table->unsignedInteger('queue_number')->nullable()->after('status');
            $table->text('priority_override_reason')->nullable()->after('queue_number');
            $table->date('requested_due_date')->nullable()->after('priority_override_reason');
            $table->timestamp('estimated_start_at')->nullable()->after('requested_due_date');
            $table->timestamp('estimated_completion_at')->nullable()->after('estimated_start_at');
            $table->timestamp('started_at')->nullable()->after('estimated_completion_at');
            $table->foreignId('brief_template_id')->nullable()->after('started_at')
                ->constrained('brief_templates')->nullOnDelete();
            $table->unsignedSmallInteger('brief_version')->nullable()->after('brief_template_id');

            $table->index(['service_type', 'status', 'queue_number']);
        });

        Schema::create('ticket_briefs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->unique()->constrained('tickets')->cascadeOnDelete();
            $table->foreignId('brief_template_id')->constrained('brief_templates')->cascadeOnDelete();
            $table->unsignedInteger('template_version')->default(1);
            $table->string('variant', 50)->nullable();
            $table->json('answers_json');
            $table->text('summary_text')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_briefs');

        Schema::table('tickets', function (Blueprint $table) {
            $table->dropIndex(['service_type', 'status', 'queue_number']);
            $table->dropConstrainedForeignId('brief_template_id');
            $table->dropColumn([
                'service_type',
                'queue_number',
                'priority_override_reason',
                'requested_due_date',
                'estimated_start_at',
                'estimated_completion_at',
                'started_at',
                'brief_version',
            ]);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropConstrainedForeignId('default_brief_template_id');
            $table->dropColumn(['service_type', 'estimated_turnaround_hours']);
        });

        Schema::dropIfExists('training_courses');
        Schema::dropIfExists('brief_templates');
    }
};

