<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Department;
use App\Models\SlaRule;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Departments
        $depts = [
            ['name' => 'IT Infrastructure', 'description' => 'Network, servers, hardware'],
            ['name' => 'Software & Applications', 'description' => 'Software support and dev tools'],
            ['name' => 'Finance & Accounting', 'description' => 'Finance department IT support'],
            ['name' => 'HR & Administration', 'description' => 'HR systems and admin tools'],
        ];
        foreach ($depts as $d) Department::firstOrCreate(['name' => $d['name']], $d);

        // Categories
        $cats = [
            ['name' => 'Hardware Issue', 'description' => 'PC, laptop, printer hardware', 'default_priority' => 'medium'],
            ['name' => 'Network / Internet', 'description' => 'Connectivity and network issues', 'default_priority' => 'high'],
            ['name' => 'Software / Application', 'description' => 'App crashes, installation, bugs', 'default_priority' => 'medium'],
            ['name' => 'Account & Access', 'description' => 'Password reset, unlock, permissions', 'default_priority' => 'high'],
            ['name' => 'Email Issue', 'description' => 'Email not working, spam, config', 'default_priority' => 'medium'],
            ['name' => 'Data & Backup', 'description' => 'Data recovery, backup failures', 'default_priority' => 'critical'],
        ];
        foreach ($cats as $c) Category::firstOrCreate(['name' => $c['name']], $c);

        // SLA Rules
        $slas = [
            ['priority' => 'critical', 'response_time_minutes' => 30,   'resolution_time_minutes' => 240,  'is_active' => true],
            ['priority' => 'high',     'response_time_minutes' => 120,  'resolution_time_minutes' => 480,  'is_active' => true],
            ['priority' => 'medium',   'response_time_minutes' => 480,  'resolution_time_minutes' => 1440, 'is_active' => true],
            ['priority' => 'low',      'response_time_minutes' => 1440, 'resolution_time_minutes' => 4320, 'is_active' => true],
        ];
        foreach ($slas as $s) SlaRule::firstOrCreate(['priority' => $s['priority']], $s);

        $itDept = Department::where('name', 'IT Infrastructure')->first();

        // Admin user
        User::firstOrCreate(['email' => 'admin@delta.co.id'], [
            'name'          => 'System Admin',
            'password'      => Hash::make('password'),
            'role'          => 'admin',
            'department_id' => $itDept?->id,
        ]);

        // Agent users
        User::firstOrCreate(['email' => 'budi@delta.co.id'], [
            'name'          => 'Budi Santoso',
            'password'      => Hash::make('password'),
            'role'          => 'agent',
            'department_id' => $itDept?->id,
        ]);

        User::firstOrCreate(['email' => 'siti@delta.co.id'], [
            'name'          => 'Siti Rahayu',
            'password'      => Hash::make('password'),
            'role'          => 'agent',
            'department_id' => $itDept?->id,
        ]);

        // Regular user
        User::firstOrCreate(['email' => 'user@delta.co.id'], [
            'name'     => 'End User',
            'password' => Hash::make('password'),
            'role'     => 'user',
        ]);

        $this->command->info('Delta Helpdesk seeded successfully!');
        $this->command->info('Admin:  admin@delta.co.id / password');
        $this->command->info('Agent:  budi@delta.co.id / password');
        $this->command->info('User:   user@delta.co.id / password');
    }
}
