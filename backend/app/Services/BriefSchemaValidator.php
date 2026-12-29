<?php

namespace App\Services;

use App\Models\BriefTemplate;
use Illuminate\Validation\ValidationException;

class BriefSchemaValidator
{
    /**
     * Validate answers against a template's schema_json.
     * Returns only visible, validated answers (strips hidden conditional fields).
     *
     * @throws ValidationException
     */
    public function validate(BriefTemplate $template, array $rawAnswers, ?string $variant = null): array
    {
        $schema = $template->schema_json ?? [];
        $sections = $schema['sections'] ?? [];
        $context = array_merge($rawAnswers, ['variant' => $variant]);

        $errors = [];
        $clean = [];

        foreach ($sections as $section) {
            foreach ($section['fields'] ?? [] as $field) {
                $key = $field['key'] ?? null;
                if (! $key) {
                    continue;
                }

                if (! $this->isVisible($field, $context)) {
                    continue;
                }

                $type = $field['type'] ?? 'text';
                $required = (bool) ($field['required'] ?? false);
                $value = $rawAnswers[$key] ?? null;

                if ($required && $this->isEmpty($value)) {
                    $label = $field['label'] ?? $key;
                    $errors["answers.{$key}"] = ["Field {$label} wajib diisi."];
                    continue;
                }

                if ($value === null || $value === '') {
                    continue;
                }

                $options = $field['options'] ?? [];

                if (in_array($type, ['dropdown', 'radio'], true) && ! empty($options)) {
                    if (! in_array($value, $options, true)) {
                        $errors["answers.{$key}"] = ["Pilihan tidak valid untuk {$key}."];
                        continue;
                    }
                }

                if ($type === 'checkbox_group' && ! empty($options)) {
                    if (! is_array($value)) {
                        $errors["answers.{$key}"] = ["Field {$key} harus berupa daftar pilihan."];
                        continue;
                    }
                    $invalid = array_diff($value, $options);
                    if (! empty($invalid)) {
                        $errors["answers.{$key}"] = ["Terdapat pilihan tidak valid pada {$key}."];
                        continue;
                    }
                }

                if ($type === 'number' && ! is_numeric($value)) {
                    $errors["answers.{$key}"] = ["Field {$key} harus berupa angka."];
                    continue;
                }

                $clean[$key] = $value;
            }
        }

        if (! empty($errors)) {
            throw ValidationException::withMessages($errors);
        }

        return $clean;
    }

    public function buildSummary(BriefTemplate $template, array $answers, ?string $variant = null): string
    {
        $lines = ["Brief: {$template->name}"];
        if ($variant) {
            $lines[] = "Varian: {$variant}";
        }

        foreach ($answers as $key => $value) {
            $rendered = is_array($value) ? implode(', ', $value) : (is_bool($value) ? ($value ? 'Ya' : 'Tidak') : (string) $value);
            $lines[] = "- {$key}: {$rendered}";
        }

        return implode("\n", $lines);
    }

    private function isVisible(array $field, array $context): bool
    {
        $condition = $field['show_when'] ?? null;
        if (! is_array($condition)) {
            return true;
        }

        foreach ($condition as $depKey => $expected) {
            $actual = $context[$depKey] ?? null;
            if (is_array($expected)) {
                if (! in_array($actual, $expected, true)) {
                    return false;
                }
            } elseif ($actual !== $expected) {
                return false;
            }
        }

        return true;
    }

    private function isEmpty(mixed $value): bool
    {
        if ($value === null || $value === '') {
            return true;
        }
        if (is_array($value) && count($value) === 0) {
            return true;
        }

        return false;
    }
}

