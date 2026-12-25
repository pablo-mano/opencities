# Warszawa w OpenCities: przekazanie pracy

Stan na 25 grudnia 2026. Ta gałąź (`warsaw-handoff`) służy tylko do przeniesienia pracy na inny komputer. Nie ma wspólnej historii z resztą repozytorium i nie jest przeznaczona na pull request.

- Fork: https://github.com/pablo-mano/opencities (publiczny)
- Oryginał: https://github.com/william-wei-zhu/opencities
- Zasady projektu są w `AGENTS.md`, `BUILDING.md` i `STYLE.md` na każdej gałęzi z kodem. Przeczytaj je przed zmianami.

## Co jest zrobione

| Praca | Stan |
| --- | --- |
| Mapa Warszawy | [Pull request 21](https://github.com/william-wei-zhu/opencities/pull/21), włączony do oryginału |
| Dziesięć ulepszeń Warszawy | [Pull request 32](https://github.com/william-wei-zhu/opencities/pull/32), otwarty, czeka na opiekuna projektu |
| Tryb VR (WebXR) | Prototyp na gałęzi `warsaw-vr`, bez pull requestu |

Test „check” na GitHubie przeszedł dla pull requestu 32. Status Vercel jest czerwony tylko dlatego, że podgląd musi zatwierdzić ktoś z zespołu opiekuna.

## Gałęzie na forku

| Gałąź | Commit | Do czego służy |
| --- | --- | --- |
| `warsaw-landmarks-and-heights` | `9e634a9` | **Pull request 32.** Tu rób poprawki po recenzji |
| `warsaw-vr` | `a7c9953` | **Tryb VR.** Pull request 32 plus jeden commit |
| `pictures-warsaw` | `cf5eab1` | Obrazki do opisu pull requestu 32. Nie usuwaj, opis do nich linkuje |
| `warsaw-handoff` | | Ten plik, generatory i podglądy |
| `main` | `60b3c60` | Starsza kopia oryginału. Nowe gałęzie twórz od `upstream/main` |

Dziesięć gałęzi roboczych weszło do pull requestu 32. Zostały jako archiwum:

| Gałąź | Commit | Temat |
| --- | --- | --- |
| `warsaw-laser-heights` | `cda24d6` | Wysokości budynków z danych GUGiK |
| `warsaw-tower-sources` | `4faef22` | Sporne wieżowce: WFC, WTT, Chałubińskiego 8, Central Point |
| `warsaw-palace-of-culture` | `9bd0fe4` | Pałac Kultury i Nauki z zegarami |
| `warsaw-royal-castle` | `1ebe81b` | Zamek Królewski |
| `warsaw-cathedral` | `9ad90bc` | Archikatedra św. Jana |
| `warsaw-palace-on-the-isle` | `43c6921` | Pałac na Wyspie |
| `warsaw-polin` | `9cc1498` | Muzeum POLIN |
| `warsaw-copernicus` | `6b13c77` | Centrum Nauki Kopernik |
| `warsaw-zlota-44` | `c49561e` | Złota 44 |
| `warsaw-national-stadium` | `09a6d46` | Stadion Narodowy |

Pull request 32 różni się od nich w dwóch miejscach. Pominięto w nim prawie wszystkie fakty poza wysokościami, bo projekt pobiera je teraz przez Exa. Zamek i katedra są w nim modelami 3D zrobionymi przez `site/scripts/art/sections.mjs`, bo ich setki drobnych części zlewały się z daleka w blade płyty.

## Otwarte sprawy

**Pytania do opiekuna projektu, zadane w pull requeście 32:**

1. Znaki towarowe Pałacu Kultury. Zarząd [wymaga pisemnej licencji](https://pkin.pl/wp-content/uploads/2026/02/KORZYSTANIE-Z-TM-ZPKIN.pdf) na ich komercyjne użycie. Nie wiadomo, czy dotyczy to modelu na otwartej mapie. Model można pominąć bez ruszania reszty.
2. Piętra Central Point: zmiana z 24 na 25, [według wykonawcy](https://www.strabag.pl/databases/internet/_public/content.nsf/web/AC3BC6AF2DD435E4C12588D7002BA958).

**Do zrobienia w VR:**

- sprawdzić w przeglądarce wygląd uproszczonych drzew i liczbę klatek na sekundę,
- sprawdzić angielską wersję strony,
- sprawdzić wysokość oczu na siedząco,
- wypróbować na prawdziwych goglach. Model gogli nie jest jeszcze ustalony.

Teksty VR są we wszystkich 18 językach, ale nikt ich nie skorygował. Najważniejsze są polski i angielski.

**Co jest w modelach zgadywane:** okna, ozdoby i kolory pochodzą ze zdjęć. Bez zdjęć powstały: północna strona Zamku i zachodnia strona jego dziedzińca, niskie północne kaplice katedry oraz kolejność paneli na Stadionie. Wskazówki zegarów na Pałacu Kultury zawsze pokazują 10:10. Dzwonnica obok katedry (`w404050658`) jest nadal zwykłym blokiem.

## Uruchomienie na nowym Macu

Potrzebne są Git i Node 22 lub nowszy (dotąd używany był Node 22.23.1 z npm 10.9.8). Opcja `--filter=blob:none` pobiera starsze wersje plików dopiero wtedy, gdy są potrzebne. Bez niej klon (około 230 MB) pobierał się na poprzednim komputerze ponad 10 minut.

```sh
git clone --filter=blob:none https://github.com/pablo-mano/opencities.git
cd opencities
git remote add upstream https://github.com/william-wei-zhu/opencities.git
git fetch upstream
git worktree add ../opencities-warszawa warsaw-landmarks-and-heights
git worktree add ../opencities-vr warsaw-vr
git worktree add ../opencities-handoff warsaw-handoff
```

Uruchomienie strony, osobno w każdym katalogu z kodem:

```sh
cd ../opencities-warszawa
npm install
npm run dev
```

Warszawa jest wtedy pod adresem http://localhost:3517/pl/warsaw. Po zmianach w `places/` uruchom `npm run dev` jeszcze raz.

Sprawdzenie zmian: `npm run check -- places/pl/warsaw`, `npm run neighbors` i `npm test`.

Wypychanie wymaga zalogowania do GitHuba na nowym komputerze, na przykład przez `gh auth login`. Ustaw też w Gicie adres `noreply` z GitHuba, żeby prywatny adres nie trafił do publicznych commitów.

### Tryb VR

```sh
cd ../opencities-vr
npm install
npm run prepare-data -w site
cd site
npx next dev -p 3607
```

- **Bez gogli:** otwórz w Chrome http://localhost:3607/pl/pl/warsaw?vr=emulator, zacznij spacer i wybierz „Włącz VR”.
- **Na goglach:** WebXR działa tylko na localhost albo przez HTTPS. Dla Questa podłącz kabel USB i uruchom `adb reverse tcp:3607 tcp:3607` (`adb` trzeba doinstalować).
- Nie wystawiaj strony do internetu bez zgody właściciela.
- Płynność ogranicza liczba trójkątów w klatce, a w centrum najwięcej jest ich w drzewach (9,5 miliona przed ostatnim cięciem). Emulator nie przewidzi szybkości samodzielnych gogli.

### Praca z Claude na nowym Macu

1. Zaloguj się w aplikacji Claude na komputerze na to samo konto co dotąd i zostaw ją otwartą.
2. Zgódź się na dostęp do folderu, w którym ma leżeć projekt, gdy aplikacja o to zapyta.
3. Komputer nie może usypiać podczas pracy.

Notatki Claude z poprzedniego komputera nie przenoszą się same. Ten plik zawiera ich treść potrzebną do dalszej pracy.

## Dane, których nie ma w repozytorium

Katalog `.cache` nie trafia do Gita. Strona działa bez niego. Jest potrzebny dopiero przy ponownym budowaniu mapy z surowych danych, a wtedy polecenia pobierają większość plików same.

| Dane | Skąd | Uwagi |
| --- | --- | --- |
| Wycinek OpenStreetMap, około 125 MB | https://download.bbbike.org/osm/bbbike/Warsaw/Warsaw.osm.pbf | Zapisz w `.cache/` i podaj przez `--extract .cache/Warsaw.osm.pbf`. Serwis go odświeża, więc późniejszy plik może się różnić od użytego. Licencja ODbL |
| Budynki 3D GUGiK (LoD1), około 58 MB | https://opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD1/2024/14/1465.zip | Powiat 1465 to Warszawa. Pobiera go `packages/opencities/src/builder/poland.mjs` |
| Model powierzchni GUGiK (NMPT), siatka 0,5 m | https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMPT/GRID1/WCS/DigitalSurfaceModel | WCS, warstwa `DSM_PL-EVRF2007-NH`. Wycinki dla Zamku są w tej gałęzi |

Dane GUGiK są [bezpłatne do dowolnego użytku](https://www.geoportal.gov.pl/pl/dane/inne-dane/modele-3d-budynkow/), a [regulamin](https://www.geoportal.gov.pl/pl/o-geoportalu/regulamin/) prosi o podanie źródła.

## Co jest w tej gałęzi

- `generators/rebuild-landmarks.mjs` odbudowuje siedem modeli 3D na gałęzi pull requestu 32. Sprawdzone: daje pliki identyczne z tymi w pull requeście.
- `generators/royal-castle/`, `generators/cathedral/` i `generators/palace-on-the-isle/` tworzą części Zamku, katedry i Pałacu na Wyspie. Wcześniej nie były w Gicie. Każdy daje plik identyczny z tym na swojej gałęzi roboczej.
- `previews/` to obrazki przed i po.

Zmiany w kształcie Zamku lub katedry w pull requeście 32 trafiają do `site/scripts/art/royal-castle.json` i `site/scripts/art/st-john-s-archcathedral.json`, a nie do `buildings/`.

```sh
# wszystkie modele, w katalogu opencities-warszawa (około 80 sekund)
node ../opencities-handoff/generators/rebuild-landmarks.mjs

# katedra i Pałac na Wyspie: pierwszy argument to plik wynikowy
cd ../opencities-handoff/generators/cathedral && python3 build.py /tmp/w404052334.json
cd ../palace-on-the-isle && python3 build.py /tmp/w1325609735.json

# Zamek: potrzebuje numpy, pyproj i Pillow oraz klona na gałęzi warsaw-royal-castle po npm install.
# Zapisuje places/pl/warsaw/buildings/r64436.json w tym klonie.
cd ../royal-castle && REPO=/ścieżka/do/klona python3 build.py
```

## Wnioski na przyszłość

Lekcje o samych budynkach są w `BUILDING.md`. Tu są te, których tam nie ma.

**Dane GUGiK**
- Z serwera NMPT bierz `FORMAT=image/x-aaigrid`. TIFF przychodził z wysokościami zaokrąglonymi do pełnych metrów.
- Serwer NMPT jest wolny (około minuty na mały wycinek), więc nadaje się do pojedynczych budynków. Skan obejmuje też drzewa.
- Wysokość w LoD1 to mediana dachu ze skanu z 2023 roku. Wieżowce na szerokiej podstawie wychodzą za niskie.
- Północ siatki EPSG:2180 odchyla się w Warszawie o około 1,6 stopnia od prawdziwej, więc przeliczaj każdy narożnik.

**Mapa i modele**
- OpenCities liczy wysokość do najwyższego punktu, razem z masztem. Z tego wynikały trzy z czterech sporów o wieżowce.
- `scene.json` to jedna linia, którą zmienia każda gałąź z modelem. Nie scalaj jej ręcznie: weź świeżą wersję i uruchom `npm run landmark` jeszcze raz.
- `npm run landmark` gubi „ł” w nazwach plików i dopisuje źródła do `place.json`. Skrypt `rebuild-landmarks.mjs` naprawia jedno i drugie.
- `npm run check` podaje minimum 0,02 m² na część budynku, ale w praktyce odrzuca części mniejsze niż 0,08 m².

**Narzędzia**
- `npm run speed` wymaga `CHANNEL=chrome` i `SITE=` przy innym porcie. Mierz na komputerze, który nic innego nie robi, bo na obciążonym nawet Londyn przekracza limity. Ostatni pomiar Warszawy mieści się w limitach.
- Przeglądarka trzyma pliki miejsca przez godzinę. Gdy widać stary budynek, odśwież stronę z pominięciem pamięci podręcznej.
- `site/scripts/shots.mjs` nie działa dla pojedynczego budynku, bo szuka usuniętego przycisku „Turn”. Zamiast tego ustaw widok przez `setCamera` z `/opencities.js`.

## Zasady ustalone z właścicielem

- Najpierw pokaż wynik, a pull request otwieraj dopiero na prośbę.
- Nie wypychaj niczego do oryginalnego repozytorium.
- Fork jest publiczny, więc nie zapisuj w nim prywatnych danych, ścieżek domowych ani rozmów.
