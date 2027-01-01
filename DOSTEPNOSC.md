# Dostępność – CappyTerminal

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2027-01-01 (axe-core w Chrome, klawiatura sprawdzona skryptem, szerokość 320 px czyli powiększenie 400%, zwiększone odstępy tekstu, ograniczony ruch, czytanie kodu).
Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 7 → 0. Liczone łącznie na wszystkich sprawdzonych ekranach, po polsku i angielsku, przy 1280 i 320 px, po polsku także przy zgaszonym świetle. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Język strony zmienia się razem z przełącznikiem PL/EN (3.1.1)
- [x] Link „Przejdź do treści”, `<main>`, jeden nagłówek główny i tytuł karty z nazwą ekranu (1.3.1, 2.4.1, 2.4.2)
- [x] Terminal, edytory, panel i okna działają z klawiatury; z terminala wychodzi się Esc, potem Tab (2.1.1, 2.1.2)
- [x] Klawisze q, b, g, j, k działają tylko wtedy, gdy fokus jest w otwartym podglądzie (2.1.4)
- [x] Po zmianie ekranu i zamknięciu okna fokus nie ginie; na telefonie nie wchodzi pod otwarty panel (2.4.3, 2.4.11)
- [x] Obwódka fokusu ma kontrast co najmniej 3 : 1 na jasnych i ciemnych tłach (2.4.7, 1.4.11)
- [x] Kontrast tekstu co najmniej 4,5 : 1 na sprawdzonych ekranach (1.4.3)
- [x] Wynik polecenia, pytania komend, zrobione cele, podpowiedzi i słowa Kapi, odznaki, historia i uzupełnianie Tabem są ogłaszane (4.1.3)
- [x] Nowe i zmienione pliki w drzewie mają słowo, nie tylko kolor (1.4.1)
- [x] Szerokość 320 px i zwiększone odstępy tekstu: bez przewijania w bok i uciętych napisów (1.4.10, 1.4.12)
- [x] Animacje można wyłączyć w Ustawieniach; działa też ustawienie systemu (2.2.2)
- [x] Zły kod zadania albo numer: pole jest oznaczone i połączone z opisem błędu (3.3.1, 3.3.3)
- [x] Tryb klasowy: po zmianie etapu fokus nie ginie, a postęp klasy, atak drukarki i koniec zadania są ogłaszane (2.4.3, 4.1.3)
- [x] Diody na rzutniku mają ptaszek, nie tylko kolor (1.4.1)
- [x] Limit czasu jest domyślnie wyłączony; przy włączonym ogłaszane jest 5 minut, minuta i koniec (2.2.1)

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.
- [ ] Tryb wysokiego kontrastu Windows: style są dodane, ale nie sprawdzono ich na żywo.
- [ ] Uczeń nie może sam wydłużyć limitu czasu, ustawia go osoba prowadząca (2.2.1). Do decyzji, czy dodać taki przycisk.

## Znane ograniczenia

- Z długiego wyniku polecenia ogłaszany jest koniec (600 znaków). Całość można przeczytać w oknie terminala.
- Terminal miesza polski i angielski, tak jak prawdziwy system. Fragmenty nie mają oznaczonego języka (3.1.2).
- „Wyjaśnij mi” zmienia się przy każdym znaku, więc nie jest ogłaszane. Można je przeczytać pod terminalem.
- Ekrany pokoju (kod, kod QR, dołączanie) pochodzą ze wspólnej biblioteki CappyRoom. Sprawdzono je w axe, ale nie zmieniano.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
