<?php

namespace App\Services;

use App\Models\TrainingCourse;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class TrainingFlyerService
{
    private const FACILITY_LABELS = [
        'emodul'                => 'E-Modul',
        'ebahan_presentasi'     => 'E-Bahan Presentasi',
        'pin_ahli_k3'           => 'Pin Ahli K3',
        'training_kit_souvenir' => 'Training Kit & Souvenir',
        'lunch'                 => 'Makan siang & coffee break',
    ];

    private const CERTIFICATE_LABELS = [
        'sertifikat'  => 'Sertifikat',
        'skp'         => 'SKP',
        'lisensi'     => 'Lisensi',
        'esertifikat' => 'E-Sertifikat',
    ];

    /**
     * Validate and transform K3 Training Flyer request payload per flyer-request-form-spec.md.
     *
     * @return array{title: string, answers_json: array, summary_text: string, warnings: array, due_date: ?string}
     *
     * @throws ValidationException
     */
    public function process(array $answers, User $user, Request $request): array
    {
        $errors = [];
        $warnings = [];

        $trainingType = $answers['training_type'] ?? null;
        if (! $trainingType) {
            $errors['answers.training_type'] = ['Jenis pelatihan wajib dipilih.'];
        }

        $jp = $answers['jp'] ?? null;
        $days = $answers['days'] ?? null;
        $trainingName = $trainingType;

        if ($trainingType === 'Lainnya') {
            $customName = trim((string) ($answers['training_custom'] ?? ''));
            if ($customName === '') {
                $errors['answers.training_custom'] = ['Nama pelatihan wajib diisi untuk pilihan Lainnya.'];
            } else {
                $trainingName = $customName;
            }
            if ($jp === null || $jp === '') {
                $errors['answers.jp'] = ['JP wajib diisi untuk pilihan Lainnya.'];
            }
            if ($days === null || $days === '') {
                $errors['answers.days'] = ['Jumlah hari wajib diisi untuk pilihan Lainnya.'];
            }
        } elseif ($trainingType) {
            $course = TrainingCourse::where('name', $trainingType)->where('is_active', true)->first();
            if ($course) {
                $jp = $jp ?? $course->jp;
                $days = $days ?? $course->days;
            }
            if ($jp === null || $jp === '') {
                $errors['answers.jp'] = ['JP wajib diisi.'];
            }
            if ($days === null || $days === '') {
                $errors['answers.days'] = ['Jumlah hari wajib diisi.'];
            }
        }

        // Logo upload rule
        $hasClientLogo = filter_var($answers['has_client_logo'] ?? false, FILTER_VALIDATE_BOOLEAN);
        if ($hasClientLogo && ! $request->hasFile('client_logo')) {
            $errors['client_logo'] = ['Upload logo klien wajib jika Tambahkan logo klien dicentang.'];
        }

        // Method & schedule rules
        $method = $answers['method'] ?? 'Classical';
        if (! in_array($method, ['Classical', 'Online', 'Blended'], true)) {
            $errors['answers.method'] = ['Metode pelatihan tidak valid.'];
        }

        $schedule = ['method' => $method];
        $allDates = [];

        if ($method === 'Blended') {
            $onlineDates = array_values(array_unique((array) ($answers['dates_online'] ?? [])));
            $offlineDates = array_values(array_unique((array) ($answers['dates_offline'] ?? [])));

            if (empty($onlineDates)) {
                $errors['answers.dates_online'] = ['Tanggal sesi online wajib diisi untuk metode Blended.'];
            }
            if (empty($offlineDates)) {
                $errors['answers.dates_offline'] = ['Tanggal sesi offline wajib diisi untuk metode Blended.'];
            }

            $overlap = array_intersect($onlineDates, $offlineDates);
            if (! empty($overlap)) {
                $errors['answers.dates_offline'] = [
                    'Tanggal online dan offline tidak boleh sama: ' . implode(', ', $overlap),
                ];
            }

            sort($onlineDates);
            sort($offlineDates);
            $schedule['online'] = $onlineDates;
            $schedule['offline'] = $offlineDates;
            $schedule['location'] = trim((string) ($answers['location'] ?? '')) ?: 'Bekasi, TC Delta';
            $allDates = array_merge($onlineDates, $offlineDates);
        } elseif ($method === 'Online') {
            $dates = array_values(array_unique((array) ($answers['dates'] ?? [])));
            if (empty($dates)) {
                $errors['answers.dates'] = ['Tanggal pelatihan wajib diisi.'];
            }
            sort($dates);
            $schedule['dates'] = $dates;
            // location explicitly omitted for Online
            $allDates = $dates;
        } else {
            // Classical
            $dates = array_values(array_unique((array) ($answers['dates'] ?? [])));
            if (empty($dates)) {
                $errors['answers.dates'] = ['Tanggal pelatihan wajib diisi.'];
            }
            sort($dates);
            $schedule['dates'] = $dates;
            $schedule['location'] = trim((string) ($answers['location'] ?? '')) ?: 'Bekasi, TC Delta';
            $allDates = $dates;
        }

        // CP rule
        $cpMode = $answers['cp_mode'] ?? 'Dikosongkan';
        $cpValue = null;
        if ($cpMode === 'Isi sendiri') {
            $cpText = trim((string) ($answers['cp_text'] ?? ''));
            if ($cpText === '') {
                $errors['answers.cp_text'] = ['Nama dan nomor WhatsApp wajib diisi jika CP diisi sendiri.'];
            } else {
                $cpValue = $cpText;
            }
        }

        // Validate diploma level
        $diplomaLevel = $answers['diploma_level'] ?? 'D3';
        if (! in_array($diplomaLevel, ['SMP', 'SMA', 'D3', 'S1'], true)) {
            $errors['answers.diploma_level'] = ['Ijazah minimal tidak valid.'];
        }

        if (! empty($errors)) {
            throw ValidationException::withMessages($errors);
        }

        // Warn (do not block) if selected date count differs from days
        $selectedCount = count(array_unique($allDates));
        $daysInt = (int) $days;
        if ($selectedCount !== $daysInt) {
            $warnings[] = "Jumlah tanggal dipilih ({$selectedCount}) berbeda dari jumlah hari ({$daysInt}).";
        }

        // Build requirements (omit hidden conditional keys)
        $exclusions = [];
        if (filter_var($answers['exclude_computer'] ?? true, FILTER_VALIDATE_BOOLEAN)) {
            $exclusions[] = 'Teknik Komputer';
        }
        $excludeOther = trim((string) ($answers['exclude_other'] ?? ''));
        if ($excludeOther !== '') {
            $exclusions[] = $excludeOther;
        }

        $documents = [];
        foreach (['ktp' => 'req_ktp', 'photo' => 'req_photo', 'work_letter' => 'req_work_letter', 'statement' => 'req_statement', 'cv' => 'req_cv', 'health' => 'req_health'] as $outKey => $inKey) {
            if (filter_var($answers[$inKey] ?? true, FILTER_VALIDATE_BOOLEAN)) {
                $documents[] = $outKey;
            }
        }

        $equipment = [];
        foreach (['safety_shoes', 'safety_helmet', 'phone', 'laptop'] as $eqKey) {
            if (filter_var($answers[$eqKey] ?? true, FILTER_VALIDATE_BOOLEAN)) {
                $equipment[] = $eqKey;
            }
        }

        $requirements = [
            'diploma_level' => $diplomaLevel,
            'diploma_major' => $answers['diploma_major'] ?? 'Teknik',
            'exclusions'    => $exclusions,
            'documents'     => $documents,
            'equipment'     => $equipment,
        ];

        if (in_array('photo', $documents, true)) {
            $bg = $answers['photo_background'] ?? 'Merah';
            $requirements['photo_background'] = in_array($bg, ['Merah', 'Biru'], true) ? $bg : 'Merah';
        }
        if (in_array('work_letter', $documents, true)) {
            $requirements['min_2_years'] = filter_var($answers['min_2_years'] ?? false, FILTER_VALIDATE_BOOLEAN);
        }

        // Facilities (Online forces lunch off/omitted)
        $facilities = [];
        foreach (array_keys(self::FACILITY_LABELS) as $facKey) {
            if ($facKey === 'lunch' && $method === 'Online') {
                continue;
            }
            if (filter_var($answers[$facKey] ?? true, FILTER_VALIDATE_BOOLEAN)) {
                $facilities[] = $facKey;
            }
        }

        // Certificates
        $certificates = [];
        foreach (array_keys(self::CERTIFICATE_LABELS) as $certKey) {
            if (filter_var($answers[$certKey] ?? true, FILTER_VALIDATE_BOOLEAN)) {
                $certificates[] = $certKey;
            }
        }

        $dueDate = $answers['due_date'] ?? null;
        $extraInfo = (string) ($answers['extra_info'] ?? '');

        sort($allDates);
        $firstDate = $allDates[0] ?? '-';
        $lastDate = $allDates[count($allDates) - 1] ?? '-';
        $title = "Request flyer: {$trainingName} ({$firstDate} to {$lastDate})";

        $answersJson = [
            'requester'    => [
                'name'     => $user->name,
                'email'    => $user->email,
                'due_date' => $dueDate,
            ],
            'training'     => [
                'type' => $trainingName,
                'jp'   => (int) $jp,
                'days' => $daysInt,
            ],
            'schedule'     => $schedule,
            'requirements' => $requirements,
            'facilities'   => $facilities,
            'certificates' => $certificates,
            'cp'           => $cpValue,
            'extra_info'   => $extraInfo,
        ];

        $facilityTexts = array_map(function (string $key) use ($method) {
            if ($key === 'lunch' && $method === 'Blended') {
                return 'Makan siang & coffee break 2x saat sesi offline';
            }

            return self::FACILITY_LABELS[$key] ?? $key;
        }, $facilities);

        $certTexts = array_map(fn (string $key) => self::CERTIFICATE_LABELS[$key] ?? $key, $certificates);

        $summaryLines = [
            '1. Pemohon',
            "- Nama: {$user->name}",
            "- Email: {$user->email}",
            '- Flyer dibutuhkan tanggal: ' . ($dueDate ?: '-'),
            '',
            '2. Logo & Foto',
            '- Tambahkan logo klien: ' . ($hasClientLogo ? 'Ya' : 'Tidak'),
            '',
            '3. Pelatihan',
            "- Jenis: {$trainingName}",
            "- JP: {$jp}",
            "- Jumlah hari: {$daysInt}",
            '',
            '4. Metode, Jadwal & Lokasi',
            "- Metode: {$method}",
            $method === 'Blended'
                ? '- Online: ' . implode(', ', $schedule['online']) . ' | Offline: ' . implode(', ', $schedule['offline'])
                : '- Tanggal: ' . implode(', ', $schedule['dates']),
        ];

        if ($method !== 'Online') {
            $summaryLines[] = '- Lokasi: ' . $schedule['location'];
        }

        $summaryLines = array_merge($summaryLines, [
            '',
            '5. Persyaratan Peserta (teks pada flyer)',
            "- Ijazah minimal: {$diplomaLevel} " . ($requirements['diploma_major'] ?? ''),
            '- Kecuali: ' . (empty($exclusions) ? '-' : implode(', ', $exclusions)),
            '- Dokumen: ' . (empty($documents) ? '-' : implode(', ', $documents)),
            '- Perlengkapan: ' . (empty($equipment) ? '-' : implode(', ', $equipment)),
            '',
            '6. Fasilitas & Sertifikat',
            '- Fasilitas: ' . (empty($facilityTexts) ? '-' : implode(', ', $facilityTexts)),
            '- Sertifikat: ' . (empty($certTexts) ? '-' : implode(', ', $certTexts)),
            '',
            '7. Kontak & Catatan',
            '- CP di flyer: ' . ($cpValue ?? 'Dikosongkan'),
            '- Info tambahan: ' . ($extraInfo !== '' ? $extraInfo : '-'),
        ]);

        return [
            'title'        => $title,
            'answers_json' => $answersJson,
            'summary_text' => implode("\n", $summaryLines),
            'warnings'     => $warnings,
            'due_date'     => $dueDate,
        ];
    }
}

