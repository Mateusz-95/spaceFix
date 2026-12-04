import { readFileSync } from "node:fs";
import vm from "node:vm";

const code = readFileSync(new URL("../js/puzzle.js", import.meta.url), "utf8");
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const K = sandbox.Krzyzowka;

if (!K) throw new Error("brak API");
if (K.entries.length !== 15) throw new Error("liczba haseł " + K.entries.length);

const solution = {};
const { list, cells } = K.model();
for (const cell of list) solution[cell.key] = cell.ch;

const solved = K.grade(solution);
if (!solved.solved || solved.total !== 60) {
  throw new Error("pełna kratka nie rozwiązuje: " + JSON.stringify(solved));
}

const empty = K.grade({});
if (empty.solved || empty.empty !== 60) throw new Error("pusta kratka");

const target = list[0].key;
const almost = { ...solution, [target]: "X" };
const wrong = K.grade(almost);
if (wrong.solved || wrong.wrong.length !== 1 || wrong.wrong[0] !== target) {
  throw new Error("jedna zła litera: " + JSON.stringify(wrong));
}

const gold = K.gold.map(([r, c]) => cells.get(r + "," + c).ch).join("");
if (gold !== "STOLATIWONO") throw new Error("złote pola: " + gold);
if (K.haslo() !== "STO LAT, IWONO") throw new Error("hasło");
if (!K.phraseMatches("STO LAT, IWONO")) throw new Error("hasło ze spacjami");
if (!K.phraseMatches("  sto lat iwono! ")) throw new Error("hasło luźne");
if (!K.phraseMatches("STOLATIWONO")) throw new Error("hasło ciągiem");
if (K.phraseMatches("STO LAT")) throw new Error("za krótkie hasło");

const word = (n, d) => K.dec(K.entries.find((entry) => entry.n === n && entry.d === d).a);
if (word(1, "A") !== "CIASTO") throw new Error("1 poziomo");
if (word(3, "D") !== "MĄKA") throw new Error("3 pionowo");
if (word(4, "D") !== "KANAPA") throw new Error("4 pionowo");
if (word(5, "A") !== "SERCE") throw new Error("5 poziomo");
if (word(7, "A") !== "MAPA") throw new Error("7 poziomo");

if (K.love() !== "Kochamy Cię.") throw new Error("miłość: " + K.love());
if (!K.wish().startsWith("Wszystkiego najlepszego")) throw new Error("życzenia");

const seen = new Map();
for (const entry of K.entries) {
  const word = K.dec(entry.a);
  if (word.length < 3) throw new Error("za krótkie " + entry.n);
  if (!entry.clue || entry.clue.length < 12) throw new Error("słabe hasło " + entry.n + entry.d);
  const clue = entry.clue.toLocaleLowerCase("pl");
  if (clue.includes(word.toLocaleLowerCase("pl"))) throw new Error("hasło zdradza odpowiedź " + entry.n + entry.d);
  for (let i = 0; i < word.length; i += 1) {
    const r = entry.r + (entry.d === "D" ? i : 0);
    const c = entry.c + (entry.d === "A" ? i : 0);
    const key = r + "," + c;
    if (seen.has(key) && seen.get(key) !== word[i]) throw new Error("kolizja " + key);
    seen.set(key, word[i]);
  }
}

const grid = Array.from({ length: K.rows }, () => Array(K.cols).fill(null));
for (const [key, ch] of seen) {
  const [r, c] = key.split(",").map(Number);
  grid[r][c] = ch;
}
function runs(dr, dc) {
  for (let r = 0; r < K.rows; r += 1) {
    for (let c = 0; c < K.cols; c += 1) {
      if (!grid[r][c]) continue;
      const pr = r - dr;
      const pc = c - dc;
      if (pr >= 0 && pc >= 0 && pr < K.rows && pc < K.cols && grid[pr][pc]) continue;
      let len = 0;
      let rr = r;
      let cc = c;
      while (rr < K.rows && cc < K.cols && grid[rr][cc]) {
        len += 1;
        rr += dr;
        cc += dc;
      }
      if (len === 2) throw new Error("dwuliterowiec " + r + "," + c);
    }
  }
}
runs(0, 1);
runs(1, 0);

console.log("ok", solved.total, "pól,", K.entries.length, "haseł");
