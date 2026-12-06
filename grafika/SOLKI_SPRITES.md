# Solki – arkusz sprite'ów

Plik: `solki-sprites.png` (1920×1280 px, przezroczyste tło, bez podpisów).

## Jak znaleźć Solka

- Siatka: 15 kolumn × 10 wierszy, każde pole 128×128 px (pixel art 64×64 powiększony 2×).
- Kolejność = numer Solka z Albumu (1–150), wierszami od lewej do prawej.
- Dla Solka nr `n` (liczonego od 1):
  - `kolumna = (n - 1) % 15`, `wiersz = (n - 1) // 15`
  - `x = kolumna * 128`, `y = wiersz * 128`, wycinek `128×128`.
- W silniku z siatką (Phaser, Godot, Unity itp.): `frameWidth = frameHeight = 128`, indeks klatki = `n - 1`.
- Postać stoi na dole pola (ok. 8 px od dolnej krawędzi); latające/pływające Solki unoszą się wyżej.
- Ponowne wygenerowanie (wymaga Pillow i NumPy), z folderu `grafika/`:
  `python3 generuj_solki.py ../opisy/solki-opisy-wygladu.md solki-sprites.png podglad-z-podpisami.png`

## Lista

| Nr | Solek | Kolumna | Wiersz | x | y |
|---|---|---|---|---|---|
| 1 | Oliwek | 0 | 0 | 0 | 0 |
| 2 | Gajokot | 1 | 0 | 128 | 0 |
| 3 | Wielki Kot Lasu | 2 | 0 | 256 | 0 |
| 4 | Toruś | 3 | 0 | 384 | 0 |
| 5 | Torito | 4 | 0 | 512 | 0 |
| 6 | Płomienny Byk | 5 | 0 | 640 | 0 |
| 7 | Pulpi | 6 | 0 | 768 | 0 |
| 8 | Falanka | 7 | 0 | 896 | 0 |
| 9 | Królowa Przypływu | 8 | 0 | 1024 | 0 |
| 10 | Kamyczak | 9 | 0 | 1152 | 0 |
| 11 | Murozaur | 10 | 0 | 1280 | 0 |
| 12 | Twierdzozaur | 11 | 0 | 1408 | 0 |
| 13 | Bzyczek | 12 | 0 | 1536 | 0 |
| 14 | Bzykacz | 13 | 0 | 1664 | 0 |
| 15 | Królowa Roju | 14 | 0 | 1792 | 0 |
| 16 | Ćwirek | 0 | 1 | 0 | 128 |
| 17 | Ćwirlot | 1 | 1 | 128 | 128 |
| 18 | Wichrolot | 2 | 1 | 256 | 128 |
| 19 | Iskrólik | 3 | 1 | 384 | 128 |
| 20 | Piorunak | 4 | 1 | 512 | 128 |
| 21 | Burzokról | 5 | 1 | 640 | 128 |
| 22 | Kropelka | 6 | 1 | 768 | 128 |
| 23 | Kałużak | 7 | 1 | 896 | 128 |
| 24 | Fontannis | 8 | 1 | 1024 | 128 |
| 25 | Lampionek | 9 | 1 | 1152 | 128 |
| 26 | Latarnik | 10 | 1 | 1280 | 128 |
| 27 | Fajerwerk | 11 | 1 | 1408 | 128 |
| 28 | Kastanietka | 12 | 1 | 1536 | 128 |
| 29 | Kastaniet | 13 | 1 | 1664 | 128 |
| 30 | Flamencoperz | 14 | 1 | 1792 | 128 |
| 31 | Muszelek | 0 | 2 | 0 | 256 |
| 32 | Szczypek | 1 | 2 | 128 | 256 |
| 33 | Krabotwierdza | 2 | 2 | 256 | 256 |
| 34 | Grzybuś | 3 | 2 | 384 | 256 |
| 35 | Kapelusznik | 4 | 2 | 512 | 256 |
| 36 | Borowik Wielki | 5 | 2 | 640 | 256 |
| 37 | Kundelek | 6 | 2 | 768 | 256 |
| 38 | Psotnik | 7 | 2 | 896 | 256 |
| 39 | Wierny Ogar | 8 | 2 | 1024 | 256 |
| 40 | Śnieżynek | 9 | 2 | 1152 | 256 |
| 41 | Zamieciak | 10 | 2 | 1280 | 256 |
| 42 | Lodowy Smok | 11 | 2 | 1408 | 256 |
| 43 | Cieniuś | 12 | 2 | 1536 | 256 |
| 44 | Mroczek | 13 | 2 | 1664 | 256 |
| 45 | Cień Nocy | 14 | 2 | 1792 | 256 |
| 46 | Gwiazdusia | 0 | 3 | 0 | 384 |
| 47 | Kometka | 1 | 3 | 128 | 384 |
| 48 | Konstelacja | 2 | 3 | 256 | 384 |
| 49 | Pędzik | 3 | 3 | 384 | 384 |
| 50 | Pnączwąż | 4 | 3 | 512 | 384 |
| 51 | Liananda | 5 | 3 | 640 | 384 |
| 52 | Żółwik | 6 | 3 | 768 | 384 |
| 53 | Skorupiak | 7 | 3 | 896 | 384 |
| 54 | Rafowy Mędrzec | 8 | 3 | 1024 | 384 |
| 55 | Śnieżek | 9 | 3 | 1152 | 384 |
| 56 | Mroziś | 10 | 3 | 1280 | 384 |
| 57 | Polarny Gigant | 11 | 3 | 1408 | 384 |
| 58 | Żarek | 12 | 3 | 1536 | 384 |
| 59 | Ognik | 13 | 3 | 1664 | 384 |
| 60 | Płomieniogar | 14 | 3 | 1792 | 384 |
| 61 | Świetlik | 0 | 4 | 0 | 512 |
| 62 | Iskrowik | 1 | 4 | 128 | 512 |
| 63 | Błyskorój | 2 | 4 | 256 | 512 |
| 64 | Kryształek | 3 | 4 | 384 | 512 |
| 65 | Geodka | 4 | 4 | 512 | 512 |
| 66 | Ametystor | 5 | 4 | 640 | 512 |
| 67 | Mrokoperz | 6 | 4 | 768 | 512 |
| 68 | Zmierzchun | 7 | 4 | 896 | 512 |
| 69 | Nocny Łowca | 8 | 4 | 1024 | 512 |
| 70 | Księżyk | 9 | 4 | 1152 | 512 |
| 71 | Lunarek | 10 | 4 | 1280 | 512 |
| 72 | Selenis | 11 | 4 | 1408 | 512 |
| 73 | Głazik | 12 | 4 | 1536 | 512 |
| 74 | Skalnik | 13 | 4 | 1664 | 512 |
| 75 | Góra Żółw | 14 | 4 | 1792 | 512 |
| 76 | Pluskacz | 0 | 5 | 0 | 640 |
| 77 | Bystrzyk | 1 | 5 | 128 | 640 |
| 78 | Morski Grot | 2 | 5 | 256 | 640 |
| 79 | Żarptaszek | 3 | 5 | 384 | 640 |
| 80 | Płomyk | 4 | 5 | 512 | 640 |
| 81 | Słoneczny Ptak | 5 | 5 | 640 | 640 |
| 82 | Lodorybka | 6 | 5 | 768 | 640 |
| 83 | Mroźnik | 7 | 5 | 896 | 640 |
| 84 | Góra Lodowa | 8 | 5 | 1024 | 640 |
| 85 | Pomarańczka | 9 | 5 | 1152 | 640 |
| 86 | Cytrusowiec | 10 | 5 | 1280 | 640 |
| 87 | Sjestuś | 11 | 5 | 1408 | 640 |
| 88 | Drzemkojeż | 12 | 5 | 1536 | 640 |
| 89 | Wiatrakon | 13 | 5 | 1664 | 640 |
| 90 | Młynarz | 14 | 5 | 1792 | 640 |
| 91 | Bzzulka | 0 | 6 | 0 | 768 |
| 92 | Prądulka | 1 | 6 | 128 | 768 |
| 93 | Mruczek | 2 | 6 | 256 | 768 |
| 94 | Czarny Mruk | 3 | 6 | 384 | 768 |
| 95 | Kamykrab | 4 | 6 | 512 | 768 |
| 96 | Głazokrab | 5 | 6 | 640 | 768 |
| 97 | Kicek | 6 | 6 | 768 | 768 |
| 98 | Skoczek | 7 | 6 | 896 | 768 |
| 99 | Kabelek | 8 | 6 | 1024 | 768 |
| 100 | Wysokie Napięcie | 9 | 6 | 1152 | 768 |
| 101 | Wydrzyk | 10 | 6 | 1280 | 768 |
| 102 | Wydrzak | 11 | 6 | 1408 | 768 |
| 103 | Pingwinek | 12 | 6 | 1536 | 768 |
| 104 | Cesarz Lodu | 13 | 6 | 1664 | 768 |
| 105 | Szkliwka | 14 | 6 | 1792 | 768 |
| 106 | Pryzmatka | 0 | 7 | 0 | 896 |
| 107 | Pleśniak | 1 | 7 | 128 | 896 |
| 108 | Grzybołaz | 2 | 7 | 256 | 896 |
| 109 | Blasik | 3 | 7 | 384 | 896 |
| 110 | Gwiazdogrzyb | 4 | 7 | 512 | 896 |
| 111 | Wulkanik | 5 | 7 | 640 | 896 |
| 112 | Wulkanżółw | 6 | 7 | 768 | 896 |
| 113 | Smużek | 7 | 7 | 896 | 896 |
| 114 | Cieniowąż | 8 | 7 | 1024 | 896 |
| 115 | Gackiś | 9 | 7 | 1152 | 896 |
| 116 | Wielki Gacek | 10 | 7 | 1280 | 896 |
| 117 | Skalniś | 11 | 7 | 1408 | 896 |
| 118 | Górski Miś | 12 | 7 | 1536 | 896 |
| 119 | Iskropies | 13 | 7 | 1664 | 896 |
| 120 | Gromopies | 14 | 7 | 1792 | 896 |
| 121 | Chrząszczyk | 0 | 8 | 0 | 1024 |
| 122 | Pancernik | 1 | 8 | 128 | 1024 |
| 123 | Gwiazdokotek | 2 | 8 | 256 | 1024 |
| 124 | Kosmokot | 3 | 8 | 384 | 1024 |
| 125 | Mchowik | 4 | 8 | 512 | 1024 |
| 126 | Omszak | 5 | 8 | 640 | 1024 |
| 127 | Szronek | 6 | 8 | 768 | 1024 |
| 128 | Szroniak | 7 | 8 | 896 | 1024 |
| 129 | Żarzyk | 8 | 8 | 1024 | 1024 |
| 130 | Wulkanoperz | 9 | 8 | 1152 | 1024 |
| 131 | Mewka | 10 | 8 | 1280 | 1024 |
| 132 | Morski Wędrowiec | 11 | 8 | 1408 | 1024 |
| 133 | Pluszak | 12 | 8 | 1536 | 1024 |
| 134 | Wielki Pluszak | 13 | 8 | 1664 | 1024 |
| 135 | Kwarcyk | 14 | 8 | 1792 | 1024 |
| 136 | Kwarcolot | 0 | 9 | 0 | 1152 |
| 137 | Skrytek | 1 | 9 | 128 | 1152 |
| 138 | Skrytokrab | 2 | 9 | 256 | 1152 |
| 139 | Ćmisia | 3 | 9 | 384 | 1152 |
| 140 | Wielka Ćma | 4 | 9 | 512 | 1152 |
| 141 | Kaktusik | 5 | 9 | 640 | 1152 |
| 142 | Dzwoneczek | 6 | 9 | 768 | 1152 |
| 143 | Kamienny Strażnik | 7 | 9 | 896 | 1152 |
| 144 | Lodowa Wróżka | 8 | 9 | 1024 | 1152 |
| 145 | Mozaiczka | 9 | 9 | 1152 | 1152 |
| 146 | Echo | 10 | 9 | 1280 | 1152 |
| 147 | Złoty Byk | 11 | 9 | 1408 | 1152 |
| 148 | Mistral | 12 | 9 | 1536 | 1152 |
| 149 | Lunaria | 13 | 9 | 1664 | 1152 |
| 150 | Solarion | 14 | 9 | 1792 | 1152 |

## W grze

- Arkusz jest wbudowany w grę w pliku `zrodla-gry/src/15-sheet.js` (zmniejszony do pól 64×64, zapisany jako dane w kodzie, bo gra to jeden plik `index.html`).
- Po wczytaniu arkusza gra podmienia obrazek (`img`) i cień (`shadow`) każdego Solka na pole z arkusza, w kolejności Albumu (`DEX`). Stare rysunki 16×16 z `11-art.js` zostają jako zapas.
- Po zmianie arkusza: z folderu `grafika/` uruchom `python3 osadz_w_grze.py`, a potem `sh ../zrodla-gry/build.sh`.
