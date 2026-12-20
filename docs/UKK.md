# Usein kysytyt kysymykset

> **Ihmiselle:** voit kysyä mitä tahansa myös agentilta, joka asentaa
> Lukupinon. Se vastaa näiden ja muiden dokumenttien perusteella omalla
> kielelläsi ja keskeyttää asennuksen siksi aikaa.
>
> **Agentille:** kun käyttäjä kysyy jotain, etsi vastaus ensin täältä, sitten
> linkitetystä dokumentista, sitten koodista. Vastaa lyhyesti ja arkikielellä,
> kerro mistä tieto on, ja palaa sitten siihen vaiheeseen, jossa olitte. Jos
> vastausta ei löydy, sano se äläkä arvaa.

## Yleistä

**Mikä Lukupino on?**
Oma lukupino puhelimeen: tallennat jakovalikosta juttuja, videoita, podcasteja,
kuvia ja PDF:iä, ja Claude tekee niistä yöllä tiivistelmät, litteraatit ja
tutkimukset. → [README](../README.md), [ALOITA-TASTA](ALOITA-TASTA.md)

**Tarvitsenko koodaustaitoja?**
Et. Agentti tekee teknisen osuuden. Sinä luot tilit, täytät yhden
GitHub-lomakkeen agentin antamilla arvoilla ja asennat iPhonen pikakomennon.

**Kauanko asennus kestää?**
Noin tunnin [oletus], josta suurin osa on tilien luomista.

**Toimiiko Androidilla?**
Selain-UI toimii kaikilla laitteilla. Jakovalikon pikakomento on iPhonen
Pikakomennot-sovellukselle; Androidilla vastaava tehdään esim. HTTP Shortcuts
-sovelluksella samoilla päätteillä (`/api/add`, `/api/upload`), mutta sitä ei
ole testattu [oletus]. → [IPHONE.md](IPHONE.md)

**Onko englanninkielistä versiota?**
Ei vielä. Käyttöliittymä on suomeksi. → [STATUS](STATUS.md), avoimet päätökset

## Käyttöliittymä

