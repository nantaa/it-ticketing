<?php

namespace Database\Seeders;

use App\Models\BriefTemplate;
use Illuminate\Database\Seeder;

class BriefTemplateSeeder extends Seeder
{
    public function run(): void
    {
        BriefTemplate::updateOrCreate(
            ['slug' => 'training_special'],
            [
                'name'         => 'Client Brief - Flyer Pelatihan K3',
                'service_type' => 'design',
                'version'      => 1,
                'is_active'    => true,
                'schema_json'  => [
                    'spec'     => 'flyer-request-form-spec.md',
                    'sections' => [
                        ['key' => 'requester', 'label' => 'Pemohon'],
                        ['key' => 'logo_photo', 'label' => 'Logo & Foto'],
                        ['key' => 'training', 'label' => 'Pelatihan'],
                        ['key' => 'schedule', 'label' => 'Metode, Jadwal & Lokasi'],
                        ['key' => 'requirements', 'label' => 'Persyaratan Peserta (teks pada flyer)'],
                        ['key' => 'facilities', 'label' => 'Fasilitas & Sertifikat'],
                        ['key' => 'contact', 'label' => 'Kontak & Catatan'],
                    ],
                ],
            ]
        );

        BriefTemplate::updateOrCreate(
            ['slug' => 'zoom_background'],
            [
                'name'         => 'Client Brief - Custom Zoom Background',
                'service_type' => 'design',
                'version'      => 1,
                'is_active'    => true,
                'schema_json'  => [
                    'sections' => [
                        [
                            'key'    => 'zoom_specs',
                            'label'  => 'Spesifikasi Zoom Background',
                            'fields' => [
                                [
                                    'key'      => 'format',
                                    'label'    => 'Format',
                                    'type'     => 'dropdown',
                                    'options'  => ['standard_16_9', 'mirror_friendly', 'event_special'],
                                    'required' => false,
                                ],
                                [
                                    'key'     => 'elements',
                                    'label'   => 'Elemen Branding',
                                    'type'    => 'checkbox_group',
                                    'options' => ['logo_delta', 'logo_klien', 'judul_acara', 'tanggal'],
                                ],
                            ],
                        ],
                    ],
                ],
            ]
        );

        BriefTemplate::updateOrCreate(
            ['slug' => 'banner'],
            [
                'name'         => 'Client Brief - Banner',
                'service_type' => 'design',
                'version'      => 1,
                'is_active'    => true,
                'schema_json'  => [
                    'variants' => ['standard', 'custom'],
                    'sections' => [
                        [
                            'key'    => 'banner_standard',
                            'label'  => 'Checklist Standar',
                            'fields' => [
                                [
                                    'key'       => 'checklist',
                                    'label'     => 'Elemen Standar',
                                    'type'      => 'checkbox_group',
                                    'options'   => ['logo_delta', 'judul_event', 'tanggal_event', 'lokasi'],
                                    'show_when' => ['variant' => 'standard'],
                                ],
                            ],
                        ],
                        [
                            'key'    => 'banner_custom',
                            'label'  => 'Checklist Custom',
                            'fields' => [
                                [
                                    'key'       => 'dimensions',
                                    'label'     => 'Ukuran Custom',
                                    'type'      => 'text',
                                    'required'  => true,
                                    'show_when' => ['variant' => 'custom'],
                                ],
                                [
                                    'key'       => 'extra_logo',
                                    'label'     => 'Tambahkan Logo Tambahan',
                                    'type'      => 'checkbox',
                                    'show_when' => ['variant' => 'custom'],
                                ],
                            ],
                        ],
                    ],
                ],
            ]
        );
    }
}

