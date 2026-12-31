# CappyTerminal – terminal, w którym można wszystko zepsuć

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappyTerminal na CappySoft.pl](https://cappysoft.pl/2026/12/28/cappyterminal/)

Symulator wiersza poleceń w przeglądarce: **Linux (bash)**, **Windows (cmd)** i **retro DOS**. Można skasować cały dysk, przeczytać raport z katastrofy i cofnąć czas. Prawdziwego komputera program nie dotyka: wszystkie pliki, procesy i sieć są udawane.

**Aplikacja:** https://app.cappysoft.pl/CappyTerminal/

Otwórz `index.html` albo jeden plik `dist/CappyTerminal.html`. Nie trzeba niczego instalować ani zakładać konta. Wszystko poza trybem klasowym działa bez internetu, po polsku i po angielsku.

Kurs krok po kroku, 30 lekcji dla obu systemów, jest w osobnym projekcie [CappyPasta – Konsola](https://github.com/thecappiestsoft/CappyPasta-Konsola), który korzysta z tego samego silnika.

## Co jest w środku

| Tryb | Adres | Do czego |
| --- | --- | --- |
| Linux | `#linux` | wolna piaskownica z bashem |
| Windows | `#windows` | wolna piaskownica z cmd |
| Retro DOS | `#dos` | trzy krótkie misje z 1991 roku i piaskownica, ekran 80×25 |
| Zepsuty serwer | `#serwer` | losowe usterki do naprawienia, kod zadania i kod wyniku |
| Tryb klasowy | `#klasa` | cała klasa naprawia serwery, postęp widać na rzutniku |

W każdym trybie działają:

- **Cofnij czas:** do 50 kroków wstecz, także po `rm -rf /` i `format c:`;
- **Drzewo:** katalogi obok terminala, z zaznaczonymi zmianami;
- **Wyjaśnij mi:** opis każdej części wpisywanego polecenia i jego odpowiednik w drugim systemie;
- **Komendy:** spis z przykładami i wyszukiwarką;
- historia (strzałki), uzupełnianie (Tab), Ctrl+C, wklejanie kilku wierszy, na telefonie pasek znaków.

## Na lekcji

**Praca samodzielna lub sprawdzian bez internetu.** W „Zepsuty serwer” wybierz usterki, ich liczbę, limit czasu oraz to, czy wolno korzystać z podpowiedzi i drzewa. Podaj klasie krótki kod. Każda osoba wpisuje go ze swoim numerem z listy i dostaje inny serwer. Po naprawie pojawia się kod wyniku. Kody całej klasy wklej w „Sprawdź wyniki”.

Kod wyniku ma sumę kontrolną, więc wykrywa literówki i zgadywanie. Nie jest zabezpieczeniem kryptograficznym: kto przeczyta kod programu, umie go podrobić.

**Wspólnie na rzutniku.** Tryb klasowy otwiera pokój z kodem QR, do 60 osób. Nazwy są losowane. Do pokoju trafiają tylko liczby: zrobione cele, liczba komend i podpowiedzi. Wpisane polecenia zostają u ucznia. Przycisk „Atak drukarki” dokłada wszystkim nowe zadanie. Ten tryb potrzebuje internetu.

## Komendy

**Linux:** pliki i tekst (`ls`, `cd`, `cp`, `mv`, `rm`, `find`, `grep`, `sort`, `uniq`, `cut`, `wc`, `head`, `tail`, `less`, `nano`, `sed`, `diff`…), archiwa (`tar`, `gzip`), dowiązania i skróty (`ln`, `alias`), prawa i konta (`chmod`, `chown`, `sudo`, `useradd`, `usermod`, `passwd`), zadania o stałej porze (`crontab`), procesy i usługi (`ps`, `top`, `kill`, `systemctl`, `journalctl`), sieć (`ping`, `ip`, `ss`, `curl`…), skrypty: zmienne, `for`, `while`, `if`.

**Windows:** `dir`, `copy`, `xcopy`, `move`, `ren`, `del`, `rmdir`, `type`, `more`, `find`, `findstr`, `sort`, `fc`, `tar`, `robocopy`, `mklink`, `doskey`, `attrib`, `icacls`, `schtasks`, `tasklist`, `taskkill`, `net`, `sc`, `netstat`, `ipconfig`, `ping`, `nslookup`, `tracert`, `curl`, pliki `.bat`: `set`, `for`, `if`, `goto`, `call`.

Obie strony mają potoki, przekierowania i wzorce `*` oraz `?`. Pełny spis jest w zakładce „Komendy”. Flaga, której symulator nie zna, daje błąd jak w systemie, a Kapi dopowiada, że to granica symulatora.

## Zgodność z prawdziwym systemem

`tools/porownaj.sh` uruchamia 855 poleceń w symulatorze oraz w prawdziwym cmd i Git Bash i porównuje wyniki co do znaku. Wszystkie są zgodne. Porównanie działa tylko w nowym folderze tymczasowym i nie zawiera poleceń kasujących cokolwiek poza nim.

Git Bash nie jest pełnym Linuxem, więc **nie porównano z prawdziwym systemem**:

- w Linuxie: `tree`, `man`, `ping`, `ip`, `ifconfig`, `ss`, `du`, `df`, liczby dowiązań i wiersza `total` w `ls -l`, części komunikatów o złych opcjach, `chmod`, `chown`, `sudo`, `ps`, `top`, `systemctl`, `journalctl`, `useradd`, `usermod`, `passwd`, `crontab`;
- w Windows: `format`, `fsutil volume diskfree`, kolejności błędów przy `copy`, angielskich komunikatów `net` i `sc`, a także `icacls` i `schtasks`, bo te zmieniałyby prawdziwy system; teksty pomocy są skrócone, a komunikaty zawsze angielskie;
- całego retro DOS, bo to własne naśladownictwo.

## Testy

```
node tools/test.js            komendy i flagi, cofanie bajt w bajt, kody zadań
node tools/lekcje.js          misje, lekcje wspólnego silnika i generator usterek
sh tools/porownaj.sh          porównanie z cmd i Git Bash (Windows)
node tools/bundle.js          jeden plik w dist/
node tools/przegladarka.js    klawiatura, telefon, katastrofy, pokój, kontrast (Chrome)
```

Pokój testowany jest przez lokalny serwer pośredniczący, a jedno połączenie sprawdzono też przez internet. Nie sprawdzono go z prawdziwą klasą ani na prawdziwych telefonach. Nie sprawdzono też Firefoksa, Safari ani czytnika ekranu.

## Budowa

Zwykłe pliki HTML, CSS i JavaScript, bez zależności. Silnik w `src/js` nie korzysta ze strony, więc działa też w Node.

| Pliki | Zawartość |
| --- | --- |
| `fs.js`, `powloka.js` | niezmienny system plików, wspólna część powłok |
| `bash.js`, `linux.js`, `admin.js`, `uslugi.js` | Linux |
| `cmd.js`, `windows.js`, `winadmin.js`, `dos.js` | Windows i DOS |
| `swiat.js`, `usterki.js`, `lekcje*.js`, `gra.js`, `fabula.js` | świat Kapi, usterki, lekcje, sprawdzanie |
| `terminal.js`, `stanowisko.js`, `narzedzia.js`, `kapi.js` | interfejs i animacja |
| `app.js`, `klasa.js`, `kapi-room.js` | ekrany tego projektu i tryb klasowy |

Wspólny silnik zmieniaj tylko tutaj, a potem uruchom `node tools/synchronizuj.js`, który skopiuje go do sąsiedniego folderu `CappyPasta-Konsola`.

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappyTerminal/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.

## Licencja

MIT, © 2026 [CappySoft.pl](https://cappysoft.pl). Czcionka Roboto ma własną licencję w folderze `fonts`.

Windows jest znakiem towarowym firmy Microsoft, a Linux Linusa Torvaldsa. Projekt nie jest z nimi związany i nie zawiera ich kodu.
