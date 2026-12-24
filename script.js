document.addEventListener("DOMContentLoaded", function() {
  // 保存データ読み込み
  let tasks = JSON.parse(localStorage.getItem("mtm_tasks")) || [];
  let history = JSON.parse(localStorage.getItem("mtm_history")) || [];
  let gameData = JSON.parse(localStorage.getItem("mtm_game")) || {
    coins: 0,
    tickets: 1,
    xp: 0,
    level: 1,
    affection: 0,
    items: { apple: 1, drink: 0, snack: 0, toy: 0 },
    puzzleBest: 0
  };
  let settings = JSON.parse(localStorage.getItem("mtm_settings")) || {
    theme: "blue",
    dark: false
  };

  function saveData() {
    localStorage.setItem("mtm_tasks", JSON.stringify(tasks));
    localStorage.setItem("mtm_history", JSON.stringify(history));
    localStorage.setItem("mtm_game", JSON.stringify(gameData));
    localStorage.setItem("mtm_settings", JSON.stringify(settings));
  }

  // テーマ・ダークモード
  function applyTheme() {
    document.body.classList.remove("theme-green", "theme-orange", "theme-pink");
    if (settings.theme !== "blue") document.body.classList.add("theme-" + settings.theme);
    document.body.classList.toggle("dark", Boolean(settings.dark));
    document.querySelectorAll(".theme-dot").forEach(function(dot) {
      dot.classList.toggle("active", dot.dataset.theme === settings.theme);
    });
    document.getElementById("dark-mode-btn").textContent = settings.dark ? "☀️ ライト" : "🌙 ダーク";
  }

  document.querySelectorAll(".theme-dot").forEach(function(dot) {
    dot.addEventListener("click", function() {
      settings.theme = dot.dataset.theme;
      saveData();
      applyTheme();
    });
  });

  document.getElementById("dark-mode-btn").addEventListener("click", function() {
    settings.dark = !settings.dark;
    saveData();
    applyTheme();
  });

  // タブ切り替え
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabContents = document.querySelectorAll(".tab-content");

  tabBtns.forEach(function(btn) {
    btn.addEventListener("click", function() {
      const target = btn.dataset.tab;
      tabBtns.forEach(function(b) { b.classList.remove("active"); });
      tabContents.forEach(function(c) { c.classList.remove("active"); });
      btn.classList.add("active");
      document.getElementById("tab-" + target).classList.add("active");
      if (target === "calendar") renderCalendar();
    });
  });

  // タスク管理
  const taskForm = document.getElementById("task-form");
  const taskList = document.getElementById("task-list");
  const taskStats = document.getElementById("task-stats");
  const emptyMessage = document.getElementById("empty-message");
  const searchInput = document.getElementById("search-input");
  const filterCategory = document.getElementById("filter-category");
  const filterStatus = document.getElementById("filter-status");

  function getNextDate(dateStr, repeat) {
    const d = dateStr ? new Date(dateStr) : new Date();
    if (repeat === "daily") d.setDate(d.getDate() + 1);
    if (repeat === "weekly") d.setDate(d.getDate() + 7);
    if (repeat === "monthly") d.setMonth(d.getMonth() + 1);
    return d.toISOString().split("T")[0];
  }

  taskForm.addEventListener("submit", function(e) {
    e.preventDefault();
    const title = document.getElementById("task-title").value.trim();
    if (!title) return;
    tasks.push({
      id: Date.now(),
      title: title,
      date: document.getElementById("task-date").value,
      priority: document.getElementById("task-priority").value,
      category: document.getElementById("task-category").value,
      repeat: document.getElementById("task-repeat").value,
      memo: document.getElementById("task-memo").value.trim(),
      completed: false,
      pinned: false
    });
    taskForm.reset();
    saveData();
    renderAll();
    document.querySelector('.tab-btn[data-tab="list"]').click();
  });

  function renderTasks() {
    const kw = searchInput.value.toLowerCase();
    const cat = filterCategory.value;
    const status = filterStatus.value;

    const filtered = tasks.filter(function(t) {
      if (kw && !t.title.toLowerCase().includes(kw)) return false;
      if (cat !== "all" && t.category !== cat) return false;
      if (status === "active" && t.completed) return false;
      if (status === "completed" && !t.completed) return false;
      return true;
    }).sort(function(a, b) {
      if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
      return b.id - a.id;
    });

    const remaining = tasks.filter(function(t) { return !t.completed; }).length;
    taskStats.textContent = "残り " + remaining + " 件";
    taskList.innerHTML = "";
    emptyMessage.style.display = filtered.length === 0 ? "block" : "none";

    const priorityLabel = { high: "高", medium: "中", low: "低" };

    filtered.forEach(function(t) {
      const li = document.createElement("li");
      li.className = "task-item" + (t.completed ? " completed" : "") + (t.pinned ? " pinned" : "");
      li.innerHTML =
        '<div class="task-left">' +
          '<input type="checkbox" class="task-check" ' + (t.completed ? "checked" : "") + '>' +
          '<div>' +
            '<div class="task-title"></div>' +
            '<div class="task-meta">' +
              '<span>' + t.category + '</span>' +
              '<span>優先度:' + priorityLabel[t.priority] + '</span>' +
              (t.date ? '<span>期限:' + t.date + '</span>' : '') +
              (t.repeat !== "none" ? '<span>🔁 ' + t.repeat + '</span>' : '') +
            '</div>' +
            (t.memo ? '<div class="task-memo"></div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="task-actions">' +
          '<button class="btn btn-small pin-btn">' + (t.pinned ? "📌解除" : "📌") + '</button>' +
          '<button class="btn btn-small del-btn">🗑</button>' +
        '</div>';

      li.querySelector(".task-title").textContent = t.title;
      if (t.memo) li.querySelector(".task-memo").textContent = t.memo;

      li.querySelector(".task-check").addEventListener("change", function(e) {
        t.completed = e.target.checked;
        if (t.completed) {
          gameData.coins += 10;
          gameData.tickets += 1;
          addXp(15);
          history.unshift({
            title: t.title,
            date: new Date().toLocaleString("ja-JP")
          });
          history = history.slice(0, 20);
          if (t.repeat && t.repeat !== "none") {
            tasks.push({
              id: Date.now() + 1,
              title: t.title,
              date: getNextDate(t.date, t.repeat),
              priority: t.priority,
              category: t.category,
              repeat: t.repeat,
              memo: t.memo,
              completed: false,
              pinned: t.pinned
            });
          }
        }
        saveData();
        renderAll();
      });

      li.querySelector(".pin-btn").addEventListener("click", function() {
        t.pinned = !t.pinned;
        saveData();
        renderTasks();
      });

      li.querySelector(".del-btn").addEventListener("click", function() {
        tasks = tasks.filter(function(item) { return item.id !== t.id; });
        saveData();
        renderAll();
      });

      taskList.appendChild(li);
    });
  }

  searchInput.addEventListener("input", renderTasks);
  filterCategory.addEventListener("change", renderTasks);
  filterStatus.addEventListener("change", renderTasks);

  // カレンダー
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();

  function renderCalendar() {
    const label = document.getElementById("cal-month-label");
    const grid = document.getElementById("calendar-grid");
    const selected = document.getElementById("calendar-selected-tasks");
    label.textContent = calYear + "年 " + (calMonth + 1) + "月";
    grid.innerHTML = "";
    selected.textContent = "日付をタップするとその日のタスクを表示します。";

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const lastDate = new Date(calYear, calMonth + 1, 0).getDate();
    const todayStr = new Date().toISOString().split("T")[0];

    for (let i = 0; i < firstDay; i++) {
      grid.appendChild(document.createElement("div"));
    }

    for (let d = 1; d <= lastDate; d++) {
      const mStr = String(calMonth + 1).padStart(2, "0");
      const dStr = String(d).padStart(2, "0");
      const dateStr = calYear + "-" + mStr + "-" + dStr;
      const dayTasks = tasks.filter(function(t) { return t.date === dateStr && !t.completed; });

      const cell = document.createElement("div");
      cell.className = "cal-cell" + (dateStr === todayStr ? " today" : "") + (dayTasks.length > 0 ? " has-task" : "");
      cell.textContent = d;
      cell.addEventListener("click", function() {
        if (dayTasks.length === 0) {
          selected.textContent = dateStr + " の未完了タスクはありません。";
        } else {
          selected.textContent = dateStr + " のタスク: " + dayTasks.map(function(t) { return t.title; }).join(" / ");
        }
      });
      grid.appendChild(cell);
    }
  }

  document.getElementById("cal-prev").addEventListener("click", function() {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById("cal-next").addEventListener("click", function() {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });

  // 育成・ゲーム
  const coinCount = document.getElementById("coin-count");
  const ticketCount = document.getElementById("ticket-count");
  const monsterEmoji = document.getElementById("monster-emoji");
  const monsterName = document.getElementById("monster-name");
  const monsterLevel = document.getElementById("monster-level");
  const monsterXp = document.getElementById("monster-xp");
  const monsterNextXp = document.getElementById("monster-next-xp");
  const monsterAffection = document.getElementById("monster-affection");
  const xpBarFill = document.getElementById("xp-bar-fill");
  const itemsGrid = document.getElementById("items-grid");
  const gachaResult = document.getElementById("gacha-result");

  const itemDefs = [
    { key: "apple", label: "🍎 魔法のりんご", xp: 20, aff: 5 },
    { key: "drink", label: "🥤 元気ドリンク", xp: 30, aff: 8 },
    { key: "snack", label: "🍪 おやつ", xp: 12, aff: 10 },
    { key: "toy", label: "🎾 おもちゃ", xp: 15, aff: 15 }
  ];

  function getMonsterStage(level) {
    if (level < 2) return { emoji: "🥚", name: "ふしぎなたまご" };
    if (level < 4) return { emoji: "🐣", name: "ピヨりん" };
    if (level < 7) return { emoji: "🦊", name: "コギツネまる" };
    if (level < 10) return { emoji: "🐉", name: "タスクドラゴン" };
    return { emoji: "👑", name: "マスタードラゴン" };
  }

  function addXp(amount) {
    gameData.xp += amount;
    while (gameData.xp >= gameData.level * 50) {
      gameData.xp -= gameData.level * 50;
      gameData.level += 1;
    }
  }

  function renderGame() {
    coinCount.textContent = gameData.coins;
    ticketCount.textContent = gameData.tickets;
    const stage = getMonsterStage(gameData.level);
    monsterEmoji.textContent = stage.emoji;
    monsterName.textContent = stage.name;
    monsterLevel.textContent = gameData.level;
    const nextXp = gameData.level * 50;
    monsterXp.textContent = gameData.xp;
    monsterNextXp.textContent = nextXp;
    monsterAffection.textContent = gameData.affection;
    xpBarFill.style.width = Math.min(100, (gameData.xp / nextXp) * 100) + "%";

    itemsGrid.innerHTML = "";
    itemDefs.forEach(function(item) {
      const count = gameData.items[item.key] || 0;
      const btn = document.createElement("button");
      btn.className = "item-btn";
      btn.disabled = count <= 0;
      btn.textContent = item.label + " ×" + count;
      btn.addEventListener("click", function() {
        if ((gameData.items[item.key] || 0) <= 0) return;
        gameData.items[item.key] -= 1;
        gameData.affection += item.aff;
        addXp(item.xp);
        gachaResult.textContent = item.label + " をあげた！（XP+" + item.xp + " / なつき+" + item.aff + "）";
        saveData();
        renderGame();
      });
      itemsGrid.appendChild(btn);
    });
  }

  document.getElementById("gacha-btn").addEventListener("click", function() {
    if (gameData.tickets <= 0) {
      gachaResult.textContent = "🎫 ガチャ券がありません！タスクを完了して手に入れよう。";
      return;
    }
    gameData.tickets -= 1;
    const r = Math.random();
    if (r < 0.3) {
      gameData.items.apple = (gameData.items.apple || 0) + 1;
      gachaResult.textContent = "🍎 魔法のりんご をゲット！";
    } else if (r < 0.55) {
      gameData.items.drink = (gameData.items.drink || 0) + 1;
      gachaResult.textContent = "🥤 元気ドリンク をゲット！";
    } else if (r < 0.8) {
      gameData.items.toy = (gameData.items.toy || 0) + 1;
      gachaResult.textContent = "🎾 おもちゃ をゲット！";
    } else {
      gameData.coins += 20;
      gachaResult.textContent = "🎉 大当たり！🪙コイン+20！";
    }
    saveData();
    renderGame();
  });

  document.getElementById("omikuji-btn").addEventListener("click", function() {
    const r = Math.random();
    let result = "";
    if (r < 0.25) {
      gameData.items.apple = (gameData.items.apple || 0) + 1;
      gameData.coins += 15;
      result = "⛩ 大吉！🍎 魔法のりんご & 🪙+15";
    } else if (r < 0.6) {
      gameData.items.drink = (gameData.items.drink || 0) + 1;
      gameData.coins += 10;
      result = "⛩ 中吉！🥤 元気ドリンク & 🪙+10";
    } else if (r < 0.85) {
      gameData.items.snack = (gameData.items.snack || 0) + 1;
      result = "⛩ 小吉！🍪 おやつをゲット！";
    } else {
      gameData.coins += 5;
      result = "⛩ 末吉！コツコツいこう！🪙+5";
    }
    gachaResult.textContent = result;
    saveData();
    renderGame();
  });

  // 2048風スライドパズル（アニメーション対応）
  const puzzleBoard = document.getElementById("puzzle-board");
  const puzzleScoreEl = document.getElementById("puzzle-score");
  const puzzleBestEl = document.getElementById("puzzle-best");
  const puzzleResetBtn = document.getElementById("puzzle-reset-btn");

  let tiles = [];
  let nextTileId = 1;
  let puzzleScore = 0;
  let tileLayer = null;
  let isAnimating = false;

  function setupPuzzleBoard() {
    puzzleBoard.innerHTML = "";
    const bgGrid = document.createElement("div");
    bgGrid.className = "puzzle-bg-grid";
    for (let i = 0; i < 16; i++) {
      const cell = document.createElement("div");
      cell.className = "puzzle-bg-cell";
      bgGrid.appendChild(cell);
    }
    tileLayer = document.createElement("div");
    tileLayer.className = "puzzle-tile-layer";
    puzzleBoard.appendChild(bgGrid);
    puzzleBoard.appendChild(tileLayer);
  }

  function getTileTransform(r, c) {
    const x = "calc(" + (c * 100) + "% + " + ((c + 1) * 8) + "px)";
    const y = "calc(" + (r * 100) + "% + " + ((r + 1) * 8) + "px)";
    return "translate3d(" + x + ", " + y + ", 0)";
  }

  function initPuzzle() {
    if (!tileLayer) setupPuzzleBoard();
    tiles = [];
    nextTileId = 1;
    puzzleScore = 0;
    addRandomTile();
    addRandomTile();
    renderPuzzle();
  }

  function addRandomTile() {
    const occupied = new Set(tiles.map(function(t) { return t.r + "," + t.c; }));
    const empty = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!occupied.has(r + "," + c)) empty.push([r, c]);
      }
    }
    if (empty.length === 0) return;
    const pos = empty[Math.floor(Math.random() * empty.length)];
    tiles.push({
      id: nextTileId++,
      r: pos[0],
      c: pos[1],
      val: Math.random() < 0.9 ? 2 : 4,
      isNew: true,
      isMerged: false
    });
  }

  function movePuzzle(dir) {
    if (isAnimating) return;

    const vectors = {
      left: { dr: 0, dc: -1 },
      right: { dr: 0, dc: 1 },
      up: { dr: -1, dc: 0 },
      down: { dr: 1, dc: 0 }
    };
    const v = vectors[dir];
    if (!v) return;

    const sorted = tiles.slice().sort(function(a, b) {
      if (dir === "right") return b.c - a.c;
      if (dir === "left") return a.c - b.c;
      if (dir === "down") return b.r - a.r;
      return a.r - b.r;
    });

    tiles.forEach(function(t) { t.isNew = false; t.isMerged = false; });

    const gridMap = Array.from({ length: 4 }, function() { return [null, null, null, null]; });
    sorted.forEach(function(t) { gridMap[t.r][t.c] = t; });

    let moved = false;
    const toRemove = new Set();

    sorted.forEach(function(t) {
      let nr = t.r;
      let nc = t.c;

      while (true) {
        const nextR = nr + v.dr;
        const nextC = nc + v.dc;
        if (nextR < 0 || nextR >= 4 || nextC < 0 || nextC >= 4) break;
        const target = gridMap[nextR][nextC];
        if (!target) {
          nr = nextR;
          nc = nextC;
        } else if (target.val === t.val && !target.isMerged && !toRemove.has(target.id)) {
          gridMap[t.r][t.c] = null;
          t.r = nextR;
          t.c = nextC;
          target.val *= 2;
          target.isMerged = true;
          puzzleScore += target.val;
          toRemove.add(t.id);
          moved = true;
          return;
        } else {
          break;
        }
      }

      if (nr !== t.r || nc !== t.c) {
        gridMap[t.r][t.c] = null;
        t.r = nr;
        t.c = nc;
        gridMap[nr][nc] = t;
        moved = true;
      }
    });

    if (!moved) return;

    isAnimating = true;
    renderPuzzle();

    setTimeout(function() {
      tiles = tiles.filter(function(t) { return !toRemove.has(t.id); });
      addRandomTile();
      if (puzzleScore > gameData.puzzleBest) {
        gameData.puzzleBest = puzzleScore;
        saveData();
      }
      renderPuzzle();
      isAnimating = false;
    }, 145);
  }

  function renderPuzzle() {
    if (!tileLayer) setupPuzzleBoard();
    puzzleScoreEl.textContent = puzzleScore;
    puzzleBestEl.textContent = gameData.puzzleBest;

    const existingEls = new Map();
    tileLayer.querySelectorAll(".puzzle-tile").forEach(function(el) {
      existingEls.set(Number(el.dataset.id), el);
    });

    const activeIds = new Set();

    tiles.forEach(function(t) {
      activeIds.add(t.id);
      let el = existingEls.get(t.id);
      if (!el) {
        el = document.createElement("div");
        el.className = "puzzle-tile";
        el.dataset.id = String(t.id);
        const inner = document.createElement("div");
        inner.className = "puzzle-tile-inner";
        el.appendChild(inner);
        el.style.transform = getTileTransform(t.r, t.c);
        tileLayer.appendChild(el);
      }

      el.dataset.val = String(t.val);
      el.querySelector(".puzzle-tile-inner").textContent = t.val;
      el.classList.toggle("tile-new", Boolean(t.isNew));
      el.classList.toggle("tile-merge", Boolean(t.isMerged));
      el.style.zIndex = t.isMerged ? "2" : "1";

      void el.offsetWidth;
      el.style.transform = getTileTransform(t.r, t.c);
    });

    existingEls.forEach(function(el, id) {
      if (!activeIds.has(id)) el.remove();
    });
  }

  document.querySelectorAll(".puzzle-dpad button").forEach(function(btn) {
    btn.addEventListener("click", function() { movePuzzle(btn.dataset.dir); });
  });
  puzzleResetBtn.addEventListener("click", initPuzzle);

  document.addEventListener("keydown", function(e) {
    if (!document.getElementById("tab-game").classList.contains("active")) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); movePuzzle("left"); }
    if (e.key === "ArrowRight") { e.preventDefault(); movePuzzle("right"); }
    if (e.key === "ArrowUp") { e.preventDefault(); movePuzzle("up"); }
    if (e.key === "ArrowDown") { e.preventDefault(); movePuzzle("down"); }
  });

  let touchStartX = 0, touchStartY = 0;
  puzzleBoard.addEventListener("touchstart", function(e) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  puzzleBoard.addEventListener("touchend", function(e) {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;
    if (Math.abs(dx) > Math.abs(dy)) movePuzzle(dx > 0 ? "right" : "left");
    else movePuzzle(dy > 0 ? "down" : "up");
  });

  // 集中タイマー
  let timerSec = 25 * 60;
  let timerInterval = null;
  const timerDisplay = document.getElementById("timer-display");

  function updateTimerDisplay() {
    const m = String(Math.floor(timerSec / 60)).padStart(2, "0");
    const s = String(timerSec % 60).padStart(2, "0");
    timerDisplay.textContent = m + ":" + s;
  }

  document.getElementById("timer-start").addEventListener("click", function() {
    if (timerInterval) return;
    timerInterval = setInterval(function() {
      if (timerSec > 0) {
        timerSec--;
        updateTimerDisplay();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
        alert("おつかれさま！タイマーが終了しました。");
      }
    }, 1000);
  });
  document.getElementById("timer-pause").addEventListener("click", function() {
    clearInterval(timerInterval);
    timerInterval = null;
  });
  document.getElementById("timer-reset").addEventListener("click", function() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerSec = 25 * 60;
    updateTimerDisplay();
  });
  document.querySelectorAll(".timer-presets button").forEach(function(btn) {
    btn.addEventListener("click", function() {
      clearInterval(timerInterval);
      timerInterval = null;
      timerSec = Number(btn.dataset.min) * 60;
      updateTimerDisplay();
    });
  });

  // データ管理 & 履歴
  document.getElementById("export-btn").addEventListener("click", function() {
    const blob = new Blob([JSON.stringify({ tasks, history, gameData, settings }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "task-manager-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("import-input").addEventListener("change", function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.tasks) tasks = data.tasks;
        if (data.history) history = data.history;
        if (data.gameData) gameData = data.gameData;
        if (data.settings) settings = data.settings;
        saveData();
        applyTheme();
        renderAll();
        alert("データを読み込みました！");
      } catch (err) {
        alert("ファイルの読み込みに失敗しました。");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("clear-completed-btn").addEventListener("click", function() {
    tasks = tasks.filter(function(t) { return !t.completed; });
    saveData();
    renderAll();
  });

  function renderHistory() {
    const list = document.getElementById("history-list");
    list.innerHTML = "";
    if (history.length === 0) {
      list.innerHTML = "<li>まだ完了履歴はありません。</li>";
      return;
    }
    history.forEach(function(h) {
      const li = document.createElement("li");
      li.textContent = "✅ " + h.title + "（" + h.date + "）";
      list.appendChild(li);
    });
  }

  function renderAll() {
    renderTasks();
    renderGame();
    renderHistory();
  }

  applyTheme();
  updateTimerDisplay();
  initPuzzle();
  renderAll();
});
