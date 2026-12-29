-- Anggota yang dituju sebuah pertanyaan di project. Kosong = siapa saja. Hanya penunjuk: semua anggota tetap bisa melihatnya.
ALTER TABLE handoffs ADD COLUMN ask_to TEXT;
