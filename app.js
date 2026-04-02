const KEY = "task_bubbles_v9";

let today = load("today");
let later = load("later");
let completed = load("completed");

let activeTab = "today";
let completedOpen = false;

/* Smart capitalization */
function smartCap(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/* Live auto-capitalize */
const inputEl = document.getElementById("new-task-text");
inputEl.addEventListener("input", () => {
  const v = inputEl.value;
  if (v.length > 0) inputEl.value = smartCap(v);
});

/* Load + Save */
function load(type) {
  try {
    return JSON.parse(localStorage.getItem(KEY + "_" + type)) || [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(KEY + "_today", JSON.stringify(today));
  localStorage.setItem(KEY + "_later", JSON.stringify(later));
  localStorage.setItem(KEY + "_completed", JSON.stringify(completed));
}

/* Add Task */
function addTask(text, recurring) {
  const cleaned = smartCap(text.trim());
  if (!cleaned) return;

  const list = activeTab === "today" ? today : later;
  list.push({
    id: Date.now(),
    text: cleaned,
    recurring: recurring,
  });

  save();
  render();

  inputEl.focus();
}

/* Mark Complete */
function markDone(task, listName) {
  const list = listName === "today" ? today : later;
  const bubble = document.querySelector(`[data-id="${task.id}"]`);
  if (!bubble) return;

  bubble.classList.add("flash-complete");

  setTimeout(() => {
    bubble.classList.add("shrinking");

    setTimeout(() => {
      const idx = list.findIndex((t) => t.id === task.id);
      if (idx !== -1) list.splice(idx, 1);

      completed.push({ text: task.text });
      save();
      render();

      if (task.recurring) {
        setTimeout(() => {
          today.push({
            id: Date.now(),
            text: task.text,
            recurring: true,
          });
          save();
          render(true);
        }, 600);
      }
    }, 200);
  }, 80);
}

/* Move Task */
function moveTask(task, from, to) {
  const fromList = from === "today" ? today : later;
  const toList = to === "today" ? today : later;

  const idx = fromList.findIndex((t) => t.id === task.id);
  if (idx !== -1) {
    fromList.splice(idx, 1);
    toList.push(task);
  }
  save();
  render();
}

/* Render */
function render(recurringNew = false) {
  const todayListEl = document.getElementById("today-list");
  const laterListEl = document.getElementById("later-list");
  const completedListEl = document.getElementById("completed-list");
  const completedHeaderEl = document.getElementById("completed-header");

  todayListEl.innerHTML = "";
  laterListEl.innerHTML = "";
  completedListEl.innerHTML = "";

  renderList(today, todayListEl, "today", recurringNew);
  renderList(later, laterListEl, "later");

  if (today.length === 0 && activeTab === "today") {
    todayListEl.innerHTML = `<div class="empty-state">Nothing here yet.</div>`;
  }
  if (later.length === 0 && activeTab === "later") {
    laterListEl.innerHTML = `<div class="empty-state">Nothing here yet.</div>`;
  }

  completed.forEach((item, index) => {
    const line = document.createElement("div");
    line.className = "completed-item";

    const text = document.createElement("span");
    text.textContent = item.text;

    const hint = document.createElement("span");
    hint.textContent = " (tap to restore)";
    hint.style.opacity = "0.5";
    hint.style.fontSize = "0.75rem";

    line.appendChild(text);
    line.appendChild(hint);

    line.addEventListener("click", () => {
      completed.splice(index, 1);
      today.push({
        id: Date.now(),
        text: item.text,
        recurring: false
      });
      save();
      render();
    });

    completedListEl.appendChild(line);
  });

  if (completed.length > 0) {
    const clearBtn = document.createElement("button");
    clearBtn.id = "clear-completed-btn";
    clearBtn.textContent = "Clear Completed";
    clearBtn.addEventListener("click", () => {
      completed = [];
      save();
      render();
    });
    completedListEl.appendChild(clearBtn);
  }

  completedListEl.style.display = completedOpen ? "block" : "none";
  completedHeaderEl.textContent =
    (completedOpen ? "▼" : "▶") + ` Completed (${completed.length})`;
}

/* Render a list */
function renderList(list, container, listName, recurringNew = false) {
  list.forEach((task, index) => {
    const bubble = document.createElement("div");
    bubble.className = "task-bubble";
    bubble.dataset.id = task.id;

    if (recurringNew && index === list.length - 1 && listName === "today") {
      bubble.classList.add("recurring-new");
    }

    const dragHandle = document.createElement("div");
    dragHandle.className = "drag-handle";
    dragHandle.textContent = "≡";

    const main = document.createElement("div");
    main.className = "task-main";

    const textSpan = document.createElement("div");
    textSpan.className = "task-text";
    textSpan.textContent = task.text;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const completeBtn = document.createElement("button");
    completeBtn.className = "pill-btn primary";
    completeBtn.textContent = "Complete";
    completeBtn.addEventListener("click", () => markDone(task, listName));

    const editBtn = document.createElement("button");
    editBtn.className = "pill-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => enterEditMode(task, listName));

    actions.appendChild(completeBtn);
    actions.appendChild(editBtn);

    main.appendChild(textSpan);

    bubble.appendChild(dragHandle);
    bubble.appendChild(main);
    bubble.appendChild(actions);

    /* FIXED: Tap-to-edit guard + stop bubbling */
    bubble.addEventListener("click", (e) => {
      if (bubble.classList.contains("editing")) return;
      if (e.target === completeBtn || e.target === editBtn || e.target === dragHandle) return;
      enterEditMode(task, listName);
    });

    container.appendChild(bubble);
  });
}

/* Edit Mode */
function enterEditMode(task, listName) {
  const bubble = document.querySelector(`[data-id="${task.id}"]`);
  if (!bubble) return;

  bubble.classList.add("editing");

  const main = bubble.querySelector(".task-main");
  const actions = bubble.querySelector(".task-actions");

  main.innerHTML = "";
  actions.innerHTML = "";

  const input = document.createElement("input");
  input.type = "text";
  input.value = task.text;
  input.className = "task-text-input";

  const recLabel = document.createElement("label");
  recLabel.style.fontSize = "0.75rem";
  recLabel.style.display = "flex";
  recLabel.style.alignItems = "center";
  recLabel.style.gap = "4px";

  const recCheck = document.createElement("input");
  recCheck.type = "checkbox";
  recCheck.checked = task.recurring;
  recCheck.style.accentColor = "#4f46e5";

  recLabel.appendChild(recCheck);
  recLabel.appendChild(document.createTextNode("Recurring"));

  const moveBtn = document.createElement("button");
  moveBtn.className = "pill-btn";
  if (listName === "today") {
    moveBtn.textContent = "Move to Later";
    moveBtn.addEventListener("click", () => moveTask(task, "today", "later"));
  } else {
    moveBtn.textContent = "Move to Today";
    moveBtn.addEventListener("click", () => moveTask(task, "later", "today"));
  }

  const saveBtn = document.createElement("button");
  saveBtn.className = "pill-btn primary";
  saveBtn.textContent = "Save";
  saveBtn.addEventListener("click", (e) => {
    e.stopPropagation(); // prevent re-trigger
    const cleaned = smartCap(input.value.trim());
    if (cleaned) task.text = cleaned;
    task.recurring = recCheck.checked;
    bubble.classList.remove("editing");
    save();
    render();
  });

  main.appendChild(input);
  actions.appendChild(recLabel);
  actions.appendChild(moveBtn);
  actions.appendChild(saveBtn);
}

/* Completed toggle */
document.getElementById("completed-header").addEventListener("click", () => {
  completedOpen = !completedOpen;
  render();
});

/* Add Task */
document.getElementById("add-task-btn").addEventListener("click", () => {
  addTask(
    document.getElementById("new-task-text").value,
    document.getElementById("recurring-checkbox").checked
  );
  document.getElementById("new-task-text").value = "";
  document.getElementById("recurring-checkbox").checked = false;
});

document.getElementById("new-task-text").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    addTask(
      document.getElementById("new-task-text").value,
      document.getElementById("recurring-checkbox").checked
    );
    document.getElementById("new-task-text").value = "";
    document.getElementById("recurring-checkbox").checked = false;
  }
});

