# mini-framework

A lightweight JavaScript framework built from scratch — featuring DOM abstraction, reactive state management, a client-side routing system, and custom event handling. Includes a fully functional TodoMVC implementation.

## Overview

This project involves building a custom JavaScript framework **without** using any existing frameworks or libraries (React, Angular, Vue, etc.), and then using that framework to build a TodoMVC application.

## Framework Features

- **DOM Abstraction** — Manipulate the DOM using JavaScript objects instead of direct DOM calls
- **Routing System** — Hash-based client-side routing that syncs the URL with the application state
- **State Management** — Global reactive store, auto re-renders on every state change
- **Event Handling** — Named event functions (`onClick`, `onChange`, `onKeydown`, `onBlur`, `onDblclick`) built on DOM0, completely independent from `addEventListener()`

## Project Structure

```
mini-framework/
├── index.html          ← entry point — open this in the browser
├── 404.html            ← custom 404 page, auto-redirects to / after 5s
├── framework/
│   ├── dom.js          ← createElement, render, diff, patch
│   ├── events.js       ← custom event system: onClick, onChange, onKeydown, onBlur, onDblclick, removeAllEvents
│   ├── state.js        ← reactive store: createStore, getState, setState, subscribe
│   └── router.js       ← hash router: addRoute, startRouter
├── todomvc/
│   ├── app.js          ← TodoMVC app built with the framework
│   └── style.css       ← official TodoMVC stylesheet
├── docs/
│   └── framework.md    ← full framework documentation
├── requirements.md
└── audit.md
```

## TodoMVC

A fully functional TodoMVC app is included as a demonstration of the framework's capabilities, matching the official [TodoMVC](http://todomvc.com/) spec.

**Features:**
- Add, edit, delete todos
- Check / uncheck todos
- Toggle all at once
- Filter by All / Active / Completed (URL hash updates accordingly)
- Clear completed todos
- Live counter of items left
- Footer only appears when todos exist
- Todos persist across page refreshes (localStorage)

---

## How to Run

### Requirements

- A modern browser (Chrome, Firefox, Edge)
- Node.js installed

### Setup & Run

```bash
npm install -g http-server
cd mini-framework
http-server -p 8080
```

Then open `http://127.0.0.1:8080/` in your browser.

> **Note:** Use `127.0.0.1` — not `localhost`. On Windows, `localhost` resolves to IPv6 which can cause ES module imports to fail silently. Opening `index.html` directly as a `file://` URL will also not work for the same reason.

> **404 handling:** Navigating to any unknown path (e.g. `http://127.0.0.1:8080/foo`) will be caught by `http-server` and served as `404.html`, which displays a styled error page and auto-redirects to `/` after 5 seconds. This works because `http-server` automatically serves `404.html` from the project root for any unmatched path. The router uses hash-based URLs (`#/`) so normal navigation never triggers a server-level 404.

---

For full project requirements, see [requirements.md](./requirements.md).
For audit questions, see [audit.md](./audit.md).
For framework documentation and code examples, see [docs/framework.md](./docs/framework.md).
