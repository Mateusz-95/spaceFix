# Krzyżówka panoramiczna na 40. urodziny

Strona na telefon: gotowa okładka, a potem krzyżówka. Po wypełnieniu kratki trzeba ułożyć hasło ze złotych pól i wpisać je. Dopiero wtedy pojawia się kupon do odebrania u solenizantki. Odpowiedzi są w przeglądarce zakodowane, więc ten plik ich nie podaje.

To nie jest strona spacefix.pl. Katalog `krzyzowka/` nie wchodzi w budowę Astro. Nie wdrażać go na produkcję serwisu.

## Lokalnie

Z katalogu `krzyzowka`:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Potem otwórz `http://127.0.0.1:8765/`.

## Gdzie to opublikować

GitHub Pages spaceFix publikuje wyłącznie wynik `astro build` (katalog `dist/`) po pushu na `main`. Ta krzyżówka do `dist/` nie wchodzi, więc nie pojawia się na stronie projektu.

Wdrożenie spacefix.pl startuje z pusha na gałąź `prod` i też kopiuje tylko `dist/`.

Własny adres z GitHuba: skopiuj pliki z tego katalogu do nowego repozytorium, z `index.html` w katalogu głównym, i włącz Pages dla tego repozytorium.
