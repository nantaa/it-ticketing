<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('training_courses', function (Blueprint $table) {
            $table->string('certification_body', 20)->default('KEMNAKER')->after('name');
            $table->string('category_group', 120)->nullable()->after('certification_body');
            $table->string('default_method', 20)->default('Blended')->after('days');

            $table->index(['certification_body', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::table('training_courses', function (Blueprint $table) {
            $table->dropIndex(['certification_body', 'is_active']);
            $table->dropColumn(['certification_body', 'category_group', 'default_method']);
        });
    }
};