**Mihin etusivun lista meni?**
Välilehdelle *Kirjasto* (`/kirjasto`). Etusivu on nyt *Tänään*: hyllyt ja
viikon pistokoe. Haku ja uuden tallennuksen lisäys vievät Kirjastoon
itsestään (11.12.2026). → [KAYTTO](KAYTTO.md#navigaatio-tänään-kirjasto-opit-kertaus-11122026)

**Miksi puhelimessa ei ole plussaa?**
Koska puhelimessa lisätään jakovalikon pikakomennolla, ja nappi vei alapalkista
tilaa turhaan (12.12.2026). Leveässä ikkunassa **+** on navigaation lopussa.
Jos haluat puhelimessa lisätä esimerkiksi kirjan nimellä, avaa osoite
`/kirjasto#lisaa` tai pyydä Claudelta (`add-book`).
→ [KAYTTO](KAYTTO.md#navigaatio-tänään-kirjasto-opit-kertaus-11122026)

**Mistä Poiminnat, Konseptit, Pistokoe ja Viikko löytyvät?**
*Opit* → Tutkimukset · Konseptit · Poiminnat. *Kertaus* → Pistokoe · Viikko.
Osoitteet ovat ennallaan (`/poiminnat`, `/konseptit`, `/pistokoe`, `/viikko`).
→ [KAYTTO](KAYTTO.md#navigaatio-tänään-kirjasto-opit-kertaus-11122026)

**Miten vaihdan tallennuksen tyypin tai lukutilan?**
Napauta kortissa tyyppiä tai tilaa (esim. *Artikkeli · Kesken*). Paneelista
valitaan arvio, tila ja tyyppi. Kortin pudotusvalikot poistuivat 11.12.2026.
→ [KAYTTO](KAYTTO.md#mediatyyppi-ja-lukutila)

**Miten teen kuuntelulistan?**
Pyydä agenttia: *"Vie kaikki vuoden 2026 Spotify-jaksot listalle
Kuuntelulista."* Se luo oman listan (MCP `add-to-playlist`), joka näkyy
Kirjastossa rivillä *Omat listat* ja omalla sivullaan. Jakso avautuu sivulta
Spotifyssa. Oma lista ei muuta tallennuksen aihetta. Sivulla ei muokata:
järjestys ja poistot tehdään agentilla (20.12.2026).
→ [KAYTTO](KAYTTO.md#omat-listat-20122026)

**Voiko värit tai tumman tilan valita itse?**
Tumma tila seuraa laitteen asetusta; omaa valitsinta ei ole. Litteraatti ja
Viikko ovat aina tummia. Värit ja fontit ovat yhdessä tiedostossa
(`src/teema.ts`), joten agentti voi vaihtaa ne pyynnöstä yhdestä paikasta.

## Tilit ja hinnat

**Mitä tilejä tarvitsen?**
GitHub ja Cloudflare (ilmaisia). Clauden liittimeen Claude-tili (ilmainenkin
käy). Automaatioon Claude Pro ja Gemini-avain. → [ALOITA-TASTA](ALOITA-TASTA.md#tilit)

**Paljonko tämä maksaa?**
Tasot 1–2: 0 €. Taso 3: Clauden tilaus ja Gemini käytön mukaan (tunti ääntä
noin 100 000–200 000 syötetokenia). → [INFRA](INFRA.md#rajat-ja-kustannukset)

**Miksi Cloudflare pyytää luottokorttia?**
Vain R2-tallennustila vaatii maksutavan. Lukupino toimii ilman R2:ta:
tiedostot menevät silloin KV:hen (1 Gt). → [INSTALL S3](../INSTALL.md#s3--configure)

**Tarvitsenko Claude Pron?**
Vain automaatioon (aamurutiini, pistokoe) ja asennukseen Claude Codella.
Liitin, jolla Claude lukee pinoasi, toimii ilmaisellakin tilillä.

**Miksi Gemini eikä Claude litteroi?**
Gemini osaa kuunnella ääntä ja katsoa YouTube-videon suoraan osoitteesta.
Worker ei kutsu kumpaakaan; litterointi tehdään rutiinissa.

**Miksi Gemini-avaimen pitää olla maksullinen EU:ssa?**
Geminin ehdot sallivat EU:ssa, Sveitsissä ja Britanniassa vain maksullisen
tason sovelluksille, joita tarjotaan siellä oleville käyttäjille. Ei ole
selvää, koskeeko se omaa käyttöä, joten turvallinen oletus on laskutettu
projekti. → [INFRA](INFRA.md#gemini-eussa)

## Asennus

**Voinko asentaa pelkällä iPhonella?**
Voit: Claude Code toimii selaimessa (claude.ai/code), ja Cloudflare-tunnistus
tehdään API-tokenilla. Tietokoneella on helpompaa. → [INSTALL S2](../INSTALL.md#s2--cloudflare-authentication)

**Mikä on forkki ja miksi tarvitsen sen?**
Oma kopiosi reposta omalla GitHub-tililläsi. Rutiinit lukevat ohjeensa siitä,
ja päivitykset saat painamalla GitHubissa *Sync fork*.

**Pitääkö forkin olla julkinen?**
Ei. Yksityinen on suositeltava, jos käytät viikoittaista vientiä repoon. Koodissa
ei ole salaisuuksia, joten julkinenkin on turvallinen ilman vientiä.

**Mikä on GitHub OAuth App ja miksi se tarvitaan?**
Se antaa Lukupinolle luvan kysyä GitHubilta "kuka tämä on", jotta voit
kirjautua GitHub-tunnuksellasi ilman omaa salasanaa. Siihen tulee kaksi
osoitetta, jotka sivu `/asennus` näyttää. → [INSTALL S7](../INSTALL.md#s7--github-oauth-app-human)

**Mistä näen, onko asennus kunnossa?**
Sivulta `https://<osoitteesi>/asennus`: vihreä on kunnossa, punainen puuttuu,
ja puuttuvan kohdalla on korjauskomento.

**Mistä löydän tokenit myöhemmin?**
Sivulta `/asennus` kirjautuneena (*Näytä* → *Kopioi*). Ne näkyvät vain 15
minuuttia kirjautumisen jälkeen; muuten paina *Kirjaudu uudelleen nähdäksesi
tokenit*. Cloudflaresta niitä ei voi lukea jälkikäteen.

**Miksi rutiinilla on oma token?**
Rutiini lukee vieraita verkkosivuja, ja sivulle voi piilottaa ohjeita.
`ROUTINE_TOKEN`illa palvelin ei suostu muuttamaan arvioitasi, lukutilaa eikä
omin sanoin -tekstejäsi, vaikka malli tottelisi. → [SECURITY.md](../SECURITY.md#tokenien-oikeudet)

**Voinko käyttää omaa verkkotunnusta?**
Voit lisätä Workerille oman verkkotunnuksen Cloudflaressa. Lisää silloin uudet
callback-osoitteet GitHub OAuth Appiin ja päivitä pikakomennon ja rutiinien
osoite [oletus, ei testattu].

## iPhone

**Pikakomento sanoo `✗ Tunnistautuminen epäonnistui`.**
Token on väärin. Kopioi `CAPTURE_TOKEN` uudelleen sivulta `/asennus`.
→ [IPHONE vianetsintä](IPHONE.md#vianetsintä)

**Ilmoitus sanoo ✓, mutta mitään ei tallentunut.**
Ilmoituksessa on oma teksti eikä palvelimen `message`-kenttä. → [IPHONE](IPHONE.md#miksi-ilmoitus-luetaan-palvelimelta)

**Kotivalikon Lukupino pyytää kirjautumaan joka kerta.**
Kirjaudu kotivalikosta avatussa Lukupinossa, ei Safarissa: niillä on erilliset
evästeet [oletus]. Kirjautuminen kestää 30 päivää.

**Mitä numerot 0–4 tarkoittavat?**
3 helmi, 2 hyvä, 1 kelpaa, 0 *Perehdy* (lukematta, palaat), 4 *Tutki tämä*
(aamulla tulee tutkimus). → [KAYTTO](KAYTTO.md#tallennus-ja-arviot)

## Claude ja MCP

**Miten saan Clauden lukemaan pinoani?**
Lisää claude.ai:ssa mukautettu liitin osoitteella `https://<osoitteesi>/mcp`.
→ [MCP.md](MCP.md)

**Vaatiiko MCP jotain lisää Cloudflareen?**
Ei. Sama Worker ja sama GitHub OAuth App. Tarvitset vain liittimen ja Claude
Codessa tokenin tai OAuth-kirjautumisen. → [MCP.md](MCP.md#mitä-se-vaatii)

**Liitin yhdistyy, mutta työkaluja ei näy.**
Kirjauduit eri GitHub-tunnuksella kuin `ALLOWED_GITHUB_LOGIN`. → [MCP vianetsintä](MCP.md#vianetsintä)

**Toimiiko ChatGPT:llä tai Cursorilla?**
Lukupino on tavallinen etä-MCP-palvelin (OAuth tai bearer), joten
periaatteessa kyllä, mutta vain Claude on testattu. → [MCP.md](MCP.md#muut-mcp-asiakkaat)

## Rutiinit ja automaatio

**Miksi tiivistelmää ei tullut?**
Tiivistelmät tekee aamurutiini (taso 3). Jos rutiini on asennettu, lue sen
viimeisin vastaus claude.ai/code/routines: **HUOMIO OMISTAJALLE** kertoo syyn.
→ [routines/README.md](../routines/README.md)

**Voinko ajaa rutiinin heti?**
Rutiinin sivulta *Run now*, tai Hyllyn *Käynnistä nyt* -napista, kun se on
kytketty. → [routines/README.md](../routines/README.md#käynnistä-nyt--nappi-valinnainen)

**Miksi joistain videoista ei tule litteraattia?**
Geminin tekijänoikeussuodatin (RECITATION) kieltäytyy osasta. Sitä ei
kierretä; tiivistelmä ja aiheet tulevat silti.

**Mitä Konseptit ovat, ja miksi X-tallennuksestani tuli "lyhyt"?**
Aamurutiini avaa jokaisen X- ja some-tallennuksen osioon `/konseptit`:
kehikosta tai ajatusmallista konseptikortin alkuperäisine kuvineen, muusta
(uutinen, video, vitsi) parin lauseen kuvauksen. Väärän tyypin voi pyytää
Claudelta korjaamaan: *"tee tästä konsepti"*.
→ [KAYTTO.md](KAYTTO.md#konseptit--x-ja-some-avattuina-kuvineen-7122026)

**Missä näen kaikki tutkimukset?**
Sivulla `/tutkimukset`: etusivun *Tutkimukset*-hyllyn linkki *kaikki n*.
Sirut rajaavat aiheen (tallennuksen ensimmäinen lista) mukaan.
→ [KAYTTO.md](KAYTTO.md#tutkimus--jaa-numerolla-4-20102026)

**Mistä tutkimuskortin lause tulee, ja miksi osassa se on harmaa?**
Lause on tutkimuksen *ydin*: johtopäätös, jonka tutkimuksen kirjoittanut
rutiini tiivistää yhteen virkkeeseen. Harmaa teksti on tutkimuksen ensimmäinen
virke, ja se näkyy, kun ydintä ei vielä ole (ennen 11.12.2026 tehdyt
tutkimukset). Rutiini täydentää ne viisi kerrallaan, tai pyydä Claudelta:
*"täydennä tutkimusten ytimet"*. → [skills/lukupino-tutki](../skills/lukupino-tutki/SKILL.md)

**Merkitseekö Lukupino tutkimuksen luetuksi itse?**
Ei. *Merkitse luetuksi* on tutkimussivun lopussa, ja vain sinä voit painaa
sitä: rutiinit ja Claude eivät voi kirjoittaa merkkiä.

**Miksi X- ja Reddit-linkeistä tulee vain otsikko?**
Ne vaativat kirjautumisen. Rutiini kokeilee julkisia reittejä. → [LAHTEET.md](../skills/lukupino-rikasta/LAHTEET.md)

## Tietoturva ja yksityisyys

**Kuka näkee tallennukseni?**
Vain sinä. Teknisesti Cloudflare (palvelin), Anthropic (kun Claude käsittelee)
ja Google (litteroitava ääni). → [ALOITA-TASTA](ALOITA-TASTA.md#kuka-näkee-mitä)

**Onko turvallista, että koodi on julkinen?**
On: koodissa ei ole salaisuuksia eikä dataa. Ne ovat Cloudflaressa. Koodi on
tarkastettu Cloudflaren auditointiskillillä, ja löydökset on korjattu.
→ [SECURITY.md](../SECURITY.md#auditointi)

**Mitä teen, jos token on vuotanut?**
Kierrätä se ja päivitä pikakomento ja rutiinit. → [SECURITY.md](../SECURITY.md#tokenien-oikeudet)

**Voinko jakaa pikakomentoni kaverille?**
Et omaa: siinä on tokenisi. Kaveri asentaa oman Lukupinon ja tuo pikakomennon
tyhjänä. → [IPHONE](IPHONE.md#nopein-tapa-tuo-valmis-pikakomento)

## Päivitys, varmuuskopio ja poisto

**Miten päivitän?**
GitHubissa *Sync fork* ja agentille: *"Päivitä Lukupino INSTALL.md:n
mukaan."* → [INSTALL](../INSTALL.md#updating-an-existing-install)

**Miten otan varmuuskopion?**
`GET https://<osoitteesi>/api/export` tokenilla antaa kaiken JSONina.

**Miten poistan kaiken?**
→ [INSTALL, Uninstall](../INSTALL.md#uninstall)

## Lisenssi

**Saanko käyttää Lukupinoa työssäni tai myydä sitä?**
Henkilökohtainen käyttö, opiskelu, harrastus ja voittoa tavoittelemattomat ovat
sallittuja. Kaupallinen käyttö vaatii erillisen luvan. → [LICENSE](../LICENSE)
