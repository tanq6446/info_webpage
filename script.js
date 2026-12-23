document.addEventListener("DOMContentLoaded", function() {
  const appTabs = document.getElementById("appTabs");
  const tabPanels = document.querySelectorAll(".tab-panel");

  const todoInput = document.getElementById("todoInput");
  const deadlineInput = document.getElementById("deadlineInput");
  const priorityInput = document.getElementById("priorityInput");
  const categoryInput = document.getElementById("categoryInput");
  const repeatInput = document.getElementById("repeatInput");
  const memoInput = document.getElementById("memoInput");
  const addButton = document.getElementById("addButton");
  const saveButton = document.getElementById("saveButton");
  const cancelButton = document.getElementById("cancelButton");
  const formTitle = document.getElementById("formTitle");

  const sampleList = document.getElementById("sampleList");
  const sampleCount = document.getElementById("sampleCount");
  const sampleButton = document.getElementById("sampleButton");
  const clearSampleButton = document.getElementById("clearSampleButton");

  const todoList = document.getElementById("todoList");
  const emptyMessage = document.getElementById("emptyMessage");
  const remainingCount = document.getElementById("remainingCount");
  const totalCount = document.getElementById("totalCount");
  const countArea = document.getElementById("countArea");
  const filterInfo = document.getElementById("filterInfo");

  const calendar = document.getElementById("calendar");
  const monthTitle = document.getElementById("monthTitle");

  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const sortSelect = document.getElementById("sortSelect");
  const filterTabs = document.getElementById("filterTabs");
  const viewToggleButton = document.getElementById("viewToggleButton");
  const clearCompletedButton = document.getElementById("clearCompletedButton");
  const showAllButton = document.getElementById("showAllButton");

  const progressText = document.getElementById("progressText");
  const progressPercent = document.getElementById("progressPercent");
  const progressFill = document.getElementById("progressFill");
  const barHigh = document.getElementById("barHigh");
  const barMedium = document.getElementById("barMedium");
  const barLow = document.getElementById("barLow");
  const chartLegend = document.getElementById("chartLegend");

  const historySummary = document.getElementById("historySummary");
  const historyList = document.getElementById("historyList");
  const clearHistoryButton = document.getElementById("clearHistoryButton");

  const themeToggle = document.getElementById("themeToggle");
  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toastMessage");
  const toastUndoBtn = document.getElementById("toastUndoBtn");

  const timerMode = document.getElementById("timerMode");
  const timerDisplay = document.getElementById("timerDisplay");
  const timerStart = document.getElementById("timerStart");
  const timerReset = document.getElementById("timerReset");
  const timerSwitch = document.getElementById("timerSwitch");

  const exportButton = document.getElementById("exportButton");
  const importButton = document.getElementById("importButton");
  const importFile = document.getElementById("importFile");

  let todos = [];
  let history = [];
  let lastUndo = null;
  let editingIndex = null;
  let currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let selectedDate = null;
  let currentFilter = "all";
  let currentCategoryFilter = "all";
  let searchQuery = "";
  let currentSort = "default";
  let isBoardView = false;
  let openDetails = new Set();
  let draggedIndex = null;

  // タブ切り替え
  function switchTab(tabName) {
    appTabs.querySelectorAll(".app-tab").forEach(function(btn) {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    tabPanels.forEach(function(panel) {
      panel.classList.toggle("active", panel.id === "tab-" + tabName);
    });
  }

  appTabs.addEventListener("click", function(e) {
    const btn = e.target.closest(".app-tab");
    if (btn) switchTab(btn.dataset.tab);
  });

  // トースト通知（Undo対応）
  let toastTimer = null;
  function showToast(msg, undoAction) {
    toastMessage.textContent = msg;
    if (typeof undoAction === "function") {
      lastUndo = undoAction;
      toastUndoBtn.hidden = false;
    } else {
      lastUndo = null;
      toastUndoBtn.hidden = true;
    }
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() {
      toast.classList.remove("show");
      lastUndo = null;
    }, undoAction ? 4500 : 3000);
  }

  toastUndoBtn.addEventListener("click", function() {
    if (lastUndo) {
      lastUndo();
      lastUndo = null;
      toast.classList.remove("show");
    }
  });

  // テーマ・ダークモード
  function loadAppearance() {
    try {
      if (localStorage.getItem("myTaskManagerDark") === "true") {
        document.body.classList.add("dark");
        themeToggle.textContent = "☀️ ライト";
      }
      const color = localStorage.getItem("myTaskManagerColor");
      if (color) document.body.setAttribute("data-theme", color);
    } catch (e) {}
  }

  themeToggle.addEventListener("click", function() {
    const isDark = document.body.classList.toggle("dark");
    themeToggle.textContent = isDark ? "☀️ ライト" : "🌙 ダーク";
    try { localStorage.setItem("myTaskManagerDark", isDark); } catch (e) {}
  });

  document.querySelectorAll(".theme-dot").forEach(function(dot) {
    dot.addEventListener("click", function() {
      const theme = dot.dataset.theme;
      document.body.setAttribute("data-theme", theme);
      try { localStorage.setItem("myTaskManagerColor", theme); } catch (e) {}
    });
  });

  // ポモドーロタイマー
  let isBreak = false;
  let timeLeft = 25 * 60;
  let timerId = null;

  function updateTimerDisplay() {
    const m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
    const s = String(timeLeft % 60).padStart(2, "0");
    timerDisplay.textContent = m + ":" + s;
  }

  timerStart.addEventListener("click", function() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
      timerStart.textContent = "再開";
    } else {
      timerStart.textContent = "一時停止";
      timerId = setInterval(function() {
        timeLeft--;
        updateTimerDisplay();
        if (timeLeft <= 0) {
          clearInterval(timerId);
          timerId = null;
          timerStart.textContent = "開始";
          showToast(isBreak ? "休憩終了！集中しましょう。" : "25分お疲れさま！休憩しましょう。");
        }
      }, 1000);
    }
  });

  timerReset.addEventListener("click", function() {
    clearInterval(timerId);
    timerId = null;
    timeLeft = isBreak ? 5 * 60 : 25 * 60;
    timerStart.textContent = "開始";
    updateTimerDisplay();
  });

  timerSwitch.addEventListener("click", function() {
    clearInterval(timerId);
    timerId = null;
    isBreak = !isBreak;
    timeLeft = isBreak ? 5 * 60 : 25 * 60;
    timerMode.textContent = isBreak ? "休憩タイマー（5分）" : "集中タイマー（25分）";
    timerSwitch.textContent = isBreak ? "25分集中に切替" : "5分休憩に切替";
    timerStart.textContent = "開始";
    updateTimerDisplay();
  });

  // ヘルパー
  function formatDate(date) {
    return date.getFullYear() + "-" +
      String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");
  }
  function getToday() { return formatDate(new Date()); }
  function getDateDifference(dateString) {
    const today = new Date(getToday() + "T00:00:00");
    const target = new Date(dateString + "T00:00:00");
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  }
  function getNextRepeatDate(dateString, repeat) {
    const base = dateString ? new Date(dateString + "T00:00:00") : new Date(getToday() + "T00:00:00");
    if (repeat === "daily") base.setDate(base.getDate() + 1);
    if (repeat === "weekly") base.setDate(base.getDate() + 7);
    if (repeat === "monthly") base.setMonth(base.getMonth() + 1);
    return formatDate(base);
  }
  function getRepeatLabel(r) {
    if (r === "daily") return "毎日";
    if (r === "weekly") return "毎週";
    if (r === "monthly") return "毎月";
    return "";
  }
  function getPriorityName(p) { return p === "high" ? "高" : p === "low" ? "低" : "中"; }
  function getPriorityRank(p) { return p === "high" ? 3 : p === "medium" ? 2 : 1; }

  // 保存・読み込み
  function loadData() {
    try {
      const saved = localStorage.getItem("myTaskManager");
      if (saved) {
        const data = JSON.parse(saved);
        if (Array.isArray(data)) {
          todos = data.filter(function(t) { return t && typeof t.text === "string"; }).map(function(t) {
            return {
              text: t.text,
              completed: Boolean(t.completed),
              deadline: typeof t.deadline === "string" ? t.deadline : "",
              priority: ["high", "medium", "low"].includes(t.priority) ? t.priority : "medium",
              category: typeof t.category === "string" ? t.category : "その他",
              repeat: ["none", "daily", "weekly", "monthly"].includes(t.repeat) ? t.repeat : "none",
              pinned: Boolean(t.pinned),
              memo: typeof t.memo === "string" ? t.memo : "",
              subtasks: Array.isArray(t.subtasks) ? t.subtasks : []
            };
          });
        }
      }
      const savedHistory = localStorage.getItem("myTaskManagerHistory");
      if (savedHistory) {
        const hData = JSON.parse(savedHistory);
        if (Array.isArray(hData)) history = hData;
      }
    } catch (e) {
      todos = [];
      history = [];
    }
  }

  function saveData() {
    try {
      localStorage.setItem("myTaskManager", JSON.stringify(todos));
      localStorage.setItem("myTaskManagerHistory", JSON.stringify(history));
    } catch (e) {}
  }

  // 追加・編集・削除
  function addTodo() {
    const text = todoInput.value.trim();
    if (!text) { todoInput.focus(); return; }

    todos.push({
      text: text,
      completed: false,
      deadline: deadlineInput.value,
      priority: priorityInput.value,
      category: categoryInput.value,
      repeat: repeatInput.value,
      pinned: false,
      memo: memoInput.value.trim(),
      subtasks: []
    });

    saveData();
    resetForm();
    renderAll();
    showToast("タスクを追加しました");
    switchTab("list");
  }

  function resetForm() {
    editingIndex = null;
    todoInput.value = "";
    deadlineInput.value = "";
    priorityInput.value = "medium";
    categoryInput.value = "その他";
    repeatInput.value = "none";
    memoInput.value = "";
    formTitle.textContent = "タスクを追加";
    addButton.hidden = false;
    saveButton.hidden = true;
    cancelButton.style.display = "none";
  }

  function editTodo(index) {
    const t = todos[index];
    todoInput.value = t.text;
    deadlineInput.value = t.deadline || "";
    priorityInput.value = t.priority || "medium";
    categoryInput.value = t.category || "その他";
    repeatInput.value = t.repeat || "none";
    memoInput.value = t.memo || "";
    editingIndex = index;
    formTitle.textContent = "タスクを編集";
    addButton.hidden = true;
    saveButton.hidden = false;
    cancelButton.style.display = "inline-block";
    switchTab("add");
    todoInput.focus();
  }

  function saveEdit() {
    const text = todoInput.value.trim();
    if (!text) { todoInput.focus(); return; }
    if (editingIndex === null || !todos[editingIndex]) { resetForm(); return; }

    const t = todos[editingIndex];
    t.text = text;
    t.deadline = deadlineInput.value;
    t.priority = priorityInput.value;
    t.category = categoryInput.value;
    t.repeat = repeatInput.value;
    t.memo = memoInput.value.trim();
    saveData();
    resetForm();
    renderAll();
    showToast("変更を保存しました");
    switchTab("list");
  }

  function deleteTodo(index, li) {
    if (li.classList.contains("deleting")) return;
    const backup = JSON.parse(JSON.stringify(todos));
    const target = todos[index];
    li.classList.add("deleting");
    setTimeout(function() {
      const idx = todos.indexOf(target);
      if (idx !== -1) todos.splice(idx, 1);
      if (editingIndex === idx) resetForm();
      saveData();
      renderAll();
      showToast("タスクを削除しました", function() {
        todos = backup;
        saveData();
        renderAll();
      });
    }, 450);
  }

  function getDeadlineStatus(todo) {
    if (!todo.deadline) return "none";
    const d = getDateDifference(todo.deadline);
    return d < 0 ? "urgent" : d <= 3 ? "soon" : "normal";
  }

  function getDeadlineText(todo) {
    if (!todo.deadline) return "期限なし";
    const d = getDateDifference(todo.deadline);
    if (d < 0) return "期限切れ：" + todo.deadline;
    if (d === 0) return "今日が期限！";
    if (d <= 3) return "あと " + d + " 日！";
    return "期限：" + todo.deadline;
  }

  function renderProgressAndChart() {
    const total = todos.length;
    const completed = todos.filter(function(t) { return t.completed; }).length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    progressText.textContent = "達成率：" + completed + " / " + total + " 件完了";
    progressPercent.textContent = pct + "%";
    progressFill.style.width = pct + "%";

    const active = todos.filter(function(t) { return !t.completed; });
    const h = active.filter(function(t) { return t.priority === "high"; }).length;
    const m = active.filter(function(t) { return t.priority === "medium"; }).length;
    const l = active.filter(function(t) { return t.priority === "low"; }).length;
    const sum = active.length || 1;
    barHigh.style.width = (active.length ? (h / sum) * 100 : 0) + "%";
    barMedium.style.width = (active.length ? (m / sum) * 100 : 0) + "%";
    barLow.style.width = (active.length ? (l / sum) * 100 : 0) + "%";
    chartLegend.innerHTML = "<span>高: " + h + "</span><span>中: " + m + "</span><span>低: " + l + "</span>";
  }

  function renderHistory() {
    const weekCount = history.filter(function(h) {
      return h.date && getDateDifference(h.date) >= -6;
    }).length;
    historySummary.textContent = "過去7日間の完了：" + weekCount + "件";

    historyList.innerHTML = "";
    if (history.length === 0) {
      const li = document.createElement("li");
      li.className = "history-item";
      li.style.color = "var(--text-muted)";
      li.textContent = "まだ完了履歴がありません。";
      historyList.appendChild(li);
      return;
    }

    history.slice(0, 30).forEach(function(h) {
      const li = document.createElement("li");
      li.className = "history-item";
      const title = document.createElement("span");
      title.textContent = "✓ " + h.text;
      const date = document.createElement("span");
      date.className = "history-date";
      date.textContent = h.date;
      li.appendChild(title);
      li.appendChild(date);
      historyList.appendChild(li);
    });
  }

  function renderTodos() {
    todoList.innerHTML = "";
    todoList.classList.toggle("board-view", isBoardView);

    let display = todos.map(function(todo, index) { return { todo: todo, index: index }; });

    if (selectedDate !== null) {
      display = display.filter(function(item) { return item.todo.deadline === selectedDate; });
      filterInfo.textContent = selectedDate + " のタスクを表示中";
      filterInfo.hidden = false;
    } else {
      filterInfo.hidden = true;
    }

    if (currentCategoryFilter !== "all") {
      display = display.filter(function(i) { return (i.todo.category || "その他") === currentCategoryFilter; });
    }

    if (currentFilter === "pinned") display = display.filter(function(i) { return i.todo.pinned && !i.todo.completed; });
    if (currentFilter === "active") display = display.filter(function(i) { return !i.todo.completed; });
    if (currentFilter === "completed") display = display.filter(function(i) { return i.todo.completed; });
    if (currentFilter === "high") display = display.filter(function(i) { return i.todo.priority === "high"; });

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      display = display.filter(function(i) {
        return i.todo.text.toLowerCase().includes(q) || (i.todo.memo || "").toLowerCase().includes(q);
      });
    }

    // ★ピン留めは常に上、そのあと選択中の並び替え
    display.sort(function(a, b) {
      const pinDiff = (b.todo.pinned ? 1 : 0) - (a.todo.pinned ? 1 : 0);
      if (pinDiff !== 0) return pinDiff;
      if (currentSort === "deadline") {
        if (!a.todo.deadline && !b.todo.deadline) return 0;
        if (!a.todo.deadline) return 1;
        if (!b.todo.deadline) return -1;
        return a.todo.deadline.localeCompare(b.todo.deadline);
      }
      if (currentSort === "priority") {
        return getPriorityRank(b.todo.priority) - getPriorityRank(a.todo.priority);
      }
      return 0;
    });

    emptyMessage.hidden = display.length > 0;
    if (display.length === 0) {
      emptyMessage.textContent = todos.length === 0
        ? "まだタスクがありません。「追加・サンプル」タブから追加しましょう。"
        : "条件に一致するタスクがありません。";
    }

    display.forEach(function(item) {
      const todo = item.todo;
      const index = item.index;
      const status = getDeadlineStatus(todo);

      const li = document.createElement("li");
      li.className = "todo-item priority-" + (todo.priority || "medium");
      if (todo.completed) li.classList.add("completed");

      if (currentSort === "default") {
        li.draggable = true;
        li.addEventListener("dragstart", function() { draggedIndex = index; li.classList.add("dragging"); });
        li.addEventListener("dragend", function() { draggedIndex = null; li.classList.remove("dragging"); });
        li.addEventListener("dragover", function(e) { e.preventDefault(); });
        li.addEventListener("drop", function(e) {
          e.preventDefault();
          if (draggedIndex === null || draggedIndex === index) return;
          const moved = todos.splice(draggedIndex, 1)[0];
          todos.splice(index, 0, moved);
          saveData();
          renderAll();
        });
      }

      const row = document.createElement("div");
      row.className = "todo-main-row";

      if (currentSort === "default") {
        const handle = document.createElement("span");
        handle.className = "drag-handle";
        handle.textContent = "⋮⋮";
        row.appendChild(handle);
      }

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = todo.completed;
      cb.addEventListener("change", function() {
        const prevTodos = JSON.parse(JSON.stringify(todos));
        const prevHistory = JSON.parse(JSON.stringify(history));
        todos[index].completed = cb.checked;

        if (cb.checked) {
          history.unshift({ text: todo.text, date: getToday() });
          if (todo.repeat && todo.repeat !== "none") {
            const nextDate = getNextRepeatDate(todo.deadline, todo.repeat);
            todos.push({
              text: todo.text,
              completed: false,
              deadline: nextDate,
              priority: todo.priority,
              category: todo.category,
              repeat: todo.repeat,
              pinned: todo.pinned,
              memo: todo.memo,
              subtasks: (todo.subtasks || []).map(function(s) { return { text: s.text, done: false }; })
            });
          }
        }
        saveData();
        renderAll();
        showToast(cb.checked ? "完了にしました！" : "未完了に戻しました", function() {
          todos = prevTodos;
          history = prevHistory;
          saveData();
          renderAll();
        });
      });

      const starBtn = document.createElement("button");
      starBtn.type = "button";
      starBtn.className = "star-btn" + (todo.pinned ? " pinned" : "");
      starBtn.textContent = "★";
      starBtn.title = "今日やるリストに固定";
      starBtn.addEventListener("click", function() {
        todos[index].pinned = !todos[index].pinned;
        saveData();
        renderTodos();
      });

      const content = document.createElement("div");
      content.className = "todo-content";

      const textEl = document.createElement("div");
      textEl.className = "todo-text";
      textEl.textContent = todo.text;

      const meta = document.createElement("div");
      meta.className = "meta-row";

      const dl = document.createElement("span");
      dl.className = "deadline " + (todo.completed ? "normal" : status);
      dl.textContent = todo.completed ? "完了済み" : getDeadlineText(todo);

      const pr = document.createElement("span");
      pr.className = "badge " + todo.priority;
      pr.textContent = "優先度：" + getPriorityName(todo.priority);

      const cat = document.createElement("span");
      cat.className = "badge category";
      cat.textContent = todo.category || "その他";

      meta.appendChild(dl);
      meta.appendChild(pr);
      meta.appendChild(cat);

      if (todo.repeat && todo.repeat !== "none") {
        const rep = document.createElement("span");
        rep.className = "badge repeat";
        rep.textContent = "↻ " + getRepeatLabel(todo.repeat);
        meta.appendChild(rep);
      }

      if (todo.subtasks && todo.subtasks.length > 0) {
        const doneSub = todo.subtasks.filter(function(s) { return s.done; }).length;
        const subBadge = document.createElement("span");
        subBadge.className = "deadline";
        subBadge.textContent = "手順 " + doneSub + "/" + todo.subtasks.length;
        meta.appendChild(subBadge);
      }

      content.appendChild(textEl);
      content.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const detailBtn = document.createElement("button");
      detailBtn.type = "button";
      detailBtn.className = "btn btn-secondary";
      detailBtn.textContent = openDetails.has(index) ? "閉じる" : "詳細";
      detailBtn.addEventListener("click", function() {
        if (openDetails.has(index)) openDetails.delete(index);
        else openDetails.add(index);
        renderTodos();
      });

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-edit";
      editBtn.textContent = "編集";
      editBtn.addEventListener("click", function() { editTodo(index); });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger";
      delBtn.textContent = "削除";
      delBtn.addEventListener("click", function() { deleteTodo(index, li); });

      actions.appendChild(detailBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      row.appendChild(cb);
      row.appendChild(starBtn);
      row.appendChild(content);
      row.appendChild(actions);
      li.appendChild(row);

      if (openDetails.has(index)) {
        const details = document.createElement("div");
        details.className = "todo-details";

        if (todo.memo) {
          const memoEl = document.createElement("div");
          memoEl.className = "todo-memo";
          memoEl.textContent = todo.memo;
          details.appendChild(memoEl);
        }

        const subList = document.createElement("ul");
        subList.className = "subtask-list";
        (todo.subtasks || []).forEach(function(sub, sIdx) {
          const sli = document.createElement("li");
          sli.className = "subtask-item" + (sub.done ? " done" : "");

          const scb = document.createElement("input");
          scb.type = "checkbox";
          scb.checked = sub.done;
          scb.addEventListener("change", function() {
            todos[index].subtasks[sIdx].done = scb.checked;
            saveData();
            renderTodos();
          });

          const stxt = document.createElement("span");
          stxt.textContent = sub.text;

          const sdel = document.createElement("button");
          sdel.type = "button";
          sdel.className = "subtask-del";
          sdel.textContent = "×";
          sdel.addEventListener("click", function() {
            todos[index].subtasks.splice(sIdx, 1);
            saveData();
            renderTodos();
          });

          sli.appendChild(scb);
          sli.appendChild(stxt);
          sli.appendChild(sdel);
          subList.appendChild(sli);
        });
        details.appendChild(subList);

        const addRow = document.createElement("div");
        addRow.className = "subtask-add-row";
        const sInput = document.createElement("input");
        sInput.type = "text";
        sInput.placeholder = "小さな手順（サブタスク）を追加...";
        const sBtn = document.createElement("button");
        sBtn.type = "button";
        sBtn.className = "btn btn-primary";
        sBtn.textContent = "追加";
        function addSub() {
          const val = sInput.value.trim();
          if (!val) return;
          if (!todos[index].subtasks) todos[index].subtasks = [];
          todos[index].subtasks.push({ text: val, done: false });
          saveData();
          renderTodos();
        }
        sBtn.addEventListener("click", addSub);
        sInput.addEventListener("keydown", function(e) { if (e.key === "Enter") addSub(); });

        addRow.appendChild(sInput);
        addRow.appendChild(sBtn);
        details.appendChild(addRow);

        li.appendChild(details);
      }

      todoList.appendChild(li);
    });

    const rem = todos.filter(function(t) { return !t.completed; }).length;
    countArea.hidden = todos.length === 0;
    remainingCount.textContent = rem;
    totalCount.textContent = todos.length;
  }

  function renderCalendar() {
    calendar.innerHTML = "";
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    monthTitle.textContent = year + "年 " + (month + 1) + "月";

    ["月", "火", "水", "木", "金", "土", "日"].forEach(function(d) {
      const div = document.createElement("div");
      div.className = "weekday";
      div.textContent = d;
      calendar.appendChild(div);
    });

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = (firstDay.getDay() + 6) % 7;
    const today = getToday();

    for (let i = 0; i < startDay; i++) {
      calendar.appendChild(document.createElement("div"));
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      const dateStr = formatDate(new Date(year, month, day));
      const dayTodos = todos.filter(function(t) { return t.deadline === dateStr; });

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "calendar-day";
      if (dateStr === today) btn.classList.add("today");
      if (dateStr === selectedDate) btn.classList.add("selected");

      const num = document.createElement("span");
      num.className = "day-number";
      num.textContent = day;
      btn.appendChild(num);

      if (dayTodos.length > 0) {
        const mark = document.createElement("span");
        mark.className = "task-mark";
        if (dayTodos.some(function(t) { return !t.completed && getDeadlineStatus(t) === "urgent"; })) {
          mark.style.background = "#dc514b";
        } else if (dayTodos.some(function(t) { return !t.completed && getDeadlineStatus(t) === "soon"; })) {
          mark.style.background = "#ed9b32";
        }
        btn.appendChild(mark);

        const cnt = document.createElement("span");
        cnt.className = "task-number";
        cnt.textContent = dayTodos.length + "件";
        btn.appendChild(cnt);
      }

      btn.addEventListener("click", function() {
        selectedDate = selectedDate === dateStr ? null : dateStr;
        renderAll();
        if (selectedDate !== null) switchTab("list");
      });
      calendar.appendChild(btn);
    }
  }

  function updateSampleCount() {
    const checked = sampleList.querySelectorAll('input[type="checkbox"]:checked');
    sampleCount.textContent = checked.length + "件選択中";
  }

  function addSampleTodos() {
    const checked = sampleList.querySelectorAll('input[type="checkbox"]:checked');
    if (checked.length === 0) { alert("追加したいサンプルを選択してください。"); return; }

    let added = 0;
    checked.forEach(function(cb) {
      if (todos.some(function(t) { return t.text === cb.value; })) return;
      const item = cb.closest(".sample-item");
      todos.push({
        text: cb.value,
        completed: false,
        deadline: item.querySelector(".sample-deadline").value,
        priority: item.querySelector(".sample-priority").value,
        category: cb.dataset.category || "その他",
        repeat: "none",
        pinned: false,
        memo: "",
        subtasks: []
      });
      added++;
    });

    clearSampleSelection();
    saveData();
    renderAll();
    showToast(added + "件のサンプルタスクを追加しました");
    switchTab("list");
  }

  function clearSampleSelection() {
    sampleList.querySelectorAll(".sample-item").forEach(function(item) {
      item.querySelector('input[type="checkbox"]').checked = false;
      item.querySelector(".sample-deadline").value = "";
      item.querySelector(".sample-priority").value = "medium";
    });
    updateSampleCount();
  }

  exportButton.addEventListener("click", function() {
    const payload = { todos: todos, history: history };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-tasks-backup-" + getToday() + ".json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("バックアップファイルを保存しました");
  });

  importButton.addEventListener("click", function() { importFile.click(); });
  importFile.addEventListener("change", function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
      try {
        const data = JSON.parse(ev.target.result);
        if (Array.isArray(data)) {
          todos = data;
        } else if (data && Array.isArray(data.todos)) {
          todos = data.todos;
          if (Array.isArray(data.history)) history = data.history;
        } else {
          throw new Error("Invalid format");
        }
        saveData();
        renderAll();
        showToast("データを復元しました");
      } catch (err) {
        alert("ファイルの読み込みに失敗しました。正しいJSONファイルを選んでください。");
      }
    };
    reader.readAsText(file);
    importFile.value = "";
  });

  function renderAll() {
    renderProgressAndChart();
    renderTodos();
    renderCalendar();
    renderHistory();
  }

  addButton.addEventListener("click", addTodo);
  todoInput.addEventListener("keydown", function(e) {
    if (e.key === "Enter") { editingIndex !== null ? saveEdit() : addTodo(); }
  });
  saveButton.addEventListener("click", saveEdit);
  cancelButton.addEventListener("click", resetForm);

  sampleList.addEventListener("change", updateSampleCount);
  sampleButton.addEventListener("click", addSampleTodos);
  clearSampleButton.addEventListener("click", clearSampleSelection);

  searchInput.addEventListener("input", function() {
    searchQuery = searchInput.value.trim();
    renderTodos();
  });
  categoryFilter.addEventListener("change", function() {
    currentCategoryFilter = categoryFilter.value;
    renderTodos();
  });
  sortSelect.addEventListener("change", function() {
    currentSort = sortSelect.value;
    renderTodos();
  });
  filterTabs.addEventListener("click", function(e) {
    const tab = e.target.closest(".filter-tab");
    if (!tab) return;
    currentFilter = tab.dataset.filter;
    filterTabs.querySelectorAll(".filter-tab").forEach(function(t) { t.classList.remove("active"); });
    tab.classList.add("active");
    renderTodos();
  });

  viewToggleButton.addEventListener("click", function() {
    isBoardView = !isBoardView;
    viewToggleButton.textContent = isBoardView ? "リスト表示" : "ボード表示";
    renderTodos();
  });

  clearCompletedButton.addEventListener("click", function() {
    const count = todos.filter(function(t) { return t.completed; }).length;
    if (count === 0) { alert("完了済みのタスクがありません。"); return; }
    const backup = JSON.parse(JSON.stringify(todos));
    todos = todos.filter(function(t) { return !t.completed; });
    saveData();
    renderAll();
    showToast("完了済みタスクを削除しました", function() {
      todos = backup;
      saveData();
      renderAll();
    });
  });

  clearHistoryButton.addEventListener("click", function() {
    if (history.length === 0) return;
    if (!confirm("完了履歴をすべて削除しますか？")) return;
    history = [];
    saveData();
    renderHistory();
    showToast("完了履歴をクリアしました");
  });

  showAllButton.addEventListener("click", function() {
    selectedDate = null;
    searchQuery = "";
    searchInput.value = "";
    currentFilter = "all";
    currentCategoryFilter = "all";
    categoryFilter.value = "all";
    currentSort = "default";
    sortSelect.value = "default";
    filterTabs.querySelectorAll(".filter-tab").forEach(function(t) {
      t.classList.toggle("active", t.dataset.filter === "all");
    });
    renderAll();
  });

  document.getElementById("prevMonth").addEventListener("click", function() {
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  document.getElementById("nextMonth").addEventListener("click", function() {
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
    renderCalendar();
  });

  loadAppearance();
  loadData();
  updateSampleCount();
  renderAll();

  const urgentCount = todos.filter(function(t) {
    return !t.completed && t.deadline && getDateDifference(t.deadline) <= 0;
  }).length;
  if (urgentCount > 0) {
    showToast("今日が期限、または期限切れのタスクが " + urgentCount + " 件あります！");
  }
});
