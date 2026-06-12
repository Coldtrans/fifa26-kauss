# FIFA 2026 prognožu turnīra mājaslapa

Šī ir statiska, interaktīva mājaslapa. Tā strādā bez servera un izmanto pārlūka `localStorage`, lai saglabātu ievadītos rezultātus.

## Kā palaist

1. Atzipo mapi.
2. Atver `index.html` pārlūkā.
3. Vai publicē visu mapi Netlify / Vercel / GitHub Pages.

## Ko var ievadīt

- Apakšgrupu spēļu īstos rezultātus.
- Pareizās vietas grupās.
- Pareizās play-off stadijas.
- Manuālos punktus par sākotnējām prognozēm.

## Punktu loģika

- Apakšgrupu spēles: 1 punkts par katras komandas precīzi uzminētiem vārtiem + koeficienta punkti par pareizu iznākumu.
- Grupu vietas: 1,5 punkti par katru pareizi prognozētu vietu grupā.
- Play-off: punkti pēc prognožu tabulā norādītās vērtības.
- Sākotnējās prognozes: punkti ievadāmi manuāli.

## Progress pa dienām

Pēc rezultātu ievades nospied “Saglabāt šodienas progresu”. Lapa saglabā dienas punktus un zīmē grafiku.

## Datu pārnešana

Izmanto pogu “Eksportēt datus”, lai saglabātu ievadītos rezultātus JSON failā. Citā datorā izmanto “Importēt datus”.