/* Tabs */
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) =>
      t.classList.remove("active")
    );
    tab.classList.add("active");

    activeTab = tab.dataset.tab;

    const todayListEl = document.getElementById("today-list");
    const laterListEl = document.getElementById("later-list");

    if (activeTab === "today") {
      todayListEl.classList.remove("hidden");
      laterListEl.classList.add("hidden");
    } else {
      laterListEl.classList.remove("hidden");
      todayListEl.classList.add("hidden");
    }
  });
});

/* Smooth mobile drag */
new Sortable(document.getElementById("today-list"), {
  animation: 120,
  handle: ".drag-handle",
  forceFallback: true,
  fallbackTolerance: 5,
  fallbackOffset: { x: 0, y: 0 },
  ghostClass: "drag-ghost",
  onEnd: () => {
    const newOrder = [];
    document
      .querySelectorAll("#today-list .task-bubble")
      .forEach((el) => {
        const id = Number(el.dataset.id);
        const t = today.find((x) => x.id === id);
        if (t) newOrder.push(t);
      });
    today = newOrder;
    save();
  },
});

new Sortable(document.getElementById("later-list"), {
  animation: 120,
  handle: ".drag-handle",
  forceFallback: true,
  fallbackTolerance: 5,
  fallbackOffset: { x: 0, y: 0 },
  ghostClass: "drag-ghost",
  onEnd: () => {
    const newOrder = [];
    document
      .querySelectorAll("#later-list .task-bubble")
      .forEach((el) => {
        const id = Number(el.dataset.id);
        const t = later.find((x) => x.id === id);
        if (t) newOrder.push(t);
      });
    later = newOrder;
    save();
  },
});

render();