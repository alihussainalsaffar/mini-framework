# mini-framework — Documentation

A lightweight JavaScript framework built from scratch. No external libraries. No build step. Just four modules that handle DOM, events, state, and routing.

---

## Overview

The framework has four pillars:

| Pillar | File | Purpose |
|--------|------|---------|
| **DOM Abstraction** | `framework/dom.js` | Describe UI as JavaScript objects, render and update the real DOM efficiently |
| **Event Handling** | `framework/events.js` | Named event functions built on DOM0 — no `addEventListener` anywhere in the framework or app code |
| **State Management** | `framework/state.js` | A global reactive store — when state changes, subscribers are notified automatically |
| **Routing** | `framework/router.js` | Hash-based client-side routing that maps URLs to callbacks |

---

## DOM Abstraction (`framework/dom.js`)

### How it works internally

Instead of touching the real DOM directly, you describe what the UI should look like using plain JavaScript objects called **virtual nodes** (vnodes). The framework then:

1. **Renders** the vnode tree into real DOM elements on first load
2. **Diffs** the old vnode tree against the new one to find what changed
3. **Patches** only the changed parts of the real DOM — nothing else is touched

This means UI updates are surgical: if one `<li>` text changes, only that text node changes in the browser.

---

### Creating an element

```javascript
import { createElement } from '../framework/dom.js';

const vnode = createElement('h1', {}, ['Hello, world!']);
```

`createElement(tag, attrs, children)` returns a plain object:
```javascript
{ tag: 'h1', attrs: {}, children: ['Hello, world!'] }
```

This is NOT a real DOM element yet — just a description of one.

---

### Adding attributes to an element

Pass an object as the second argument. Any key-value pair becomes an HTML attribute:

```javascript
const vnode = createElement('input', {
    class: 'new-todo',
    placeholder: 'What needs to be done?',
    type: 'text',
    autofocus: 'autofocus',
}, []);
```

Renders as:
```html
<input class="new-todo" placeholder="What needs to be done?" type="text" autofocus="autofocus">
```

---

### Nesting elements

Pass an array of child vnodes as the third argument. Children can be other vnodes or plain strings (text nodes):

```javascript
const vnode = createElement('ul', { class: 'todo-list' }, [
    createElement('li', { class: 'completed' }, [
        createElement('span', {}, ['Buy milk']),
    ]),
    createElement('li', {}, [
        createElement('span', {}, ['Walk the dog']),
    ]),
]);
```

Renders as:
```html
<ul class="todo-list">
    <li class="completed"><span>Buy milk</span></li>
    <li><span>Walk the dog</span></li>
</ul>
```

---

### Mounting to the real DOM

```javascript
import { createElement, render } from '../framework/dom.js';

const vnode = createElement('h1', {}, ['Hello!']);
const container = document.getElementById('app');

render(vnode, container);
// → <div id="app"><h1>Hello!</h1></div>
```

---

### Updating the DOM (diff & patch)

When state changes, build a new vnode tree and apply only the differences:

```javascript
import { createElement, render, diff, patch } from '../framework/dom.js';

const container = document.getElementById('app');
let oldVnode = null;

function update(newVnode) {
    if (oldVnode === null) {
        render(newVnode, container);
    } else {
        const patches = diff(oldVnode, newVnode);
        patch(container.firstChild, patches, container);
    }
    oldVnode = newVnode;
}

update(createElement('p', {}, ['Count: 0']));
update(createElement('p', {}, ['Count: 1'])); // only the text node changes
```

---

## Event Handling (`framework/events.js`)

### How it works internally

Instead of using `addEventListener`, the framework uses **DOM0 event assignment** — setting the event handler directly as a property on the element:

```javascript
element.onclick   = handler;
element.onchange  = handler;
element.onkeydown = handler;
```

This is a completely different browser mechanism that predates `addEventListener`. The framework exposes this through named functions, one per supported event type. A `WeakMap` registry tracks all handlers per element for reliable cleanup.

### Supported event functions

```javascript
import { onClick, onChange, onKeydown, onBlur, onDblclick } from '../framework/events.js';
```

| Function | Event |
|---|---|
| `onClick` | mouse click |
| `onChange` | input value changes / checkbox toggled |
| `onKeydown` | key pressed down |
| `onBlur` | element loses focus |
| `onDblclick` | double click |

### Two ways to attach events

**1. Declarative — through `createElement` (recommended)**

Declare handlers as `on`-prefixed attributes on any vnode. The framework calls the matching event function automatically during render:

