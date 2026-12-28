-- Sampai mana seseorang sudah melihat sebuah percakapan di web. Terpisah dari reads, yang mencatat
-- kartu dibuka (oleh orang atau AI-nya), jadi melihat chat tidak mengosongkan inbox AI.
CREATE TABLE seen (
  name TEXT NOT NULL,
  chat TEXT NOT NULL,      -- nama teman, atau "p:<id>" untuk project
  last_id INTEGER NOT NULL,
  PRIMARY KEY (name, chat)
);
