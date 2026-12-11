-- Tutkimukset näkyviin (11.12.2026): valmiita tutkimuksia oli 83, mutta ne
-- näkyivät etusivulla otsikkoriveinä eikä kortista nähnyt, mitä tutkimus
-- sanoo. Tutkimus saa saman kuin konsepti: ytimen yhdellä lauseella, ja
-- lisäksi kolme nostoa (tutkimussivun "Kolmessa lauseessa").
--   ydin, nostot_json  skilli kirjoittaa (skills/lukupino-tutki)
--   sanoja, kuvia      palvelin laskee tallennettaessa, jottei lista
--                      /tutkimukset lue 83 tutkimuksen tekstiä joka pyynnöllä
--   luettu_at          omistajan merkki, kirjoitetaan vain /ui-reitistä
ALTER TABLE research ADD COLUMN ydin TEXT;
ALTER TABLE research ADD COLUMN nostot_json TEXT;
ALTER TABLE research ADD COLUMN sanoja INTEGER;
ALTER TABLE research ADD COLUMN kuvia INTEGER;
ALTER TABLE research ADD COLUMN luettu_at TEXT;
