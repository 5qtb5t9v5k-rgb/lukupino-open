-- Konseptit (7.12.2026): X:stä ja muusta somesta tallennetut jutut avataan
-- lyhyesti ja visuaalisesti omaan osioonsa /konseptit. Kaksi tyyppiä:
--   konsepti = kehikko tai ajatusmalli (esim. delegoinnin omistajuustikkaat):
--              nimi, ydin yhdellä lauseella ja kortti markdownina kuvineen
--   lyhyt    = muu some-juttu (uutinen, video, vitsi): nimi, ydin ja pari lausetta
-- Teksti on omassa taulussaan kuten tutkimus; kirjanmerkillä on vain tyyppi,
-- jotta haku (konsepti:any) ja vienti näkevät sen ilman liitosta.
CREATE TABLE IF NOT EXISTS konseptit (
  bookmark_id TEXT PRIMARY KEY,
  nimi TEXT NOT NULL,
  ydin TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
ALTER TABLE bookmarks ADD COLUMN konsepti TEXT;
CREATE INDEX IF NOT EXISTS idx_bookmarks_konsepti ON bookmarks(konsepti);
