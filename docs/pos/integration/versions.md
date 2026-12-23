---
title: Versi
description: v1 hanya bertambah. Yang boleh berubah tanpa pemberitahuan, dan yang tidak.
sidebar_position: 53
---

# Versi

Versi ada di alamatnya: `/merchant/v1`. Versi ini hanya bertambah.

**Bisa terjadi kapan saja**, jadi siapkan program Anda:

- Field baru di jawaban. Abaikan yang tidak Anda kenal.
- Nilai baru, misalnya `status`, `channel`, atau `method` yang belum ada. Perlakukan sebagai "lainnya", jangan berhenti.
- Alamat baru, parameter baru yang tidak wajib, dan kode kesalahan baru.

**Tidak akan terjadi di v1:** field dihapus, berganti nama, atau berganti arti.

Kalau suatu saat ada v2, v1 tetap jalan paling sedikit 12 bulan setelah pengumumannya, dan pemilik kunci diberi tahu lewat email.

Simpan cursor sebagai teks apa adanya. Isi dan panjangnya bisa berubah.

## Riwayat

| Waktu         | Perubahan                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Desember 2026 | v1 pertama kali dibuka: membaca, mengubah, pesanan dan pembayaran dari luar, meja, promosi, pengeluaran, absensi, webhook |
