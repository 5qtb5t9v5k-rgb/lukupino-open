-- Omat listat (20.12.2026): omistajan kokoamat, järjestetyt listat, esim.
-- kuuntelulista. Erillään aiheista (lists, lists_json): oma lista ei muuta
-- tallennuksen aihetta eikä väriä. Täytetään MCP:llä (*-playlist) tai
-- REST:llä (/api/omalistat), näkyy Kirjastossa ja sivulla /omalista/:id.
--
-- avain = nimi.trim().toLocaleLowerCase("fi"), laskettu Workerissa: SQLiten
-- lower() ei osaa ä:tä eikä ö:tä, joten "Kuuntelulista Ä" ja
-- "kuuntelulista ä" olisivat muuten kaksi listaa.
CREATE TABLE IF NOT EXISTS omat_listat (
  id            TEXT PRIMARY KEY,
  nimi          TEXT NOT NULL,
  avain         TEXT NOT NULL UNIQUE,
  luotu_at      TEXT NOT NULL,
  paivitetty_at TEXT NOT NULL
);

-- Rivin paikka on järjestysavain; näkyvä järjestysnumero lasketaan siitä.
-- Tallennuksen poisto poistaa sen riveiltä (deleteBookmark, src/api.ts).
CREATE TABLE IF NOT EXISTS omat_listarivit (
  lista_id    TEXT NOT NULL,
  bookmark_id TEXT NOT NULL,
  paikka      INTEGER NOT NULL,
  lisatty_at  TEXT NOT NULL,
  PRIMARY KEY (lista_id, bookmark_id)
);
CREATE INDEX IF NOT EXISTS omat_listarivit_bm ON omat_listarivit(bookmark_id);
