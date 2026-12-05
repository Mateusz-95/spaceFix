(function () {
  const K = globalThis.Krzyzowka;
  const STORE = "iwona40-puzzle-20";
  const built = K.model();
  const byKey = built.cells;

  const cover = document.getElementById("cover");
  const puzzle = document.getElementById("puzzle");
  const grid = document.getElementById("grid");
  const clueLabel = document.getElementById("clue-label");
  const clueText = document.getElementById("clue-text");
  const status = document.getElementById("status");
  const progress = document.getElementById("progress");
  const hintsBtn = document.getElementById("hints-btn");
  const board = document.getElementById("board");
  const keys = document.getElementById("keys");
  const sheet = document.getElementById("sheet");
  const clueList = document.getElementById("clue-list");
  const success = document.getElementById("success");
  const banner = document.getElementById("solved-banner");
  const phraseForm = document.getElementById("phrase-form");
  const phraseInput = document.getElementById("phrase-input");
  const phraseStatus = document.getElementById("phrase-status");

  const state = {
    user: {},
    dir: "A",
    cursor: K.entries[0].r + "," + K.entries[0].c,
    hints: K.hintsMax,
    solved: false,
    phrase: false,
    checked: false,
    wrong: new Set(),
    touched: false,
    origin: {},
  };

  let replay = 0;
  let pending = [];
  let skipLetter = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && typeof data.user === "object") state.user = data.user;
      if (data.dir === "A" || data.dir === "D") state.dir = data.dir;
      if (typeof data.cursor === "string" && byKey.has(data.cursor)) state.cursor = data.cursor;
      if (typeof data.hints === "number") state.hints = data.hints;
      if (data.solved && K.grade(state.user).solved) state.solved = true;
      if (data.phrase && state.solved) state.phrase = true;
      if (data.origin && typeof data.origin === "object") state.origin = data.origin;
    } catch (err) {
      /* prywatny tryb albo uszkodzony zapis */
    }
  }

  function save() {
    try {
      localStorage.setItem(
        STORE,
        JSON.stringify({
          user: state.user,
          dir: state.dir,
          cursor: state.cursor,
          hints: state.hints,
          solved: state.solved,
          phrase: state.phrase,
          origin: state.origin,
        }),
      );
    } catch (err) {
      /* zapis jest wygodą, gra działa i bez niego */
    }
  }

  function entryCells(entry) {
    const word = K.dec(entry.a);
    const cells = [];
    for (let i = 0; i < word.length; i += 1) {
      const r = entry.r + (entry.d === "D" ? i : 0);
      const c = entry.c + (entry.d === "A" ? i : 0);
      cells.push(r + "," + c);
    }
    return cells;
  }

  function currentEntry() {
    const cell = byKey.get(state.cursor);
    if (!cell) return K.entries[0];
    const preferred = state.dir === "A" ? cell.across : cell.down;
    return preferred || cell.across || cell.down;
  }

  function select(key, dir) {
    if (!byKey.has(key) || state.solved) {
      if (state.solved && byKey.has(key)) state.cursor = key;
    }
    if (!byKey.has(key)) return;
    replay = 0;
    pending = [];
    skipLetter = null;
    const cell = byKey.get(key);
    if (dir === "A" && cell.across) state.dir = "A";
    else if (dir === "D" && cell.down) state.dir = "D";
    else state.dir = cell.across ? "A" : "D";
    state.cursor = key;
    paint();
    const el = grid.querySelector('[data-key="' + key + '"]');
    if (el) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function onCell(key) {
    if (state.touched && state.cursor === key) {
      const cell = byKey.get(key);
      if (cell.across && cell.down) state.dir = state.dir === "A" ? "D" : "A";
    }
    state.touched = true;
    select(key, state.dir);
    save();
  }

  function step(delta) {
    const entry = currentEntry();
    const cells = entryCells(entry);
    const index = cells.indexOf(state.cursor);
    const next = cells[index + delta];
    if (next) select(next, entry.d);
  }

  function entryId(entry) {
    return entry.n + "|" + entry.d;
  }

  function isLocked(key, entry) {
    const cell = byKey.get(key);
    if (!cell || !state.user[key] || !cell.across || !cell.down) return false;
    const origin = state.origin[key];
    return Boolean(origin) && origin !== entryId(entry);
  }

  function runOfFilled(cells, start) {
    const letters = [];
    let i = start;
    while (i < cells.length && state.user[cells[i]]) {
      letters.push(state.user[cells[i]]);
      i += 1;
    }
    return { index: i, letters };
  }

  function placeAfter(cells, index, entry) {
    const run = runOfFilled(cells, index + 1);
    if (run.index < cells.length) {
      pending = run.letters;
      state.cursor = cells[run.index];
      return;
    }
    pending = [];
    skipLetter = run.letters[0] || null;
    focusNextOpen(entry);
  }

  function nudgeCursor() {
    const el = grid.querySelector(".cursor");
    if (!el) return;
    el.classList.remove("nudge");
    void el.offsetWidth;
    el.classList.add("nudge");
  }

  function typeLetter(letter) {
    if (state.solved) return;
    const clean = String(letter || "").toLocaleUpperCase("pl");
    if (!clean || clean.length !== 1) return;
    const entry = currentEntry();
    const cells = entryCells(entry);
    const index = cells.indexOf(state.cursor);
    const here = byKey.get(state.cursor);
    if (!here) return;

    if (skipLetter && !state.user[state.cursor] && clean === skipLetter && clean !== here.ch) {
      skipLetter = null;
      nudgeCursor();
      return;
    }
    skipLetter = null;

    if (state.user[state.cursor]) {
      if (clean === state.user[state.cursor]) {
        replay = 0;
        placeAfter(cells, index, entry);
        save();
        paint();
        maybeSolved();
        return;
      }
      if (isLocked(state.cursor, entry)) {
        nudgeCursor();
        return;
      }
    } else if (pending.length && clean === pending[0] && clean !== here.ch) {
      pending.shift();
      nudgeCursor();
      return;
    } else if (index > 0 && clean !== here.ch) {
      const prefixReady = cells.slice(0, index).every((key) => state.user[key]);
      const repeated = prefixReady && clean === state.user[cells[Math.min(replay, index - 1)]];
      if (repeated && replay < index) {
        replay += 1;
        nudgeCursor();
        return;
      }
      if (repeated && replay >= index) {
        nudgeCursor();
        return;
      }
    }

    pending = [];
    replay = 0;
    state.user[state.cursor] = clean;
    state.origin[state.cursor] = entryId(entry);
    state.wrong.delete(state.cursor);
    placeAfter(cells, index, entry);
    save();
    paint();
    maybeSolved();
  }

  function backspace() {
    if (state.solved) return;
    replay = 0;
    pending = [];
    skipLetter = null;
    const entry = currentEntry();
    const cells = entryCells(entry);
    let index = cells.indexOf(state.cursor);
    if (index < 0) return;
    const clear = (key) => {
      delete state.user[key];
      delete state.origin[key];
      state.wrong.delete(key);
    };
    if (state.user[state.cursor] && !isLocked(state.cursor, entry)) {
      clear(state.cursor);
      save();
      paint();
      return;
    }
    while (index > 0) {
      index -= 1;
      const key = cells[index];
      state.cursor = key;
      if (!state.user[key]) break;
      if (!isLocked(key, entry)) {
        clear(key);
        break;
      }
    }
    save();
    paint();
  }

  function entryDone(entry) {
    return entryCells(entry).every((key) => state.user[key] === byKey.get(key).ch);
  }

  function focusNextOpen(fromEntry) {
    const start = K.entries.indexOf(fromEntry);
    for (let offset = 1; offset <= K.entries.length; offset += 1) {
      const entry = K.entries[(start + offset) % K.entries.length];
      const hole = entryCells(entry).find((key) => state.user[key] !== byKey.get(key).ch);
      if (hole) {
        const origin = state.origin[hole];
        state.cursor = hole;
        state.dir = origin ? (origin.slice(-1) === "D" ? "D" : "A") : entry.d;
        return;
      }
    }
  }

  function paint() {
    const entry = currentEntry();
    const wordKeys = new Set(entryCells(entry));
    grid.querySelectorAll(".cell[data-key]").forEach((el) => {
      const key = el.dataset.key;
      el.classList.toggle("word", wordKeys.has(key));
      el.classList.toggle("cursor", key === state.cursor);
      el.classList.toggle("wrong", state.wrong.has(key));
      el.classList.toggle("kept", isLocked(key, entry));
      el.querySelector(".letter").textContent = state.user[key] || "";
      el.disabled = state.solved;
    });
    const dirName = entry.d === "A" ? "poziomo" : "pionowo";
    clueLabel.textContent = entry.n + " " + dirName;
    clueText.textContent = entry.clue;
    const result = K.grade(state.user);
    progress.textContent = result.filled + " / " + result.total;
    hintsBtn.disabled = state.solved || state.hints <= 0;
    hintsBtn.textContent = "Podpowiedź (" + state.hints + ")";
    phraseForm.classList.toggle("hidden", !(state.solved && !state.phrase));
    keys.classList.toggle("hidden", state.solved);
    banner.classList.toggle("hidden", !state.solved);
    if (state.phrase) banner.textContent = "Hasło odgadnięte. Stuknij, żeby otworzyć kupon.";
    else if (state.solved) banner.textContent = "Kratka gotowa. Ułóż hasło ze złotych pól.";
    const cursorEl = grid.querySelector(".cursor");
    if (cursorEl) cursorEl.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function setStatus(text) {
    status.textContent = text;
  }

  function check() {
    const result = K.grade(state.user);
    state.checked = true;
    state.wrong = new Set(result.wrong);
    paint();
    if (result.solved) {
      state.solved = true;
      save();
      paint();
      if (state.phrase) {
        celebrate();
        return;
      }
      setStatus("Kratka się zgadza. Teraz ułóż hasło ze złotych pól.");
      focusPhrase();
      return;
    }
    const bits = [];
    if (result.wrong.length) bits.push("Do poprawy: " + result.wrong.length + ".");
    if (result.empty) bits.push("Puste: " + result.empty + ".");
    setStatus(bits.join(" "));
    const focus = result.wrong[0];
    if (focus) select(focus, state.dir);
  }

  function hint() {
    if (state.solved || state.hints <= 0) return;
    const entry = currentEntry();
    let key = entryCells(entry).find((item) => state.user[item] !== byKey.get(item).ch);
    if (!key) {
      const any = built.list.find((cell) => state.user[cell.key] !== cell.ch);
      key = any && any.key;
    }
    if (!key) return;
    const owner = byKey.get(key);
    const hinted = (state.dir === "A" ? owner.across : owner.down) || owner.across || owner.down;
    state.user[key] = byKey.get(key).ch;
    state.origin[key] = entryId(hinted);
    state.wrong.delete(key);
    state.hints -= 1;
    const nextEmpty = entryCells(hinted).find((item) => !state.user[item]);
    state.cursor = nextEmpty || key;
    state.dir = hinted.d;
    save();
    paint();
    setStatus("Jedna litera odsłonięta. " + hintsLeft(state.hints));
    maybeSolved();
  }

  function maybeSolved() {
    if (!K.grade(state.user).solved || state.phrase) return;
    state.solved = true;
    save();
    paint();
    setStatus("Kratka się zgadza. Teraz ułóż hasło ze złotych pól.");
    focusPhrase();
  }

  function focusPhrase() {
    if (state.phrase) return;
    phraseInput.focus();
  }

  function submitPhrase(event) {
    event.preventDefault();
    if (!state.solved || state.phrase) return;
    if (!K.phraseMatches(phraseInput.value)) {
      phraseStatus.textContent = "Jeszcze nie to. Czytaj złote pola po numerach, od 1 do 11.";
      phraseInput.focus();
      return;
    }
    phraseStatus.textContent = "";
    state.phrase = true;
    save();
    celebrate();
  }

  function celebrate() {
    if (!state.phrase) return;
    state.solved = true;
    state.wrong = new Set();
    save();
    paint();
    document.getElementById("love").textContent = K.love();
    document.getElementById("haslo").textContent = K.haslo();
    document.getElementById("wish").textContent = K.wish();
    const box = document.getElementById("confetti");
    box.replaceChildren();
    const colors = ["#c4a15a", "#f7f3ec", "#e7d7c3", "#6b3144", "#f3e6ea"];
    for (let i = 0; i < 28; i += 1) {
      const bit = document.createElement("span");
      bit.className = "bit";
      bit.style.left = Math.random() * 100 + "%";
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = Math.random() * 0.6 + "s";
      box.appendChild(bit);
    }
    success.classList.remove("hidden");
  }

  function buildGrid() {
    const gap = 2;
    const avail = Math.min(window.innerWidth, 520) - 28;
    const size = Math.max(26, Math.min(40, Math.floor((avail - gap * (K.cols - 1)) / K.cols)));
    document.documentElement.style.setProperty("--cell", size + "px");
    document.documentElement.style.setProperty("--cols", String(K.cols));
    grid.replaceChildren();
    for (let r = 0; r < K.rows; r += 1) {
      for (let c = 0; c < K.cols; c += 1) {
        const key = r + "," + c;
        const cell = byKey.get(key);
        const el = document.createElement(cell ? "button" : "div");
        el.className = cell ? "cell" : "cell black";
        if (!cell) {
          grid.appendChild(el);
          continue;
        }
        el.type = "button";
        el.dataset.key = key;
        if (cell.gold) {
          el.classList.add("gold");
          const mark = document.createElement("span");
          mark.className = "gold-num";
          mark.textContent = String(cell.gold);
          el.appendChild(mark);
        }
        if (cell.n) {
          const num = document.createElement("span");
          num.className = "num";
          num.textContent = String(cell.n);
          el.appendChild(num);
        }
        const letter = document.createElement("span");
        letter.className = "letter";
        el.appendChild(letter);
        el.addEventListener("click", () => onCell(key));
        grid.appendChild(el);
      }
    }
  }

  function buildKeys() {
    const rows = ["ą ć ę ł ń ó ś ź ż".split(" "), "q w e r t y u i o p".split(" "), "a s d f g h j k l".split(" "), ["z", "x", "c", "v", "b", "n", "m", "⌫"]];
    rows.forEach((row, index) => {
      const line = document.createElement("div");
      line.className = "kb-row";
      row.forEach((key) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "kb-key" + (index === 0 ? " dim" : "") + (key === "⌫" ? " wide" : "");
        button.textContent = key === "⌫" ? "usuń" : key.toLocaleUpperCase("pl");
        button.addEventListener("pointerdown", (event) => event.preventDefault());
        button.addEventListener("click", () => {
          if (key === "⌫") backspace();
          else typeLetter(key);
        });
        line.appendChild(button);
      });
      keys.appendChild(line);
    });
  }

  function showList() {
    clueList.replaceChildren();
    ["A", "D"].forEach((dir) => {
      const block = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = dir === "A" ? "Poziomo" : "Pionowo";
      block.appendChild(title);
      K.entries
        .filter((entry) => entry.d === dir)
        .forEach((entry) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "clue-link" + (entryDone(entry) ? " done" : "");
          button.textContent = entry.n + ". " + entry.clue;
          button.addEventListener("click", () => {
            const cells = entryCells(entry);
            const target = cells.find((key) => !state.user[key]) || cells[0];
            sheet.classList.add("hidden");
            select(target, entry.d);
            save();
          });
          block.appendChild(button);
        });
      clueList.appendChild(block);
    });
    sheet.classList.remove("hidden");
  }

  function showPuzzle() {
    cover.classList.add("hidden");
    puzzle.classList.remove("hidden");
    buildGrid();
    paint();
    if (state.phrase) celebrate();
  }

  function restart() {
    const dirty = Object.keys(state.user).length > 0 || state.solved || state.phrase;
    if (dirty && !window.confirm("Zacząć krzyżówkę od nowa? Zapisane litery znikną.")) return;
    state.user = {};
    state.dir = "A";
    state.cursor = K.entries[0].r + "," + K.entries[0].c;
    state.hints = K.hintsMax;
    state.solved = false;
    state.phrase = false;
    state.checked = false;
    state.wrong = new Set();
    state.touched = false;
    state.origin = {};
    replay = 0;
    pending = [];
    skipLetter = null;
    phraseInput.value = "";
    phraseStatus.textContent = "";
    success.classList.add("hidden");
    sheet.classList.add("hidden");
    try {
      localStorage.removeItem(STORE);
    } catch (err) {
      /* gra i tak startuje od pustej kratki */
    }
    paint();
    setStatus("Czysta kratka. Możesz zacząć od nowa.");
  }

  function showCover() {
    success.classList.add("hidden");
    sheet.classList.add("hidden");
    puzzle.classList.add("hidden");
    cover.classList.remove("hidden");
  }

  document.getElementById("start").addEventListener("click", showPuzzle);
  document.getElementById("back").addEventListener("click", showCover);
  document.getElementById("check").addEventListener("click", check);
  hintsBtn.addEventListener("click", hint);
  document.getElementById("list-btn").addEventListener("click", showList);
  document.getElementById("restart").addEventListener("click", restart);
  document.getElementById("close-sheet").addEventListener("click", () => sheet.classList.add("hidden"));
  document.getElementById("close-success").addEventListener("click", () => success.classList.add("hidden"));
  banner.addEventListener("click", () => {
    if (state.phrase) celebrate();
    else focusPhrase();
  });
  phraseForm.addEventListener("submit", submitPhrase);
  phraseInput.addEventListener("input", () => {
    phraseStatus.textContent = "";
  });
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) sheet.classList.add("hidden");
  });

  document.addEventListener("keydown", (event) => {
    if (puzzle.classList.contains("hidden")) return;
    if (event.target && event.target.tagName === "INPUT") return;
    if (!sheet.classList.contains("hidden") || !success.classList.contains("hidden")) {
      if (event.key === "Escape") {
        sheet.classList.add("hidden");
        success.classList.add("hidden");
      }
      return;
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      backspace();
      return;
    }
    if (event.key === "Enter") {
      const cell = byKey.get(state.cursor);
      if (cell && cell.across && cell.down) {
        state.dir = state.dir === "A" ? "D" : "A";
        paint();
        save();
      }
      return;
    }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[event.key]) {
      event.preventDefault();
      const [dc, dr] = arrows[event.key];
      const cell = byKey.get(state.cursor);
      let r = cell.r + dr;
      let c = cell.c + dc;
      while (r >= 0 && c >= 0 && r < K.rows && c < K.cols) {
        const key = r + "," + c;
        if (byKey.has(key)) {
          select(key, dr !== 0 ? "D" : "A");
          save();
          return;
        }
        r += dr;
        c += dc;
      }
      return;
    }
    if (/^[a-ząćęłńóśźż]$/i.test(event.key)) {
      event.preventDefault();
      typeLetter(event.key);
    }
  });

  function hintsLeft(n) {
    if (n === 1) return "Została 1 podpowiedź.";
    const teen = n % 100;
    if (n % 10 >= 2 && n % 10 <= 4 && (teen < 10 || teen >= 20)) return "Zostały " + n + " podpowiedzi.";
    return "Zostało " + n + " podpowiedzi.";
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    if (puzzle.classList.contains("hidden")) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      buildGrid();
      paint();
    }, 120);
  });

  load();
  buildKeys();
  if (state.solved || Object.keys(state.user).length) showPuzzle();
})();
