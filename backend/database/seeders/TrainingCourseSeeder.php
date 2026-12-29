<?php

namespace Database\Seeders;

use App\Models\TrainingCourse;
use Illuminate\Database\Seeder;

/**
 * Source of truth: Jadwal Public Training KEMNAKER & BNSP 2027 (Dengan Harga).pdf
 * from Google Drive folder "Training Flyer 2026" (1rzIUr1MC12EsxX9ZlM6qOTcIiMJXFGVI).
 * No JP/days values are invented. Prices are intentionally excluded.
 */
class TrainingCourseSeeder extends Seeder
{
    public function run(): void
    {
        $courses = [
            // ── KEMNAKER — A. Listrik, Lift, Kebakaran & Konstruksi ────────────
            ['name' => 'K3 Elevator & Eskalator (Teknisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 60, 'days' => 6, 'default_method' => 'Blended'],
            ['name' => 'Ahli K3 Elevator & Eskalator', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 120, 'days' => 12, 'default_method' => 'Classical'],
            ['name' => 'K3 Listrik (Teknisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 65, 'days' => 6, 'default_method' => 'Blended'],
            ['name' => 'K3 Listrik (Ahli)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 165, 'days' => 18, 'default_method' => 'Classical'],
            ['name' => 'K3 Kebakaran Kelas D', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 25, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'K3 Kebakaran Kelas C', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 60, 'days' => 6, 'default_method' => 'Blended'],
            ['name' => 'K3 Kebakaran Kelas D & C', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 80, 'days' => 8, 'default_method' => 'Blended'],
            ['name' => 'K3 Kebakaran Kelas B', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 60, 'days' => 6, 'default_method' => 'Classical'],
            ['name' => 'K3 Kebakaran Kelas A', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 60, 'days' => 6, 'default_method' => 'Classical'],
            ['name' => 'K3 Konstruksi Ahli Muda', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 60, 'days' => 6, 'default_method' => 'Blended'],
            ['name' => 'K3 Konstruksi Ahli Madya', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 90, 'days' => 9, 'default_method' => 'Blended'],
            ['name' => 'K3 Konstruksi Ahli Utama', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 100, 'days' => 10, 'default_method' => 'Blended'],
            ['name' => 'K3 Perancah (Teknisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'K3 Perancah (Supervisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Listrik, Lift, Kebakaran & Konstruksi', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],

            // ── KEMNAKER — B. Mekanik Uap Bejana Tekan (MUBT) ──────────────────
            ['name' => 'K3 Pesawat Angkat & Pesawat Angkut (PAPA) (Ahli)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 250, 'days' => 25, 'default_method' => 'Blended'],
            ['name' => 'Pemeriksa Penguji PAPA, PTP, PUBT (Teknisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 90, 'days' => 9, 'default_method' => 'Blended'],
            ['name' => 'Gondola, Dongkrak, Mekanik, Takel, Mesin Pancang, Conveyor, Rigger (Operator)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'K3 Crane Kelas I', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'K3 Crane Kelas II', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'K3 Crane Kelas III', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'K3 Alat Berat', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'K3 Forklift Kelas I', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'K3 Forklift Kelas II', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Mesin Produksi & Perkakas, Tanur I (Operator)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'Mesin Produksi & Perkakas, Tanur II (Operator)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'K3 Diesel/Genset Kelas I & Kelas II', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'K3 Boiler Kelas I', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 60, 'days' => 6, 'default_method' => 'Blended'],
            ['name' => 'K3 Boiler Kelas II', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Juru Las (Welder) Gas & Listrik Kl. I', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 60, 'days' => 6, 'default_method' => 'Blended'],
            ['name' => 'Juru Las (Welder) Gas & Listrik Kl. II', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'Juru Las (Welder) Gas & Listrik Kl. III', 'certification_body' => 'KEMNAKER', 'category_group' => 'Mekanik Uap Bejana Tekan (MUBT)', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],

            // ── KEMNAKER — C. Lingkungan Kerja & Bahan Berbahaya ───────────────
            ['name' => 'K3 Asbes (Petugas)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'K3 Pestisida (Teknisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'K3 Deteksi Gas (Teknisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 20, 'days' => 2, 'default_method' => 'Blended'],
            ['name' => 'K3 Ruang Terbatas (Teknisi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 46, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'K3 Penyelamat Ruang Terbatas (Petugas)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'K3 Kimia (Petugas)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 78, 'days' => 8, 'default_method' => 'Blended'],
            ['name' => 'K3 Kimia (Ahli)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 120, 'days' => 12, 'default_method' => 'Classical'],
            ['name' => 'Ahli K3 Muda Lingkungan Kerja', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'Ahli K3 Madya Lingkungan Kerja', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'Ahli K3 Utama Lingkungan Kerja', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'Tenaga Kerja Bangunan Tinggi TK II', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Tenaga Kerja Pada Ketinggian Tk I', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Tenaga Kerja Pada Ketinggian Tk II', 'certification_body' => 'KEMNAKER', 'category_group' => 'Lingkungan Kerja & Bahan Berbahaya', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],

            // ── KEMNAKER — D. Kesehatan Kerja ──────────────────────────────────
            ['name' => 'Hyperkes Untuk Paramedis', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kesehatan Kerja', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'Hyperkes Untuk Dokter', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kesehatan Kerja', 'jp' => 60, 'days' => 6, 'default_method' => 'Blended'],
            ['name' => 'P3K (First Aider)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kesehatan Kerja', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'K3 Rumah Sakit', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kesehatan Kerja', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],

            // ── KEMNAKER — E. Kelembagaan (Ahli K3) & SMK3 ─────────────────────
            ['name' => 'Ahli K3 Umum', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kelembagaan (Ahli K3) & SMK3', 'jp' => 120, 'days' => 12, 'default_method' => 'Blended'],
            ['name' => 'P2K3 (Panitia Pembina K3) (non sertifikasi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kelembagaan (Ahli K3) & SMK3', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Auditor SMK3 (Sistem Manajemen K3)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kelembagaan (Ahli K3) & SMK3', 'jp' => 50, 'days' => 5, 'default_method' => 'Blended'],
            ['name' => 'Investigasi Kecelakaan (non sertifikasi)', 'certification_body' => 'KEMNAKER', 'category_group' => 'Kelembagaan (Ahli K3) & SMK3', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],

            // ── BNSP (63 Programs) ─────────────────────────────────────────────
            ['name' => 'Fire Safety Manager (FSM)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Online'],
            ['name' => 'Penanggung Jawab Pengendalian Pencemaran Udara (PPPU)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Penanggung Jawab Pengendalian Pencemaran Air (PPPA)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pemantauan dan Analisis Pengelolaan Limbah B3 (PLB3)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Penanggung Jawab Operasional Instalasi Pengendalian Pencemaran Udara (POPU)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Penanggung Jawab Operasional Pengolahan Air Limbah (POPAL)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Instalasi Pengelolaan Limbah B3 (OLB3)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'HR Manager', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'HR Supervisor', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'HR Staff', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Operator K3', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Petugas K3', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Ahli K3', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pengelolaan K3 Listrik', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Penganalisa K3 Listrik', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pengawasan K3 Industri Migas', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian K3 Industri Migas', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Paramedis K3 Muda', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Paramedis K3 Madya', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Paramedis K3 Utama', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Dokter Perusahaan', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pengelolaan Laboratorium', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pengelolaan P3K di Tempat Kerja', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pemadaman Kebakaran Migas', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Forklift', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Crane Jembatan', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Mobil Crane', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Crane Putar Tetap (Pedestal Crane)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Inspektur Pesawat Angkat', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 40, 'days' => 4, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Pemindahan Beban (Rigger)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengendalian Pemindahan Beban (Asisten Rigger)', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Gali Muat Excavator Backhoe', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Gali Muat Excavator Front Shovel', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Gali Mekanis Kontinu Mining Auger', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Gali Mekanis Kontinu Surface Miner', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Gali Mekanis Kontinu Bucket Wheel Excavator', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Angkat Dump Truck', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Gali Muat Angkut Wheel Loader', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Peralatan Pendukung Bulldozer', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Peralatan Pendukung Motor Grader', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Peralatan Pendukung Water Truck', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Peralatan Pendukung Compactor', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Peralatan Pendukung Service Truck', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Peralatan Pendukung Fuel Truck', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Alat Angkat Telehandler', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengoperasian Mesin Bor untuk Lubang Ledak Tambang Terbuka Mineral dan Batubara', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pemandu Kegiatan Pengeboran Tambang Terbuka Mineral dan Batubara', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengkaji Muda Teknis Proteksi Kebakaran', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengkaji Madya Teknis Proteksi Kebakaran', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengkaji Teknis Proteksi Kebakaran', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Teknisi Fire Alarm', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Ahli Muda Pesawat Lift dan Eskalator', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Ahli Madya Pesawat Lift dan Eskalator', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Ahli Utama Pesawat Lift dan Eskalator', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Ahli Muda Elektrikal Konstruksi Bangunan Gd.', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Ahli Madya Elektrikal Konstruksi Bangunan Gd.', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Pengawas Scaffolding', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Operator Dump Truck', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Operator Backhoe Loader', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Operator Wheel Excavator Yunior', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Operator Scaffolding', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Operator Gondola pada Bangunan Gedung', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
            ['name' => 'Operator Slinging and Rigging', 'certification_body' => 'BNSP', 'category_group' => 'BNSP', 'jp' => 30, 'days' => 3, 'default_method' => 'Blended'],
        ];

        foreach ($courses as $index => $course) {
            TrainingCourse::updateOrCreate(
                ['name' => $course['name']],
                [
                    'certification_body' => $course['certification_body'],
                    'category_group'     => $course['category_group'],
                    'jp'                 => $course['jp'],
                    'days'               => $course['days'],
                    'default_method'     => $course['default_method'],
                    'is_active'          => true,
                    'sort_order'         => $index + 1,
                ]
            );
        }
    }
}
