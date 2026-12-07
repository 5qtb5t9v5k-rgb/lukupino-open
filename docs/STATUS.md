# Lukupino — tila

**Päivitetty 7.12.2026.** Jaettava versio, auditoinnin korjaukset ja uusi Konseptit-osio ovat tuotannossa ylläpitäjän asennuksessa (julkaistu 7.12.2026), ja julkinen repo (`lukupino-open`) päivitetään samasta mainista. Kuivaharjoitus uudella tilillä puuttuu yhä.

Merkinnät: **[mitattu pvm]** = tarkistettu itse tuona päivänä (komento, kysely tai koodi). **[oletus]** = päätelty dokumentista tai commit-viestistä, ei tarkistettu.

## Alueittain

| Alue | Tila | Huomio |
|---|---|---|
| Ominaisuudet (tallennus, Hylly, litteraatit, poiminnat, tutkimus, pistokoe, viikko, MCP) | ✅ | Käytössä ylläpitäjän asennuksessa syyskuusta 2026 [oletus, CHANGELOG]. 26 MCP-työkalua haarassa (24 + konseptien 2) [mitattu 7.12.2026, `server.tool`-kutsut `src/mcp.ts`:ssä] |
| Konseptit (`/konseptit`, `/konsepti/<id>`, jono G) | ✅ | Tuotannossa 7.12.2026. Takautuva ajo: 58 korttia viimeisen kuukauden X- ja some-tallennuksista (23 konseptia, 35 lyhyttä) ja 96 alkuperäistä kuvaa; agenttien kaaviot tarkistettu kuvakaappauksin [mitattu 7.12.2026]. Jono G käynnistyy, kun rikastusrutiini lukee tämän repon |
| Tyyppitarkistus | ✅ | `npm ci --legacy-peer-deps` ja `npx tsc --noEmit` ilman virheitä [mitattu 7.11.2026] |
| Yleistys jaettavaksi | ✅ | Koodissa ei kovakoodattua asennusosoitetta: MCP:n linkit tulevat pyynnöstä, skillit ja skriptit lukevat `LUKUPINO_URL`in [mitattu 7.11.2026, git grep] |
| `/asennus` ja `/asennus.json` | ✅ | Tuotannossa: pakolliset asetukset kunnossa, migraatiot 15/15, `ROUTINE_TOKEN` asetettu [mitattu 7.12.2026] |
| Asennus agentilla (`INSTALL.md`) | 🟡 | Kirjoitettu 16 vaiheeseen; ei vielä ajettu läpi uudella Cloudflare- ja GitHub-tilillä [mitattu 7.11.2026] |
| Resurssien automaattinen luonti | 🟡 | Julkisessa `wrangler.jsonc`:ssä ei tunnisteita; `wrangler deploy` (≥ 4.45) luo D1:n ja KV:n Cloudflaren ohjeen mukaan [oletus, ei testattu] |
| iPhone-pikakomento iCloud-linkkinä | ❌ | Rakennusohje on (`docs/IPHONE.md`), jaettavaa linkkiä tuontikysymyksillä ei vielä ole |
| Rutiinit | 🟡 | Logiikka repossa (`routines/aamu.md`, `routines/pistokoe.md`), kehotteet ohuita käynnistimiä. Ylläpitäjän rikastus lukee yhä vanhaa skillikopiota, kunnes tämä repo lisätään rutiinin repoihin; kehote vaihtaa itse uuteen, kun repo on istunnossa [mitattu 7.12.2026] |
| Kuvakaappaukset | ✅ | 16 kuvaa `docs/kuvat/`-kansiossa kuvitteellisella demodatalla (myös Konseptit); toistettavissa `scripts/kuvakaappaukset/` [mitattu 7.12.2026] |
| Käyttöliittymän pikkuviat | 🟡 | Kuvatessa löytyi 8, joista kortin tähtien tyyli korjattu. Jäljellä [mitattu 7.11.2026]: hyllyrivi napsahtaa reunaan (`scroll-padding` puuttuu); pistokoebannerilla ei sivumarginaalia alle 1000 px; pitkä kirjan nimi katkeaa selässä ilman tavutusta; `/lue` näyttää lähdetekstin yhtenä kappaleena (`Db.clip()` litistää rivinvaihdot); `/pistokoe`n *Kaikki kokeet* -linkki leikkautuu 390 px:n puhelimessa; "1 poimintaa"; `/viikko` näyttää osittain vastatun kokeen "ei tehty" |
| CI | 🟡 | GitHub Actions ajaa `tsc`:n ja julkaisun tunnistevartijan jokaisessa PR:ssä; ensimmäistä ajoa ei vielä nähty [oletus] |
| Julkinen repo | ✅ | `5qtb5t9v5k-rgb/lukupino-open`, julkinen, ensimmäinen versio pushattu 7.11.2026 yhtenä committina ilman historiaa [mitattu 7.11.2026] |
| Testit | ❌ | Ei yksikkö- eikä integraatiotestejä; MCP testataan vain tuotannossa |
| Turvallisuusauditointi | 🟡 | Ajettu 7.11.2026 (`quick`, vain lähdekoodi): 0 vahvistettua, 6 epäilyä, kaikki korjattu tai lievennetty (`SECURITY.md`). Korjaukset tuotannossa 7.12.2026 [mitattu 7.12.2026]. Toinen kierros profiililla `standard` tekemättä |
| Podcast-merkki (`/api/merkki`) | ❌ | Vain suunnitelma (`docs/KAYTTO.md`, *Suunnitteilla*) |

## Seuraavaksi

1. **Rikastusrutiini lukemaan tätä repoa:** lisää repo rutiinin repoihin Routines-näkymässä. Jono G (konseptit) ja tunnuksilla toimivat skriptit tulevat silloin käyttöön (ylläpitäjälle: `docs/OMA-ASENNUS.md`).
2. **Kuivaharjoitus:** asenna uudelle Cloudflare- ja GitHub-tilille pelkän `INSTALL.md`:n varassa ja korjaa ohje jumikohdista.
3. **Toinen auditointi** profiililla `standard` ja epäilyjen tarkistus ajossa (`SECURITY.md`).
4. **Jaettava pikakomento** iCloud-linkiksi tuontikysymyksillä; linkki `docs/IPHONE.md`:hen.
5. **Yksityinen haavoittuvuusilmoitus** päälle julkisen repon asetuksista.

## Avoimet päätökset

1. **Deploy to Cloudflare -nappi:** se loisi resurssit ja kysyisi salaisuudet ilman terminaalia, mutta vaatii julkisen repon ja testin. Lisätäänkö?
2. **Testit:** riittääkö `tsc` ja `/asennus.json`, vai tehdäänkö savutesti (esim. `wrangler dev` + curl) CI:hin?
3. **Kieli:** käyttöliittymä on vain suomeksi. Tarvitaanko englanti, jos käyttäjiä tulee muualta?
4. **`migrate-from-karakeep.py`** on juuressa. Siirretäänkö `scripts/`-kansioon?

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
| [migrations/](../migrations/) | D1-skeeman muutokset 0001–0014 |
| [scripts/kuvakaappaukset/](../scripts/kuvakaappaukset/) | Demodata ja kuvakaappausten toisto |
| [scripts/infograafi/](../scripts/infograafi/) | Infograafin lähde (HTML) ja sen piirto kuvaksi |
