/* Krzyżówka na 40. urodziny. Odpowiedzi są lekko zakodowane, żeby nie psuć zabawy. */
(function (factory) {
  const api = factory();
  const host = typeof globalThis !== "undefined" ? globalThis : {};
  host.Krzyzowka = api;
})(function () {
  const dec = (codes) => String.fromCharCode.apply(null, codes.map((n) => n - 7));

  const ENTRIES = [
    {n:1, d:"A", r:0, c:3, a:[74, 80, 72, 90, 91, 86], clue:"Iwona uwielbia je piec w wolnych chwilach. Na te urodziny upiekła ich aż pięć"},
    {n:1, d:"D", r:0, c:3, a:[74, 79, 76, 83, 90, 76, 72], clue:"Pies Iwony, który wita gości już w progu"},
    {n:2, d:"D", r:2, c:6, a:[87, 86, 74, 97, 91, 72], clue:"Iwona wnosi do szkoły kreatywność. Żeby pokazać dzieciom, jak list idzie pod adres, poprosiła, by wysłały go do niej"},
    {n:3, d:"D", r:3, c:1, a:[90, 86, 83, 86], clue:"Rockowe określenie jej partii, kiedy śpiewa sama na tle zespołu"},
    {n:4, d:"D", r:2, c:9, a:[82, 72, 85, 72, 87, 72], clue:"Mebel, na którym odpoczywa się u Iwony, kiedy szafki są już ułożone"},
    {n:5, d:"A", r:4, c:3, a:[90, 76, 89, 74, 76], clue:"Iwona jest pomocna i kochana. Ma je na dłoni"},
    {n:6, d:"A", r:4, c:9, a:[85, 86, 90], clue:"Złamała go, zjeżdżając z górki po kocich łbach"},
    {n:7, d:"A", r:6, c:0, a:[84, 86, 94, 72], clue:"Tym przemawia do klasy tak, że dzieci naprawdę słuchają"},
    {n:7, d:"D", r:6, c:0, a:[84, 86, 79, 80, 91, 86], clue:"Mięta, limonka i jej popis w jednej szklance"},
    {n:8, d:"A", r:7, c:4, a:[80, 97, 72, 92, 89, 72], clue:"Najbardziej legendarny wypiek Iwony"},
    {n:9, d:"D", r:7, c:8, a:[89, 86, 94, 76, 89], clue:"Jeden na dwie siostry. Zjechały na nim z górki"},
    {n:10, d:"D", r:8, c:2, a:[78, 80, 85], clue:"Lubi go z tonikiem, w dobrym towarzystwie"},
    {n:11, d:"D", r:8, c:10, a:[89, 86, 74, 82], clue:"Grała go w zespole, który założyła jako nastolatka"},
    {n:12, d:"A", r:10, c:0, a:[91, 86, 85, 80, 82], clue:"Bez niego gin zostałby w szklance sam"},
    {n:13, d:"A", r:11, c:7, a:[72, 89, 76, 82], clue:"Ukochany Iwony, wybranek jej serca"},
  ];

  const GOLD = [[0, 6], [0, 7], [0, 8], [3, 3], [3, 9], [6, 6], [7, 4], [9, 8], [9, 10], [10, 2], [11, 0]];
  const HASLO = [90, 91, 86, 39, 83, 72, 91, 51, 39, 80, 94, 86, 85, 86];
  const LOVE = [82, 118, 106, 111, 104, 116, 128, 39, 74, 112, 288, 53];
  const WISH = [94, 122, 129, 128, 122, 123, 114, 112, 108, 110, 118, 39, 117, 104, 113, 115, 108, 119, 122, 129, 108, 110, 118, 39, 117, 104, 39, 106, 129, 123, 108, 121, 107, 129, 112, 108, 122, 123, 108, 39, 124, 121, 118, 107, 129, 112, 117, 128, 40];

  const rows = 12;
  const cols = 12;
  const HINTS = 5;

  function model() {
    const cells = new Map();
    ENTRIES.forEach((entry) => {
      const word = dec(entry.a);
      for (let i = 0; i < word.length; i += 1) {
        const r = entry.r + (entry.d === "D" ? i : 0);
        const c = entry.c + (entry.d === "A" ? i : 0);
        const key = r + "," + c;
        let cell = cells.get(key);
        if (!cell) {
          cell = { r, c, key, ch: word[i], gold: false, across: null, down: null, n: null };
          cells.set(key, cell);
        } else if (cell.ch !== word[i]) {
          throw new Error("Niespójna kratka: " + key);
        }
        if (entry.d === "A") cell.across = entry;
        else cell.down = entry;
        if (i === 0) cell.n = entry.n;
      }
    });
    GOLD.forEach(([r, c], index) => {
      const cell = cells.get(r + "," + c);
      if (!cell) throw new Error("Złote pole poza kratką");
      cell.gold = index + 1;
    });
    const list = Array.from(cells.values()).sort((a, b) => a.r - b.r || a.c - b.c);
    return { cells, list };
  }

  function grade(user) {
    const { cells, list } = model();
    const wrong = [];
    let empty = 0;
    list.forEach((cell) => {
      const got = String(user[cell.key] || "").toLocaleUpperCase("pl");
      if (!got) empty += 1;
      else if (got !== cell.ch) wrong.push(cell.key);
    });
    return {
      wrong,
      empty,
      total: list.length,
      filled: list.length - empty,
      solved: empty === 0 && wrong.length === 0,
    };
  }

  function lettersOnly(text) {
    return String(text || "")
      .toLocaleUpperCase("pl")
      .replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g, "");
  }

  function phraseMatches(text) {
    return lettersOnly(text) === lettersOnly(dec(HASLO));
  }

  function solutionMap() {
    const { list } = model();
    const user = {};
    list.forEach((cell) => {
      user[cell.key] = cell.ch;
    });
    return user;
  }

  return {
    rows,
    cols,
    entries: ENTRIES,
    gold: GOLD,
    hintsMax: HINTS,
    dec,
    model,
    grade,
    solutionMap,
    haslo: () => dec(HASLO),
    phraseMatches,
    love: () => dec(LOVE),
    wish: () => dec(WISH),
  };
});
