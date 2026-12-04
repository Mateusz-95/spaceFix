/* Krzyżówka na 40. urodziny. Odpowiedzi są lekko zakodowane, żeby nie psuć zabawy. */
(function (factory) {
  const api = factory();
  const host = typeof globalThis !== "undefined" ? globalThis : {};
  host.Krzyzowka = api;
})(function () {
  const dec = (codes) => String.fromCharCode.apply(null, codes.map((n) => n - 7));

  const ENTRIES = [
    {n:1, d:"A", r:0, c:0, a:[91, 86, 85], clue:"Jednostka masy: tysiąc kilogramów"},
    {n:1, d:"D", r:0, c:0, a:[91, 86, 85], clue:"To samo słowo w dół: ciężki tysiąc kilo"},
    {n:2, d:"D", r:0, c:1, a:[86, 82, 86], clue:"Wpadło jej w nie na widok tortu"},
    {n:3, d:"D", r:0, c:2, a:[85, 86, 90], clue:"Złamała go na kocich łbach, zjeżdżając z górki"},
    {n:4, d:"A", r:0, c:4, a:[84, 86, 79, 80, 91, 86], clue:"Jej popisowy drink z miętą i limonką"},
    {n:5, d:"D", r:0, c:5, a:[86, 82, 86], clue:"Mruga nim, kiedy dzieci mówią „dzień dobry”"},
    {n:6, d:"D", r:0, c:8, a:[91, 72, 82], clue:"Krótka odpowiedź na pytanie: kochamy?"},
    {n:7, d:"A", r:1, c:0, a:[86, 82, 86], clue:"Patrzy nim na swoją klasę"},
    {n:8, d:"A", r:2, c:0, a:[85, 86, 90], clue:"Czuć nim ciasto prosto z pieca"},
    {n:9, d:"A", r:2, c:4, a:[91, 86, 85, 80, 82], clue:"Do ginu dodaje właśnie jego"},
    {n:10, d:"A", r:4, c:1, a:[74, 80, 72, 90, 91, 86], clue:"Pachnie w całym domu, kiedy piecze"},
    {n:11, d:"D", r:4, c:2, a:[80, 83, 76], clue:"Słowo, którym pyta się o liczbę świeczek"},
    {n:12, d:"D", r:4, c:4, a:[90, 86, 90], clue:"Trzy litery, które znaczą: na pomoc"},
    {n:13, d:"D", r:4, c:6, a:[86, 85, 72], clue:"O solenizantce powiedzą właśnie tak"},
    {n:14, d:"A", r:6, c:0, a:[74, 79, 76, 83, 90, 76, 72], clue:"Pies, który liże wszystkich po kolei"},
    {n:15, d:"A", r:7, c:8, a:[84, 72, 84, 72], clue:"Dla Kai jest nią codziennie"},
    {n:16, d:"A", r:8, c:1, a:[90, 76, 89, 74, 76], clue:"Ma je szeroko otwarte dla rodziny"},
    {n:16, d:"D", r:8, c:1, a:[90, 91, 86], clue:"Liczba jej lat, zapisana słowami"},
    {n:17, d:"D", r:8, c:3, a:[89, 72, 97], clue:"Jeden jedyny, jak tamten zjazd z górki"},
    {n:18, d:"D", r:8, c:5, a:[76, 94, 72], clue:"Imię żeńskie, zaczyna się tak jak echo"},
    {n:19, d:"A", r:10, c:0, a:[87, 86, 74, 97, 91, 72], clue:"Urząd, z którego przyszły listy od dzieci"},
    {n:19, d:"D", r:10, c:0, a:[87, 72, 89], clue:"Iwona i Arek tworzą właśnie taki"},
    {n:20, d:"A", r:12, c:0, a:[89, 86, 74, 82], clue:"Muzyka zespołu, który założyła jako nastolatka"},
    {n:21, d:"D", r:12, c:1, a:[86, 85, 80], clue:"Iwona, Arek i Kaja, o nich powiemy…"},
    {n:22, d:"D", r:12, c:3, a:[82, 86, 91], clue:"Mruczy na kanapie, inaczej niż Chelsea"},
    {n:23, d:"A", r:12, c:5, a:[89, 86, 94, 76, 89], clue:"Pojazd dwóch sióstr na kocich łbach"},
    {n:24, d:"D", r:12, c:7, a:[94, 80, 76], clue:"Wie, w której szafce co leży"},
    {n:25, d:"D", r:12, c:11, a:[72, 89, 76, 82], clue:"Mąż solenizantki"},
    {n:26, d:"A", r:14, c:0, a:[83, 80, 90, 91], clue:"Dzieci nadawały jej takie na poczcie"},
    {n:27, d:"A", r:14, c:5, a:[72, 85, 76, 91, 72], clue:"Siostra od kocich łbów i jednego roweru"},
    {n:28, d:"A", r:15, c:11, a:[82, 72, 81, 72], clue:"Córka Iwony i Arka"},
    {n:29, d:"D", r:16, c:0, a:[78, 80, 85], clue:"Trunek, który lubi zmieszać z tonikiem"},
    {n:30, d:"A", r:16, c:7, a:[75, 86, 84], clue:"Każda szafka ma tu swój plan"},
    {n:31, d:"D", r:16, c:8, a:[86, 91, 86], clue:"Słowo, którym pokazujesz: proszę, spójrz"},
    {n:32, d:"A", r:17, c:0, a:[80, 97, 72, 92, 89, 72], clue:"Ciasto, o którym w rodzinie krążą legendy"},
    {n:33, d:"D", r:17, c:2, a:[72, 83, 76], clue:"Spójnik, gdy dopowiada coś jeszcze lepszego"},
    {n:34, d:"D", r:17, c:4, a:[89, 86, 82], clue:"Od urodzin do urodzin mija właśnie on"},
    {n:35, d:"A", r:20, c:5, a:[94, 86, 75, 72], clue:"Wlewa ją do szklanki, zanim dojdzie mięta"},
    {n:36, d:"A", r:21, c:0, a:[85, 86, 90], clue:"Pamiątka z górki, kolejny raz w tej kratce"},
    {n:37, d:"A", r:21, c:9, a:[87, 80, 76, 90], clue:"Chelsea jest nim i liże wszystkich"},
  ];

  const GOLD = [[2, 2], [2, 4], [2, 5], [5, 2], [6, 6], [9, 1], [13, 7], [20, 5], [20, 6], [21, 0], [21, 1]];
  const HASLO = [90, 91, 86, 39, 83, 72, 91, 51, 39, 80, 94, 86, 85, 86];
  const LOVE = [82, 118, 106, 111, 104, 116, 128, 39, 74, 112, 288, 53];
  const WISH = [94, 122, 129, 128, 122, 123, 114, 112, 108, 110, 118, 39, 117, 104, 113, 115, 108, 119, 122, 129, 108, 110, 118, 39, 117, 104, 39, 106, 129, 123, 108, 121, 107, 129, 112, 108, 122, 123, 108, 39, 124, 121, 118, 107, 129, 112, 117, 128, 40];

  const rows = 22;
  const cols = 15;
  const HINTS = 8;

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
    GOLD.forEach(([r, c]) => {
      const cell = cells.get(r + "," + c);
      if (!cell) throw new Error("Złote pole poza kratką");
      cell.gold = true;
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
    love: () => dec(LOVE),
    wish: () => dec(WISH),
  };
});
