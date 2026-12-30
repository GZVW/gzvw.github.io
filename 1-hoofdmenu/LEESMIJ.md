# Hoofdmenu GZVW: online zetten op gzvwportaal.nl

Houd deze volgorde aan. Namen van knoppen kunnen iets afwijken.

## 1. Database (Supabase)
Open het project van de clubrecords, ga naar **SQL Editor**, plak de hele inhoud van `database.sql` en klik op **Run**.

## 2. Hoofdmenu (GitHub)
1. Maak onder `gzvw` een nieuwe openbare repository met precies de naam `gzvw.github.io`.
2. Upload alle losse bestanden uit de map `1-hoofdmenu`.
3. Ga naar **Settings > Pages**, kies branch `main` en klik op **Save**.

## 3. Bestaande apps bijwerken (GitHub)
1. Upload de bestanden uit `2-clubrecords` in de repository `clubrecords`. Ze vervangen de oude versies.
2. Doe hetzelfde met `3-wedstrijdkosten` in de repository `wedstrijdkosten`.

## 4. Domein koppelen
1. GitHub, repository `gzvw.github.io`, **Settings > Pages > Custom domain**: vul `gzvwportaal.nl` in en klik op **Save**. Vul het domein alleen hier in, niet bij `clubrecords` of `wedstrijdkosten`.
2. Log in waar je het domein hebt gekocht en open de **DNS-instellingen**. Verwijder bestaande A- en AAAA-regels voor `@` en een bestaande regel voor `www`. Laat MX- en TXT-regels staan. Voeg toe:

   | Type  | Naam | Waarde          |
   |-------|------|-----------------|
   | A     | @    | 185.199.108.153 |
   | A     | @    | 185.199.109.153 |
   | A     | @    | 185.199.110.153 |
   | A     | @    | 185.199.111.153 |
   | CNAME | www  | gzvw.github.io  |

3. Wacht tot GitHub bij Pages meldt dat de DNS-controle is gelukt. Vink dan **Enforce HTTPS** aan. Dit kan tot 24 uur duren. Laat leden pas daarna inloggen.

De adressen worden:
- https://gzvwportaal.nl/
- https://gzvwportaal.nl/clubrecords/
- https://gzvwportaal.nl/wedstrijdkosten/

Oude links naar gzvw.github.io worden automatisch doorgestuurd.

## 5. Adressen toestaan (Supabase)
Ga naar **Authentication > URL Configuration**:
- **Site URL**: `https://gzvwportaal.nl/`
- **Redirect URLs**, voeg toe: `https://gzvwportaal.nl/` en `https://gzvwportaal.nl/wedstrijdkosten/`

Zonder deze stap komen links uit bevestigings- en herstelmails niet goed uit.

## 6. Op de telefoon
Open https://gzvwportaal.nl/ en kies **Zet op beginscherm**. Verwijder de losse iconen van clubrecords en wedstrijdkosten. Iedereen logt op het nieuwe adres één keer opnieuw in.

## Later een app toevoegen
Voeg in `app.js` bij `APPS` een regel toe. Het nieuwe blok neemt de plek van een leeg blok in.
Zet in de nieuwe app vlak voor `</body>`: `<script src="/menu.js"></script>`
