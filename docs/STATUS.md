# Lukupino — tila

**Päivitetty 11.12.2026.** Visuaalisen suunnan ensimmäinen vaihe, *Tutkimukset näkyviin*, on tuotannossa ylläpitäjän asennuksessa (julkaistu 11.12.2026, PR #7), ja julkinen repo (`lukupino-open`) päivitetään samasta mainista. Ylläpitäjän rutiini kirjoittaa ytimen uusiin tutkimuksiin vasta, kun se lukee tätä repoa. Kuivaharjoitus uudella tilillä puuttuu yhä.

Merkinnät: **[mitattu pvm]** = tarkistettu itse tuona päivänä (komento, kysely tai koodi). **[oletus]** = päätelty dokumentista tai commit-viestistä, ei tarkistettu.

## Alueittain

| Alue | Tila | Huomio |
|---|---|---|
| Ominaisuudet (tallennus, Hylly, litteraatit, poiminnat, tutkimus, pistokoe, viikko, MCP) | ✅ | Käytössä ylläpitäjän asennuksessa syyskuusta 2026 [oletus, CHANGELOG]. 26 MCP-työkalua [mitattu 11.12.2026, tuotannon `tools/list`] |
| Tutkimukset näkyviin (kortti, `/tutkimukset`, ydin ja kolme nostoa, luettu-merkki) | ✅ | Tuotannossa 11.12.2026. 83 valmista tutkimusta, joista jokaisella on ydin ja kolme nostoa; täydennysjono (`GET /api/research?ilman=ydin`) on tyhjä; tekstit ja päiväykset ennallaan (verrattu ennen täydennystä otettuun kopioon); lista 83 riviä, 43 kt, 136–209 ms pilviympäristöstä mitattuna; `save-research` kentillä `ydin` ja `nostot` kokeiltu MCP:llä [mitattu 11.12.2026]. Tuotannon sivuja ei ole katsottu selaimessa, koska kirjautuminen on omistajan: sivut on tarkistettu paikallisesti demodatalla |
| Konseptit (`/konseptit`, `/konsepti/<id>`, jono G) | ✅ | Tuotannossa 7.12.2026. Takautuva ajo: 58 korttia viimeisen kuukauden X- ja some-tallennuksista (23 konseptia, 35 lyhyttä) ja 96 alkuperäistä kuvaa; agenttien kaaviot tarkistettu kuvakaappauksin [mitattu 7.12.2026]. Jono G käynnistyy, kun rikastusrutiini lukee tämän repon |
| Tyyppitarkistus | ✅ | `npx tsc --noEmit` ilman virheitä [mitattu 11.12.2026] |
| Yleistys jaettavaksi | ✅ | Koodissa ei kovakoodattua asennusosoitetta: MCP:n linkit tulevat pyynnöstä, skillit ja skriptit lukevat `LUKUPINO_URL`in [mitattu 7.11.2026, git grep] |
| `/asennus` ja `/asennus.json` | ✅ | Tuotannossa: pakolliset asetukset kunnossa, migraatiot 16/16, `ROUTINE_TOKEN` asetettu, 613 tallennusta [mitattu 11.12.2026] |
| Asennus agentilla (`INSTALL.md`) | 🟡 | Kirjoitettu 16 vaiheeseen; ei vielä ajettu läpi uudella Cloudflare- ja GitHub-tilillä [mitattu 7.11.2026] |
| Resurssien automaattinen luonti | 🟡 | Julkisessa `wrangler.jsonc`:ssä ei tunnisteita; `wrangler deploy` (≥ 4.45) luo D1:n ja KV:n Cloudflaren ohjeen mukaan [oletus, ei testattu] |
| iPhone-pikakomento iCloud-linkkinä | ❌ | Rakennusohje on (`docs/IPHONE.md`), jaettavaa linkkiä tuontikysymyksillä ei vielä ole |
| Rutiinit | 🟡 | Logiikka repossa (`routines/aamu.md`, `routines/pistokoe.md`), kehotteet ohuita käynnistimiä. Ylläpitäjän rikastus lukee yhä vanhaa skillikopiota, kunnes tämä repo lisätään rutiinin repoihin; kehote vaihtaa itse uuteen, kun repo on istunnossa [mitattu 7.12.2026]. Sama koskee tutkimusskillin uutta vaihetta 3c (ydin ja nostot) ja täydennystä: siihen asti uusi tutkimus syntyy ilman ydintä ja kortti näyttää tekstin ensimmäisen virkkeen [mitattu 11.12.2026] |
| Kuvakaappaukset | ✅ | 17 kuvaa `docs/kuvat/`-kansiossa kuvitteellisella demodatalla (myös Konseptit ja Tutkimukset); toistettavissa `scripts/kuvakaappaukset/`. Tutkimuskortin kansi piirretään tunnisteesta, joten kannet vaihtuvat jokaisella kylvöllä [mitattu 11.12.2026] |
| Käyttöliittymän pikkuviat | 🟡 | Kuvatessa löytyi 8, joista kortin tähtien tyyli korjattu. Jäljellä [mitattu 7.11.2026]: hyllyrivi napsahtaa reunaan (`scroll-padding` puuttuu); pistokoebannerilla ei sivumarginaalia alle 1000 px; pitkä kirjan nimi katkeaa selässä ilman tavutusta; `/lue` näyttää lähdetekstin yhtenä kappaleena (`Db.clip()` litistää rivinvaihdot); `/pistokoe`n *Kaikki kokeet* -linkki leikkautuu 390 px:n puhelimessa; "1 poimintaa"; `/viikko` näyttää osittain vastatun kokeen "ei tehty". Tutkimuskortin katselmoinnista jäi [mitattu 11.12.2026]: aiheen nimen alun siivous pudottaa muut kuin suomen kirjaimet (É, kyrilliset), jolloin lista näkyy väärin tai nimellä *Ei listaa*; pitkä katkeamaton listan nimi voi venyttää korttia sivusuunnassa; etusivu hakee koko tutkimuslistan (enintään 500) kolmea korttia varten; 320 px:n puhelimessa otsikkopalkki ylittää leveyden 3 px |
| CI | 🟡 | GitHub Actions ajaa `tsc`:n ja julkaisun tunnistevartijan jokaisessa PR:ssä; ensimmäistä ajoa ei vielä nähty [oletus] |
| Julkinen repo | ✅ | `5qtb5t9v5k-rgb/lukupino-open`, julkinen, ensimmäinen versio pushattu 7.11.2026 yhtenä committina ilman historiaa [mitattu 7.11.2026] |
| Testit | 🟡 | Tutkimuksilla savutesti `scripts/savutesti-tutkimus.mjs`: 22 testiä paikallista palvelinta ja Chromiumia vasten (REST, `/ui/*`, etusivu, `/tutkimukset`, tutkimussivu) [mitattu 11.12.2026]. Ei CI:ssä. Muulla koodilla ei testejä; MCP testataan vain tuotannossa |
| Turvallisuusauditointi | 🟡 | Ajettu 7.11.2026 (`quick`, vain lähdekoodi): 0 vahvistettua, 6 epäilyä, kaikki korjattu tai lievennetty (`SECURITY.md`). Korjaukset tuotannossa 7.12.2026 [mitattu 7.12.2026]. Toinen kierros profiililla `standard` tekemättä |
| Podcast-merkki (`/api/merkki`) | ❌ | Vain suunnitelma (`docs/KAYTTO.md`, *Suunnitteilla*) |

## Seuraavaksi

1. **Rikastusrutiini lukemaan tätä repoa:** lisää repo rutiinin repoihin Routines-näkymässä. Jono G (konseptit), tutkimusten ydin ja nostot sekä tunnuksilla toimivat skriptit tulevat silloin käyttöön (ylläpitäjälle: `docs/OMA-ASENNUS.md`).
2. **Visuaalisen suunnan vaihe 2, *Yksi ilme*:** yhteinen kuori ja navigaatio kaikille sivuille, yhdet tyylimuuttujat, linkki Tutkimuksiin otsikkopalkista. Vaiheen 1 suunnitelma ja ratkaisut: `docs/superpowers/` (vain yksityisessä repossa).
3. **Tutkimuskortin pienet viat ja tutkimukset vientiin:** rivi *Käyttöliittymän pikkuviat* ja avoin päätös 5.
4. **Kuivaharjoitus:** asenna uudelle Cloudflare- ja GitHub-tilille pelkän `INSTALL.md`:n varassa ja korjaa ohje jumikohdista. Samalla jaettava pikakomento iCloud-linkiksi (`docs/IPHONE.md`).
5. **Toinen auditointi** profiililla `standard` (`SECURITY.md`) ja yksityinen haavoittuvuusilmoitus päälle julkisen repon asetuksista.

## Avoimet päätökset

1. **Deploy to Cloudflare -nappi:** se loisi resurssit ja kysyisi salaisuudet ilman terminaalia, mutta vaatii julkisen repon ja testin. Lisätäänkö?
2. **Testit:** tutkimuksilla on nyt savutesti, mutta se ajetaan käsin. Viedäänkö se CI:hin (vaatii `wrangler dev`in ja Chromiumin), ja laajennetaanko muihin osiin?
3. **Kieli:** käyttöliittymä on vain suomeksi. Tarvitaanko englanti, jos käyttäjiä tulee muualta?
4. **`migrate-from-karakeep.py`** on juuressa. Siirretäänkö `scripts/`-kansioon?
5. **Tutkimukset varmuuskopioon:** `/api/export` ei sisällä tutkimusten tekstiä, ydintä, nostoja eikä luettu-merkkiä, joten viikoittainen vienti ei palauta niitä, jos kanta katoaa [mitattu 11.12.2026]. Lisätäänkö ne vientiin vai omaan päätteeseensä?
6. **Uusi teksti nollaa luettu-merkin ja päiväyksen:** kun tutkimus kirjoitetaan uudelleen, se näkyy taas uutena ja lukemattomana. Onko tämä oikein myös pienissä korjauksissa?

## Dokumenttikartta

| Dokumentti | Mitä kertoo |
|---|---|
| [README.md](../README.md) | Etusivu: mitä Lukupino tekee, asennuslause agentille, tasot, dokumentaation hakemisto |
| [docs/ALOITA-TASTA.md](ALOITA-TASTA.md) | Nollasta: sanasto, tilit, laitteet, tasot, kustannukset, kuka näkee mitä |
| [INSTALL.md](../INSTALL.md) | Agentin asennus-, päivitys- ja poisto-ohje |
| [docs/IPHONE.md](IPHONE.md) | Pikakomento, kotivalikko, testaus, vianetsintä |
| [docs/MCP.md](MCP.md) | Claude-liitin, Claude Code ja muut MCP-asiakkaat |
| [docs/UKK.md](UKK.md) | Usein kysytyt kysymykset (agentti vastaa näistä, skilli `lukupino-apu`) |
| [docs/KAYTTO.md](KAYTTO.md) | Ominaisuudet käyttöohjeineen ja päätteineen |
| [routines/README.md](../routines/README.md) | Rutiinien luonti, ympäristömuuttujat, Käynnistä nyt |
| [AGENTS.md](../AGENTS.md) | Jatkokehitys agenteille: kartta, invariantit, reseptit, dokumentaatiosäännöt |
| [CLAUDE.md](../CLAUDE.md) | Claude Code -kohtaiset huomiot |
| [docs/ARCHITECTURE.md](ARCHITECTURE.md) | Rakenne, tiedonkulku, oikeudet, tietomalli, ratkaisut |
| [docs/STATUS.md](STATUS.md) | Tämä: tila, seuraavat askeleet, avoimet päätökset |
| [docs/INFRA.md](INFRA.md) | Palvelut, nimet, rajat, kustannukset |
| [docs/CHANGELOG.md](CHANGELOG.md) | Muutokset ja miksi niillä oli väliä |
| [SECURITY.md](../SECURITY.md) | Uhkamalli, tokenit, auditointi, ilmoittaminen |
| [skills/](../skills/) | Clauden skillit; lähteiden säännöt `skills/lukupino-rikasta/LAHTEET.md` |
| [migrations/](../migrations/) | D1-skeeman muutokset 0001–0016 |
| [scripts/kuvakaappaukset/](../scripts/kuvakaappaukset/) | Demodata ja kuvakaappausten toisto |
| [scripts/savutesti-tutkimus.mjs](../scripts/savutesti-tutkimus.mjs) | Tutkimusten savutesti paikallista palvelinta vasten |
| `docs/superpowers/` (vain yksityisessä repossa) | Suunnitteludokumentit: *Tutkimukset näkyviin* -vaiheen ratkaisut (`specs/`) ja toteutussuunnitelma (`plans/`) |
| [scripts/infograafi/](../scripts/infograafi/) | Infograafin lähde (HTML) ja sen piirto kuvaksi |
