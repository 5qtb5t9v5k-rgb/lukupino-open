# Lukupino — tila

**Päivitetty 18.12.2026.** Visuaalisen suunnan toinen vaihe, *Yksi ilme* (yksi teema, nimetty navigaatio, Kirjasto omana välilehtenään, kortti ilman pudotusvalikoita), on tuotannossa ylläpitäjän asennuksessa (julkaistu 12.12.2026, PR #8). Sen ensimmäinen korjaus omistajan palautteesta, plus pois puhelimen alapalkista, julkaistiin 18.12.2026 (PR #9). Julkinen repo (`lukupino-open`) päivitetään samasta mainista. Sivuja ei ole vielä käyty järjestelmällisesti läpi iPhonen Safarilla. Ensimmäinen vaihe, *Tutkimukset näkyviin*, on tuotannossa (11.12.2026, PR #7). Ylläpitäjän rutiini kirjoittaa ytimen uusiin tutkimuksiin vasta, kun se lukee tätä repoa. Kuivaharjoitus uudella tilillä puuttuu yhä.

Merkinnät: **[mitattu pvm]** = tarkistettu itse tuona päivänä (komento, kysely tai koodi). **[oletus]** = päätelty dokumentista tai commit-viestistä, ei tarkistettu.

## Alueittain

| Alue | Tila | Huomio |
|---|---|---|
| Ominaisuudet (tallennus, Hylly, litteraatit, poiminnat, tutkimus, pistokoe, viikko, MCP) | ✅ | Käytössä ylläpitäjän asennuksessa syyskuusta 2026 [oletus, CHANGELOG]. 26 MCP-työkalua [mitattu 11.12.2026, tuotannon `tools/list`] |
| Tutkimukset näkyviin (kortti, `/tutkimukset`, ydin ja kolme nostoa, luettu-merkki) | ✅ | Tuotannossa 11.12.2026. 83 valmista tutkimusta, joista jokaisella on ydin ja kolme nostoa; täydennysjono (`GET /api/research?ilman=ydin`) on tyhjä; tekstit ja päiväykset ennallaan (verrattu ennen täydennystä otettuun kopioon); lista 83 riviä, 43 kt, 136–209 ms pilviympäristöstä mitattuna; `save-research` kentillä `ydin` ja `nostot` kokeiltu MCP:llä [mitattu 11.12.2026]. Tuotannon sivuja ei ole katsottu selaimessa, koska kirjautuminen on omistajan: sivut on tarkistettu paikallisesti demodatalla |
| Yksi ilme (teema `src/teema.ts`, navigaatio `src/kuori.ts`, `/kirjasto`, kortti ilman pudotusvalikoita, auditoinnin hionta) | ✅ | Tuotannossa 12.12.2026 (PR #8): uloskirjautuneena `/`, `/kirjasto` ja `/tutkimukset` palauttavat kirjautumissivun uudella teemalla eivätkä dataa, `/ui/search` vastaa 401, `/asennus.json` näyttää migraatiot 16/16 ja MCP vastaa [mitattu 12.12.2026, tuotanto]. Plus pois puhelimen alapalkista julkaistu 18.12.2026 (PR #9): uloskirjautuneen sivun CSS:ssä on sääntö, joka piilottaa plussan alle 760 px:n leveydellä (72/72 vastausta julkaisun jälkeen), migraatiot 16/16, 650 tallennusta ja MCP vastaa [mitattu 18.12.2026, tuotanto]. Kirjautuneita sivuja ei ole nähty tuotannossa selaimella, koska kirjautuminen on omistajan. Paikallisesti: `node scripts/savutesti-ilme.mjs` → 58 testiä läpi (jokainen sivu 390 ja 320 px:n leveydellä, vaalea ja tumma), `savutesti-tutkimus` 22 testiä läpi, `tsc` puhdas [mitattu 11.12.2026, paikallinen palvelin ja Chromium]. iPhonen Safarilla ei ole katsottu. Auditoinnin löydökset ja niiden käsittely: `docs/superpowers/specs/2026-12-11-yksi-ilme-design.md` (vain yksityisessä repossa). Ei muutoksia dataan, rajapintoihin eikä asetuksiin |
| Konseptit (`/konseptit`, `/konsepti/<id>`, jono G) | ✅ | Tuotannossa 7.12.2026. Takautuva ajo: 58 korttia viimeisen kuukauden X- ja some-tallennuksista (23 konseptia, 35 lyhyttä) ja 96 alkuperäistä kuvaa; agenttien kaaviot tarkistettu kuvakaappauksin [mitattu 7.12.2026]. Jono G käynnistyy, kun rikastusrutiini lukee tämän repon |
| Tyyppitarkistus | ✅ | `npx tsc --noEmit` ilman virheitä [mitattu 11.12.2026] |
| Yleistys jaettavaksi | ✅ | Koodissa ei kovakoodattua asennusosoitetta: MCP:n linkit tulevat pyynnöstä, skillit ja skriptit lukevat `LUKUPINO_URL`in [mitattu 7.11.2026, git grep] |
| `/asennus` ja `/asennus.json` | ✅ | Tuotannossa: pakolliset asetukset kunnossa, migraatiot 16/16, `ROUTINE_TOKEN` asetettu, 613 tallennusta [mitattu 11.12.2026] |
| Asennus agentilla (`INSTALL.md`) | 🟡 | Kirjoitettu 16 vaiheeseen; ei vielä ajettu läpi uudella Cloudflare- ja GitHub-tilillä [mitattu 7.11.2026] |
| Resurssien automaattinen luonti | 🟡 | Julkisessa `wrangler.jsonc`:ssä ei tunnisteita; `wrangler deploy` (≥ 4.45) luo D1:n ja KV:n Cloudflaren ohjeen mukaan [oletus, ei testattu] |
| iPhone-pikakomento iCloud-linkkinä | ❌ | Rakennusohje on (`docs/IPHONE.md`), jaettavaa linkkiä tuontikysymyksillä ei vielä ole |
| Rutiinit | 🟡 | Logiikka repossa (`routines/aamu.md`, `routines/pistokoe.md`), kehotteet ohuita käynnistimiä. Ylläpitäjän rikastus lukee yhä vanhaa skillikopiota, kunnes tämä repo lisätään rutiinin repoihin; kehote vaihtaa itse uuteen, kun repo on istunnossa [mitattu 7.12.2026]. Sama koskee tutkimusskillin uutta vaihetta 3c (ydin ja nostot) ja täydennystä: siihen asti uusi tutkimus syntyy ilman ydintä ja kortti näyttää tekstin ensimmäisen virkkeen [mitattu 11.12.2026] |
| Kuvakaappaukset | ✅ | 18 kuvaa `docs/kuvat/`-kansiossa kuvitteellisella demodatalla, kaikki otettu uudelleen uudella ilmeellä; uutena `kirjasto.png`, ja asennussivun kaksi kuvaa tulevat nyt samasta skriptistä (`scripts/kuvakaappaukset/`). Tutkimuskortin kansi piirretään tunnisteesta, joten kannet vaihtuvat jokaisella kylvöllä. Infograafin (`infograafi.jpg`) kolme puhelinkuvaa ovat omistajan omasta pinosta ja näyttävät vielä vanhan ilmeen [mitattu 11.12.2026] |
| Käyttöliittymän pikkuviat | 🟡 | *Yksi ilme* korjasi kuusi vanhaa: hyllyrivin reunan, pistokoebannerin marginaalin, kirjan nimen tavutuksen selässä, *Kaikki kokeet* -linkin leikkautumisen, "1 poimintaa" sekä 320 px:n otsikkopalkin ylityksen [mitattu 11.12.2026, `savutesti-ilme`]. Jäljellä: `/lue` näyttää lähdetekstin yhtenä kappaleena (`Db.clip()` litistää rivinvaihdot); `/viikko` näyttää osittain vastatun kokeen "ei tehty" [mitattu 11.12.2026, demodata 4/12]. Tutkimuskortista [mitattu 11.12.2026]: aiheen nimen alun siivous pudottaa muut kuin suomen kirjaimet (É, kyrilliset), jolloin lista näkyy väärin tai nimellä *Ei listaa*; pitkä katkeamaton listan nimi voi venyttää korttia sivusuunnassa; etusivu hakee koko tutkimuslistan (enintään 500) kolmea korttia varten. Auditoinnista siirretty vaiheisiin 3–4: välistyksen 4 px:n ruudukko, suodatinnappien ja arviosäätimen yhtenäistys, aihevärit kaikille sivuille. *Yhden ilmeen* katselmoinnista jäljellä [oletus: katselmoijan selainkokeista 11.12.2026, ei toistettu]: selaimen Takaisin ei palaa hausta Tänään-hyllyihin (näkymä vaihdetaan `replaceState`lla); pelkkä välilyönti hakukentässä lataa hyllyt uudelleen; poimintarivin erotinpisteen piilotus (`clip-path`) voi leikata kohdistuskehää ja piste jää ruudunlukijalle; kirjan selän tavutus (`tavuta()`) voi katkaista yhdyssanan väärästä kohdasta. Vanhempaa perua [oletus, katselmoijan havainto]: kirjautumisen jälkeen palataan etusivulle eikä pyydettyyn osoitteeseen |
| CI | 🟡 | GitHub Actions ajaa `tsc`:n ja julkaisun tunnistevartijan jokaisessa PR:ssä; ensimmäistä ajoa ei vielä nähty [oletus] |
| Julkinen repo | ✅ | `5qtb5t9v5k-rgb/lukupino-open`, julkinen, ensimmäinen versio pushattu 7.11.2026 yhtenä committina ilman historiaa [mitattu 7.11.2026] |
| Testit | 🟡 | Kaksi savutestiä paikallista palvelinta ja Chromiumia vasten: `scripts/savutesti-tutkimus.mjs` (22 testiä: REST, `/ui/*`, etusivu, `/tutkimukset`, tutkimussivu) ja `scripts/savutesti-ilme.mjs` (58 testiä: teema, navigaatio, kortti, hionta jokaisella sivulla ja koko haaran katselmoinnin löydökset) [mitattu 11.12.2026]. Ei CI:ssä. Muulla koodilla ei testejä; MCP testataan vain tuotannossa |
| Turvallisuusauditointi | 🟡 | Ajettu 7.11.2026 (`quick`, vain lähdekoodi): 0 vahvistettua, 6 epäilyä, kaikki korjattu tai lievennetty (`SECURITY.md`). Korjaukset tuotannossa 7.12.2026 [mitattu 7.12.2026]. Toinen kierros profiililla `standard` tekemättä |
| Podcast-merkki (`/api/merkki`) | ❌ | Vain suunnitelma (`docs/KAYTTO.md`, *Suunnitteilla*) |

## Seuraavaksi

1. **Yksi ilme iPhonella:** käy sivut läpi puhelimella (alapalkki, kortti- ja arviopaneeli, tumma tila, konseptin kuvagalleria) ja korjaa, mitä löytyy. Safarilla ilmettä ei ole katsottu, vain Chromiumilla.
2. **Rikastusrutiini lukemaan tätä repoa:** lisää repo rutiinin repoihin Routines-näkymässä. Jono G (konseptit), tutkimusten ydin ja nostot sekä tunnuksilla toimivat skriptit tulevat silloin käyttöön (ylläpitäjälle: `docs/OMA-ASENNUS.md`).
3. **Visuaalisen suunnan vaihe 3:** Tänään-sivun sisältö; samalla auditoinnista siirretyt kohdat (rivi *Käyttöliittymän pikkuviat*) ja tutkimuskortin pienet viat.
4. **Kuivaharjoitus:** asenna uudelle Cloudflare- ja GitHub-tilille pelkän `INSTALL.md`:n varassa ja korjaa ohje jumikohdista. Samalla jaettava pikakomento iCloud-linkiksi (`docs/IPHONE.md`).
5. **Toinen auditointi** profiililla `standard` (`SECURITY.md`) ja yksityinen haavoittuvuusilmoitus päälle julkisen repon asetuksista.

## Avoimet päätökset

1. **Deploy to Cloudflare -nappi:** se loisi resurssit ja kysyisi salaisuudet ilman terminaalia, mutta vaatii julkisen repon ja testin. Lisätäänkö?
2. **Testit:** tutkimuksilla ja ilmeellä on savutestit, mutta ne ajetaan käsin. Viedäänkö ne CI:hin (vaatii `wrangler dev`in ja Chromiumin), ja laajennetaanko muihin osiin?
3. **Kieli:** käyttöliittymä on vain suomeksi. Tarvitaanko englanti, jos käyttäjiä tulee muualta?
4. **`migrate-from-karakeep.py`** on juuressa. Siirretäänkö `scripts/`-kansioon?
5. **Tutkimukset varmuuskopioon:** `/api/export` ei sisällä tutkimusten tekstiä, ydintä, nostoja eikä luettu-merkkiä, joten viikoittainen vienti ei palauta niitä, jos kanta katoaa [mitattu 11.12.2026]. Lisätäänkö ne vientiin vai omaan päätteeseensä?
6. **Uusi teksti nollaa luettu-merkin ja päiväyksen:** kun tutkimus kirjoitetaan uudelleen, se näkyy taas uutena ja lukemattomana. Onko tämä oikein myös pienissä korjauksissa?
7. **Sovelluskuvakkeen sininen kirja:** kuvake (`src/icon.ts`, PNG:t) on uuden ilmeen jälkeen ainoa sininen. Vaihdetaanko se havuun vai pidetäänkö tunnuksena? Kotivalikkoon lisätty kuvake vaihtuu vain lisäämällä se uudelleen.
8. **OAuth-hyväksymisikkuna** (`src/workers-oauth-utils.ts`, Cloudflaren malli) on englanniksi ja sininen; se näkyy vain liitintä yhdistettäessä. Suomennetaanko ja teemoitetaanko?
9. **Infograafi:** sen kolme puhelinkuvaa ovat omistajan omasta pinosta vanhalla ilmeellä. Otetaanko uudet, kun *Yksi ilme* on tuotannossa?
10. **Google Fonts ennen kirjautumista:** kirjautumis- ja asennussivu lataavat nyt samat kirjasimet Googlelta kuin muut sivut, joten myös uloskirjautuneen kävijän selain ottaa yhteyden Googleen [mitattu 12.12.2026, tuotannon kirjautumissivu]. Pidetäänkö, vai jätetäänkö näille kahdelle sivulle järjestelmäfontit?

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
| [scripts/savutesti-ilme.mjs](../scripts/savutesti-ilme.mjs) | Ilmeen savutesti: teema, navigaatio, kortti ja hionta jokaisella sivulla |
| `docs/superpowers/` (vain yksityisessä repossa) | Suunnitteludokumentit: vaiheiden *Tutkimukset näkyviin* ja *Yksi ilme* ratkaisut (`specs/`, myös unslop-auditoinnin löydökset) ja toteutussuunnitelmat (`plans/`) |
| [scripts/infograafi/](../scripts/infograafi/) | Infograafin lähde (HTML) ja sen piirto kuvaksi |
