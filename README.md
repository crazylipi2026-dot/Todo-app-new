# today. — Mindful Todo App

A clean, minimalist, fully local todo app built with HTML, CSS, and Vanilla JavaScript.

---

## 🚀 Setup (30 seconds)

1. **Unzip** the `todo-app.zip` file anywhere on your computer.
2. **Open** the `index.html` file in your browser (double-click it, or drag it into Chrome/Firefox/Safari/Edge).
3. That's it — no installs, no servers, no accounts needed.

> All data is saved in your browser's **localStorage** and persists across page refreshes.

---

## ✨ Features

| Feature | Description |
|---|---|
| Add Tasks | Type a title and press `Enter` or click `+` |
| Expand Form | After clicking `+`, extra options appear (description, priority, deadline, repeat) |
| Emoji Picker | Click the emoji button to assign an emoji to your task |
| Priority | High 🔴 / Medium ⚡ / Low 🟢 — shown as a coloured left-stripe on each card |
| Deadlines | Optional date + time picker; overdue tasks are highlighted in red |
| Repeat | Mark tasks as Daily / Weekly / Monthly / Custom |
| Complete | Click the circle checkbox to toggle a task done / undone |
| Edit | Hover a task and click the pencil icon to edit it |
| Delete | Hover a task and click the trash icon; a confirmation modal appears |
| Filter Tabs | Switch between All / Active / Done views |
| Search | Real-time search by task title (case-insensitive) |
| Progress Bar | Animated bar + stats (Total / Done / Left / %) |
| Notifications | Browser notifications fire at the task deadline (permission required) |
| Toast Messages | Non-intrusive feedback at the bottom of the screen |
| Local Storage | Everything persists automatically; no backend required |

---

## 🎨 Color Palette

| Name | Hex |
|---|---|
| Primary Light (Mint) | `#AAFFC7` |
| Secondary Green (Sage) | `#67C090` |
| Dark Teal | `#215B63` |
| Navy Blue | `#124170` |

---

## 📁 File Structure

```
todo-app/
├── index.html      ← Structure & layout
├── style.css       ← All styling (variables, animations, responsive)
├── script.js       ← All JavaScript (CRUD, storage, notifications)
├── assets/
│   └── icons/      ← Place a favicon/icon.png here (optional)
└── README.md       ← This file
```

---

## 🔧 Customisation Tips

- **Change colours** — edit the CSS variables at the top of `style.css` inside `:root { … }`
- **Add more emojis** — append to the `EMOJI_LIST` array in `script.js`
- **Change demo tasks** — edit `getDefaultTasks()` in `script.js`
- **Adjust notification timing** — change `NOTIFY_INTERVAL_MS` in `script.js`

---

## 🌐 Browser Compatibility

Works in all modern browsers: Chrome, Firefox, Safari, Edge (latest versions).

---

*Saved locally. Inspired by simplicity.*
