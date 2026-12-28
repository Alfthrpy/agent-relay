-- Kategori bahasan sebuah kartu project (mis. Login, Pembayaran), untuk menyaring keputusan, pertanyaan, dan dokumen.
-- Satu per kartu. Boleh diubah anggota lain, karena ini penataan, bukan isi kiriman.
ALTER TABLE handoffs ADD COLUMN category TEXT;