```javascript
const button = createElement('button', {
    onClick: () => console.log('clicked!'),
}, ['Click me']);

const input = createElement('input', {
    onKeydown: (e) => {
        if (e.key === 'Enter') console.log('Enter pressed');
    },
}, []);

const label = createElement('label', {
    onDblclick: () => startEditing(),
}, ['Double-click to edit']);
```

**2. Imperative — directly on an existing DOM element**

Call the event function directly on any real DOM element:

```javascript
import { onClick, onChange } from '../framework/events.js';

const btn = document.querySelector('.my-button');
onClick(btn, () => console.log('clicked!'));

const checkbox = document.querySelector('.toggle');
onChange(checkbox, () => toggleItem());
```

### Removing events

```javascript
import { removeAllEvents } from '../framework/events.js';

// Remove all handlers from an element
removeAllEvents(element);
```

---

## State Management (`framework/state.js`)

### How it works internally

The store holds a single state object. `setState()` merges new values into it (like `Object.assign`) and then notifies all registered subscribers. Subscribers receive the full updated state and typically re-render the UI.

This is the **observer pattern**: the store is the subject, subscribers are the observers.

### Setting up the store

```javascript
import { createStore, getState, setState, subscribe } from '../framework/state.js';

createStore({
    count: 0,
    name: 'world',
});
```

### Reading state

```javascript
const { count, name } = getState();
console.log(count); // 0
```

### Updating state

`setState` takes a partial object — only the keys you provide are updated, the rest are preserved:

```javascript
setState({ count: 1 });
// state is now: { count: 1, name: 'world' }

setState({ name: 'Alice' });
// state is now: { count: 1, name: 'Alice' }
```

### Reacting to state changes

```javascript
subscribe((state) => {
    console.log('State changed:', state);
    // Re-render the UI here
});
```

Every time `setState()` is called, all subscribers fire with the new state.

### Full example — reactive counter

```javascript
import { createElement, render, diff, patch } from '../framework/dom.js';
import { createStore, getState, setState, subscribe } from '../framework/state.js';

createStore({ count: 0 });

const container = document.getElementById('app');
let oldVnode = null;

function view({ count }) {
    return createElement('div', {}, [
        createElement('p', {}, [`Count: ${count}`]),
        createElement('button', {
            onClick: () => setState({ count: getState().count + 1 }),
        }, ['Increment']),
    ]);
}

subscribe((state) => {
    const newVnode = view(state);
    if (oldVnode === null) {
        render(newVnode, container);
    } else {
        patch(container.firstChild, diff(oldVnode, newVnode), container);
    }
    oldVnode = newVnode;
});
```

---

## Routing (`framework/router.js`)

### How it works internally

The router listens to the browser's `hashchange` event. When the URL hash changes (e.g. `#/active`), it matches the new hash against registered routes and calls the matching callback. On startup, `startRouter()` resolves the current hash so the correct route fires immediately on page load.

### Registering routes

```javascript
import { addRoute, startRouter } from '../framework/router.js';

addRoute('#/',          () => setState({ filter: 'all' }));
addRoute('#/active',   () => setState({ filter: 'active' }));
addRoute('#/completed', () => setState({ filter: 'completed' }));
```

Each route takes a hash string and a callback. The callback typically calls `setState()` to update the app's state, which triggers a re-render.

### Starting the router

Call `startRouter()` once after all routes are registered. It reads the current hash, fires the matching route, and begins listening for future hash changes:

```javascript
startRouter();
```

If no route matches the current hash, the router falls back to `#/`. If a route is missing the `#` prefix (e.g. `/active` instead of `#/active`), the router adds it automatically.

### 404 handling

The router only runs after the browser has loaded `index.html`. If a user navigates to a non-existent **path** (e.g. `/foo`), the request hits `http-server` before any JavaScript runs. `http-server` automatically serves `404.html` from the project root for any unmatched path.

`404.html` is a standalone page — it does not use the framework. It displays a styled error message and auto-redirects to `/` after 5 seconds.

This is why the framework uses **hash-based URLs** (`#/`, `#/active`, `#/completed`) — the `#` fragment is never sent to the server, so normal navigation always loads `index.html` and the router handles it client-side.

---

## How to Run the TodoMVC App

### Requirements

- Node.js installed
- A modern browser (Chrome, Firefox, Edge)

### Steps

```bash
npm install -g http-server
cd mini-framework
http-server -p 8080
```

Then open `http://127.0.0.1:8080/` in your browser.

> **Note:** Use `127.0.0.1` — not `localhost`. On Windows, `localhost` resolves to IPv6 which can cause ES module imports to fail silently. Opening `index.html` directly as a `file://` URL also does not work because browsers block ES module imports over the `file://` protocol.
