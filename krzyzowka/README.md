# Krzyżówka panoramiczna na 40. urodziny

Strona na telefon: okładka, a potem krzyżówka. Po poprawnym wypełnieniu pojawia się hasło. Odpowiedzi są w przeglądarce zakodowane, więc ten plik ich nie podaje.

To nie jest strona spacefix.pl. Katalog `krzyzowka/` nie wchodzi w budowę Astro. Nie wdrażać go na produkcję serwisu.

## Lokalnie

Z katalogu `krzyzowka`:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Potem otwórz `http://127.0.0.1:8765/`.

## GitHub Pages

Jeśli ten katalog jest w osobnym repozytorium, w ustawieniach Pages wybierz gałąź z plikiem `index.html` w katalogu głównym.

Jeśli zostaje w tym repozytorium, adresem będzie ścieżka `/krzyzowka/` na stronie projektu. Nadal nie jest to wdrożenie spacefix.pl i nie wymaga gałęzi `prod`.
