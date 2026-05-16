/**
 * =====================================================
 *  today. — Mindful Todo App
 *  script.js — All application logic in vanilla JS ES6
 * =====================================================
 *
 *  Features:
 *   - Full CRUD (Create / Read / Update / Delete)
 *   - localStorage persistence
 *   - Priority levels (High / Medium / Low)
 *   - Deadlines with overdue detection
 *   - Task repetition (Daily / Weekly / Monthly / Custom)
 *   - Emoji picker for tasks
 *   - Filter tabs (All / Active / Done)
 *   - Real-time search
 *   - Progress tracker + animated bar
 *   - Browser notifications for deadlines
 *   - Toast messages for all actions
 *   - Confirm-before-delete modal
 *   - Keyboard accessibility
 *
 *  Structure:
 *   1. State & Constants
 *   2. Utility helpers
 *   3. Emoji picker
 *   4. Render / Display
 *   5. CRUD operations
 *   6. Filters & Search
 *   7. Progress tracker
 *   8. Notifications
 *   9. LocalStorage
 *  10. Event listeners
 *  11. Init
 */

/* ════════════════════════════════════════════════════
   1. STATE & CONSTANTS
════════════════════════════════════════════════════ */

/** All tasks stored in memory (mirrors localStorage) */
let tasks = [];

/** Current filter: 'all' | 'active' | 'completed' */
let currentFilter = 'all';

/** Current search query string */
let searchQuery = '';

/** ID of the task pending deletion */
let pendingDeleteId = null;

/** ID of the task currently being edited */
let editingTaskId = null;

/** Emoji chosen in the add-form */
let selectedEmoji = '✨';

/** Emoji chosen in the edit-modal */
let editSelectedEmoji = '✨';

/** LocalStorage key */
const STORAGE_KEY = 'today_tasks_v2';

/** Notification check interval (every 60 s) */
const NOTIFY_INTERVAL_MS = 60_000;

/** Emojis available in the picker */
const EMOJI_LIST = [
  '✨','📚','💼','🏃','🎯','🛒','💡','🎨',
  '🎵','🏋️','🍎','☕','🌿','🌙','⭐','🔥',
  '💪','🧘','📝','📅','💰','🏠','✈️','🎂',
  '🤝','📞','💻','🎮','📸','🚗','🐾','❤️',
];

/* ════════════════════════════════════════════════════
   2. UTILITY HELPERS
════════════════════════════════════════════════════ */

/** Generate a unique ID using timestamp + random */
const generateId = () => `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/** Format a datetime string for display (e.g. "Mon 14 Jan, 3:30 PM") */
function formatDeadline(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

/** Returns true if the deadline has passed and task isn't complete */
function isOverdue(task) {
  if (!task.deadline || task.completed) return false;
  return new Date(task.deadline) < new Date();
}

/** Show the human-readable date in the header */
function renderDateDisplay() {
  const el = document.getElementById('dateDisplay');
  const now = new Date();
  el.textContent = now.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });
}

/* ════════════════════════════════════════════════════
   3. EMOJI PICKER
════════════════════════════════════════════════════ */

/** Build an emoji grid inside a given container element */
function buildEmojiGrid(gridEl, onPick) {
  gridEl.innerHTML = '';
  EMOJI_LIST.forEach(emoji => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = emoji;
    btn.setAttribute('aria-label', `Emoji: ${emoji}`);
    btn.addEventListener('click', () => onPick(emoji));
    gridEl.appendChild(btn);
  });
}

/** Toggle emoji picker visibility */
function toggleEmojiPicker(pickerId, show) {
  const picker = document.getElementById(pickerId);
  if (show === undefined) {
    picker.hidden = !picker.hidden;
  } else {
    picker.hidden = !show;
  }
}

/** Close all emoji pickers */
function closeAllEmojiPickers() {
  document.getElementById('emojiPicker').hidden = true;
  document.getElementById('editEmojiPicker').hidden = true;
}

/* ════════════════════════════════════════════════════
   4. RENDER / DISPLAY
════════════════════════════════════════════════════ */

/**
 * Main render function.
 * Filters and searches tasks, then builds the task list DOM.
 */
function renderTasks() {
  const list = document.getElementById('taskList');
  const emptyState = document.getElementById('emptyState');
  list.innerHTML = '';

  // Apply filter + search
  const filtered = filterTasks(tasks, currentFilter, searchQuery);

  if (filtered.length === 0) {
    emptyState.hidden = false;
  } else {
    emptyState.hidden = true;
    filtered.forEach(task => {
      list.appendChild(buildTaskCard(task));
    });
  }

  updateProgress();
}

/**
 * Build a single task card DOM element.
 * @param {Object} task
 * @returns {HTMLElement}
 */
function buildTaskCard(task) {
  const li = document.createElement('li');
  li.className = `task-card${task.completed ? ' completed' : ''}${isOverdue(task) ? ' overdue' : ''}`;
  li.setAttribute('data-id', task.id);
  li.setAttribute('data-priority', task.priority);
  li.setAttribute('role', 'listitem');

  // Checkbox
  const check = document.createElement('button');
  check.className = `task-check${task.completed ? ' checked' : ''}`;
  check.setAttribute('aria-label', task.completed ? 'Mark incomplete' : 'Mark complete');
  check.setAttribute('aria-pressed', task.completed ? 'true' : 'false');
  check.addEventListener('click', () => toggleComplete(task.id));

  // Body
  const body = document.createElement('div');
  body.className = 'task-body';

  // Header (emoji + title)
  const header = document.createElement('div');
  header.className = 'task-header';

  const emojiSpan = document.createElement('span');
  emojiSpan.className = 'task-emoji';
  emojiSpan.textContent = task.emoji || '✨';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'task-title-text';
  titleSpan.textContent = task.title;

  header.appendChild(emojiSpan);
  header.appendChild(titleSpan);

  // Description (optional)
  if (task.description) {
    const desc = document.createElement('p');
    desc.className = 'task-desc-text';
    desc.textContent = task.description;
    body.appendChild(header);
    body.appendChild(desc);
  } else {
    body.appendChild(header);
  }

  // Meta row (priority badge, deadline, repeat)
  const meta = document.createElement('div');
  meta.className = 'task-meta';

  // Priority badge
  const badge = document.createElement('span');
  badge.className = `task-badge badge-${task.priority}`;
  badge.textContent = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
  meta.appendChild(badge);

  // Deadline
  if (task.deadline) {
    const dl = document.createElement('span');
    dl.className = `task-deadline${isOverdue(task) ? ' overdue-label' : ''}`;
    dl.textContent = (isOverdue(task) ? '⚠️ Overdue · ' : '📅 ') + formatDeadline(task.deadline);
    meta.appendChild(dl);
  }

  // Repeat indicator
  if (task.repeat && task.repeat !== 'none') {
    const rep = document.createElement('span');
    rep.className = 'task-repeat';
    rep.textContent = `🔁 ${task.repeat}`;
    meta.appendChild(rep);
  }

  body.appendChild(meta);

  // Action buttons
  const actions = document.createElement('div');
  actions.className = 'task-actions';

  // Edit button
  const editBtn = document.createElement('button');
  editBtn.className = 'action-btn';
  editBtn.setAttribute('aria-label', `Edit task: ${task.title}`);
  editBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>`;
  editBtn.addEventListener('click', () => openEditModal(task.id));

  // Delete button
  const delBtn = document.createElement('button');
  delBtn.className = 'action-btn del';
  delBtn.setAttribute('aria-label', `Delete task: ${task.title}`);
  delBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6M14 11v6"/>
    <path d="M9 6V4h6v2"/>
  </svg>`;
  delBtn.addEventListener('click', () => openDeleteModal(task.id));

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);

  li.appendChild(check);
  li.appendChild(body);
  li.appendChild(actions);

  return li;
}

/* ════════════════════════════════════════════════════
   5. CRUD OPERATIONS
════════════════════════════════════════════════════ */

/**
 * addTask — creates a new task object and adds it to the list.
 */
function addTask() {
  const titleInput = document.getElementById('taskTitle');
  const title = titleInput.value.trim();

  if (!title) {
    showToast('Please enter a task title 📝');
    titleInput.focus();
    return;
  }

  const newTask = {
    id:          generateId(),
    title,
    description: document.getElementById('taskDesc').value.trim(),
    priority:    document.getElementById('taskPriority').value,
    deadline:    document.getElementById('taskDeadline').value || null,
    repeat:      document.getElementById('taskRepeat').value,
    emoji:       selectedEmoji,
    completed:   false,
    createdAt:   new Date().toISOString(),
  };

  // Prepend so newest tasks appear first
  tasks.unshift(newTask);

  saveTasks();
  renderTasks();
  resetAddForm();
  showToast(`Task added ${newTask.emoji}`);
  scheduleNotification(newTask);
}

/**
 * deleteTask — permanently remove a task by id.
 * @param {string} id
 */
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
  showToast('Task deleted 🗑️');
}

/**
 * editTask — update an existing task with new values from the edit modal.
 * @param {string} id
 */
function editTask(id) {
  const title = document.getElementById('editTitle').value.trim();
  if (!title) {
    showToast('Title cannot be empty 📝');
    return;
  }

  tasks = tasks.map(t => {
    if (t.id !== id) return t;
    return {
      ...t,
      title,
      description: document.getElementById('editDesc').value.trim(),
      priority:    document.getElementById('editPriority').value,
      deadline:    document.getElementById('editDeadline').value || null,
      repeat:      document.getElementById('editRepeat').value,
      emoji:       editSelectedEmoji,
      updatedAt:   new Date().toISOString(),
    };
  });

  saveTasks();
  renderTasks();
  closeEditModal();
  showToast('Task updated ✅');
}

/**
 * toggleComplete — flip the completed state of a task.
 * @param {string} id
 */
function toggleComplete(id) {
  tasks = tasks.map(t => {
    if (t.id !== id) return t;
    return { ...t, completed: !t.completed };
  });
  saveTasks();
  renderTasks();

  const task = tasks.find(t => t.id === id);
  showToast(task.completed ? '✅ Task completed!' : '↩️ Marked as active');
}

/**
 * clearCompleted — remove all tasks with completed === true.
 */
function clearCompleted() {
  const count = tasks.filter(t => t.completed).length;
  if (count === 0) { showToast('No completed tasks to clear'); return; }
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderTasks();
  showToast(`Cleared ${count} completed task${count > 1 ? 's' : ''} 🧹`);
}

/* ════════════════════════════════════════════════════
   6. FILTERS & SEARCH
════════════════════════════════════════════════════ */

/**
 * filterTasks — pure function that returns the filtered + searched subset.
 * @param {Array}  taskList
 * @param {string} filter   'all' | 'active' | 'completed'
 * @param {string} query    search string
 * @returns {Array}
 */
function filterTasks(taskList, filter, query) {
  return taskList
    .filter(t => {
      if (filter === 'active')    return !t.completed;
      if (filter === 'completed') return  t.completed;
      return true; // 'all'
    })
    .filter(t => {
      if (!query) return true;
      return t.title.toLowerCase().includes(query.toLowerCase());
    });
}

/** searchTasks — called on input event of the search field */
function searchTasks(e) {
  searchQuery = e.target.value;
  renderTasks();
}

/* ════════════════════════════════════════════════════
   7. PROGRESS TRACKER
════════════════════════════════════════════════════ */

/**
 * updateProgress — update stats and the animated progress bar.
 */
function updateProgress() {
  const total     = tasks.length;
  const done      = tasks.filter(t => t.completed).length;
  const left      = total - done;
  const pct       = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statDone').textContent  = done;
  document.getElementById('statLeft').textContent  = left;
  document.getElementById('statPct').textContent   = `${pct}%`;

  const bar = document.getElementById('progressBar');
  bar.style.width = `${pct}%`;

  const wrap = bar.closest('[role="progressbar"]');
  wrap.setAttribute('aria-valuenow', pct);
}

/* ════════════════════════════════════════════════════
   8. NOTIFICATIONS
════════════════════════════════════════════════════ */

/** Request notification permission on first load */
function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

/**
 * scheduleNotification — sets a timeout to fire a browser notification
 * at the task's deadline (if in the future).
 * @param {Object} task
 */
function scheduleNotification(task) {
  if (!task.deadline) return;
  const delay = new Date(task.deadline) - Date.now();
  if (delay <= 0) return;

  setTimeout(() => {
    fireNotification(task);
  }, delay);
}

/**
 * fireNotification — shows a browser notification or falls back to alert().
 * @param {Object} task
 */
function fireNotification(task) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`⏰ Deadline: ${task.emoji} ${task.title}`, {
      body: task.description || 'Your task is due now!',
      icon: 'assets/icons/icon.png',
    });
  } else {
    alert(`⏰ Reminder: "${task.title}" is due now!`);
  }
}

/**
 * checkOverdueTasks — poll every minute and show a toast for overdue tasks.
 */
function checkOverdueTasks() {
  const overdue = tasks.filter(t => isOverdue(t));
  if (overdue.length > 0) {
    showToast(`⚠️ ${overdue.length} task${overdue.length > 1 ? 's are' : ' is'} overdue!`);
  }
}

/* ════════════════════════════════════════════════════
   9. LOCALSTORAGE
════════════════════════════════════════════════════ */

/**
 * saveTasks — persist the tasks array to localStorage.
 */
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {
    console.error('Could not save tasks:', e);
  }
}

/**
 * loadTasks — retrieve tasks from localStorage on startup.
 */
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    tasks = raw ? JSON.parse(raw) : getDefaultTasks();
  } catch (e) {
    console.error('Could not load tasks:', e);
    tasks = getDefaultTasks();
  }
  // Re-schedule notifications for tasks that still have future deadlines
  tasks.forEach(scheduleNotification);
}

/**
 * getDefaultTasks — sample demo tasks shown on first run.
 * @returns {Array}
 */
function getDefaultTasks() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(18, 0, 0, 0);

  return [
    {
      id:          generateId(),
      title:       'Read for 30 minutes',
      description: 'Pick up that book you\'ve been meaning to finish.',
      priority:    'low',
      deadline:    tomorrow.toISOString().slice(0, 16),
      repeat:      'daily',
      emoji:       '📚',
      completed:   false,
      createdAt:   new Date().toISOString(),
    },
    {
      id:          generateId(),
      title:       'Morning workout',
      description: '30 min run or yoga session.',
      priority:    'high',
      deadline:    null,
      repeat:      'daily',
      emoji:       '🏃',
      completed:   false,
      createdAt:   new Date().toISOString(),
    },
    {
      id:          generateId(),
      title:       'Weekly team check-in',
      description: 'Sync with the team on project progress.',
      priority:    'medium',
      deadline:    nextWeek.toISOString().slice(0, 16),
      repeat:      'weekly',
      emoji:       '💼',
      completed:   false,
      createdAt:   new Date().toISOString(),
    },
    {
      id:          generateId(),
      title:       'Grocery shopping',
      description: 'Fruits, veggies, milk, eggs.',
      priority:    'medium',
      deadline:    null,
      repeat:      'none',
      emoji:       '🛒',
      completed:   true,
      createdAt:   new Date().toISOString(),
    },
  ];
}

/* ════════════════════════════════════════════════════
   MODAL HELPERS
════════════════════════════════════════════════════ */

/** Open the edit modal and pre-fill with current task data */
function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  editingTaskId = id;
  editSelectedEmoji = task.emoji || '✨';

  document.getElementById('editSelectedEmoji').textContent = editSelectedEmoji;
  document.getElementById('editTitle').value    = task.title;
  document.getElementById('editDesc').value     = task.description || '';
  document.getElementById('editPriority').value = task.priority;
  document.getElementById('editDeadline').value = task.deadline || '';
  document.getElementById('editRepeat').value   = task.repeat || 'none';

  document.getElementById('editModal').hidden = false;
  document.getElementById('editTitle').focus();
}

function closeEditModal() {
  document.getElementById('editModal').hidden = true;
  editingTaskId = null;
  closeAllEmojiPickers();
}

/** Open the delete confirmation modal */
function openDeleteModal(id) {
  pendingDeleteId = id;
  document.getElementById('deleteModal').hidden = false;
  document.getElementById('deleteConfirmBtn').focus();
}

function closeDeleteModal() {
  document.getElementById('deleteModal').hidden = true;
  pendingDeleteId = null;
}

/* ════════════════════════════════════════════════════
   FORM HELPERS
════════════════════════════════════════════════════ */

/** Reset the add-task form to its default state */
function resetAddForm() {
  document.getElementById('taskTitle').value    = '';
  document.getElementById('taskDesc').value     = '';
  document.getElementById('taskPriority').value = 'medium';
  document.getElementById('taskDeadline').value = '';
  document.getElementById('taskRepeat').value   = 'none';
  selectedEmoji = '✨';
  document.getElementById('selectedEmoji').textContent = selectedEmoji;
  closeFormOptions();
  closeAllEmojiPickers();
}

/** Expand the extra form options panel */
function openFormOptions() {
  document.getElementById('formOptions').classList.add('open');
}

/** Collapse the extra form options panel */
function closeFormOptions() {
  document.getElementById('formOptions').classList.remove('open');
}

/* ════════════════════════════════════════════════════
   TOAST
════════════════════════════════════════════════════ */

let toastTimer = null;

/**
 * showToast — show a short feedback message at the bottom of the screen.
 * @param {string} message
 * @param {number} duration  ms
 */
function showToast(message, duration = 2800) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

/* ════════════════════════════════════════════════════
   10. EVENT LISTENERS
════════════════════════════════════════════════════ */

function initEventListeners() {

  /* ── Add Task Button ("+") ── */
  document.getElementById('addTaskBtn').addEventListener('click', () => {
    const title = document.getElementById('taskTitle').value.trim();
    if (title) {
      addTask();
    } else {
      openFormOptions();
      document.getElementById('taskTitle').focus();
    }
  });

  /* ── Title input: expand on focus, submit on Enter ── */
  document.getElementById('taskTitle').addEventListener('focus', openFormOptions);
  document.getElementById('taskTitle').addEventListener('keydown', e => {
    if (e.key === 'Enter') addTask();
    if (e.key === 'Escape') { resetAddForm(); }
  });

  /* ── Save Task Button ── */
  document.getElementById('saveTaskBtn').addEventListener('click', addTask);

  /* ── Cancel Button ── */
  document.getElementById('cancelBtn').addEventListener('click', resetAddForm);

  /* ── Emoji toggle (add form) ── */
  const emojiToggle = document.getElementById('emojiToggle');
  emojiToggle.addEventListener('click', e => {
    e.stopPropagation();
    toggleEmojiPicker('emojiPicker');
  });

  /* ── Emoji grid (add form) ── */
  buildEmojiGrid(document.getElementById('emojiGrid'), emoji => {
    selectedEmoji = emoji;
    document.getElementById('selectedEmoji').textContent = emoji;
    toggleEmojiPicker('emojiPicker', false);
  });

  /* ── Emoji toggle (edit modal) ── */
  document.getElementById('editEmojiToggle').addEventListener('click', e => {
    e.stopPropagation();
    toggleEmojiPicker('editEmojiPicker');
  });

  /* ── Emoji grid (edit modal) ── */
  buildEmojiGrid(document.getElementById('editEmojiGrid'), emoji => {
    editSelectedEmoji = emoji;
    document.getElementById('editSelectedEmoji').textContent = emoji;
    toggleEmojiPicker('editEmojiPicker', false);
  });

  /* ── Close emoji pickers on outside click ── */
  document.addEventListener('click', e => {
    if (!e.target.closest('.emoji-wrap')) closeAllEmojiPickers();
  });

  /* ── Filter Tabs ── */
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-pressed', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-pressed', 'true');
      currentFilter = tab.dataset.filter;
      renderTasks();
    });
  });

  /* ── Clear Done Button ── */
  document.getElementById('clearDoneBtn').addEventListener('click', clearCompleted);

  /* ── Search Input ── */
  document.getElementById('searchInput').addEventListener('input', searchTasks);

  /* ── Edit Modal: Save ── */
  document.getElementById('editSaveBtn').addEventListener('click', () => {
    if (editingTaskId) editTask(editingTaskId);
  });

  /* ── Edit Modal: Cancel ── */
  document.getElementById('editCancelBtn').addEventListener('click', closeEditModal);

  /* ── Edit Modal: keyboard close ── */
  document.getElementById('editTitle').addEventListener('keydown', e => {
    if (e.key === 'Enter') { if (editingTaskId) editTask(editingTaskId); }
    if (e.key === 'Escape') closeEditModal();
  });

  /* ── Delete Modal: Confirm ── */
  document.getElementById('deleteConfirmBtn').addEventListener('click', () => {
    if (pendingDeleteId) {
      deleteTask(pendingDeleteId);
      closeDeleteModal();
    }
  });

  /* ── Delete Modal: Cancel ── */
  document.getElementById('deleteCancelBtn').addEventListener('click', closeDeleteModal);

  /* ── Close modals on overlay click ── */
  document.getElementById('editModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeEditModal();
  });
  document.getElementById('deleteModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeDeleteModal();
  });

  /* ── Global keyboard: Escape closes modals ── */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeEditModal();
      closeDeleteModal();
      closeAllEmojiPickers();
    }
  });
}

/* ════════════════════════════════════════════════════
   11. INIT — Entry Point
════════════════════════════════════════════════════ */

function init() {
  // Show current date in header
  renderDateDisplay();

  // Load saved tasks (or demo tasks on first visit)
  loadTasks();

  // Attach all event listeners
  initEventListeners();

  // Draw the initial UI
  renderTasks();

  // Request permission to send browser notifications
  requestNotificationPermission();

  // Poll every minute for overdue tasks
  setInterval(checkOverdueTasks, NOTIFY_INTERVAL_MS);

  console.log('🌿 today. — ready. Enjoy your day!');
}

// Kick off when DOM is ready
document.addEventListener('DOMContentLoaded', init);
