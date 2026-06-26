// todomvc/app.js

import { createElement, render, diff, patch } from '../framework/dom.js';
import { createStore, getState, setState, subscribe } from '../framework/state.js';
import { addRoute, startRouter } from '../framework/router.js';

// ─── Persistence ──────────────────────────────────────────────────────────────

const STORAGE_KEY = 'mini-framework-todos';

function loadTodos() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

function saveTodos(todos) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// ─── State ────────────────────────────────────────────────────────────────────

createStore({
    todos: loadTodos(),
    filter: 'all',
    editing: null,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

const nextId = () => Date.now();

const filteredTodos = (todos, filter) => {
    if (filter === 'active')    return todos.filter(t => !t.completed);
    if (filter === 'completed') return todos.filter(t => t.completed);
    return todos;
};

// ─── View ─────────────────────────────────────────────────────────────────────

function todoItem(todo, editing) {
    const isEditing = editing === todo.id;

    return createElement('li', {
        class: [todo.completed ? 'completed' : '', isEditing ? 'editing' : ''].join(' ').trim(),
        'data-id': todo.id,
    }, [
        createElement('div', { class: 'view' }, [
            createElement('input', {
                class: 'toggle',
                type: 'checkbox',
                ...(todo.completed ? { checked: 'checked' } : {}),
                onChange: () => toggleTodo(todo.id),
            }, []),
            createElement('label', {
                onDblclick: () => startEdit(todo.id),
            }, [todo.title]),
            createElement('button', {
                class: 'destroy',
                onClick: () => removeTodo(todo.id),
            }, []),
        ]),
        ...(isEditing ? [
            createElement('input', {
                class: 'edit',
                value: todo.title,
                onBlur: (e) => saveEdit(todo.id, e.target.value),
                onKeydown: (e) => {
                    if (e.key === 'Enter')  saveEdit(todo.id, e.target.value);
                    if (e.key === 'Escape') cancelEdit();
                },
            }, []),
        ] : []),
    ]);
}

function todoFooter(todos, filter) {
    const remaining = todos.filter(t => !t.completed).length;
    const hasCompleted = todos.some(t => t.completed);

    return createElement('footer', { class: 'footer' }, [
        createElement('span', { class: 'todo-count' }, [
            createElement('strong', {}, [String(remaining)]),
            ` item${remaining === 1 ? '' : 's'} left`,
        ]),
        createElement('ul', { class: 'filters' }, [
            createElement('li', {}, [
                createElement('a', { href: '#/', class: filter === 'all' ? 'selected' : '' }, ['All']),
            ]),
            createElement('li', {}, [
                createElement('a', { href: '#/active', class: filter === 'active' ? 'selected' : '' }, ['Active']),
            ]),
            createElement('li', {}, [
                createElement('a', { href: '#/completed', class: filter === 'completed' ? 'selected' : '' }, ['Completed']),
            ]),
        ]),
        ...(hasCompleted ? [
            createElement('button', { class: 'clear-completed', onClick: clearCompleted }, ['Clear completed']),
        ] : []),
    ]);
}

function view(state) {
    const { todos, filter, editing } = state;
    const visible = filteredTodos(todos, filter);
    const allCompleted = todos.length > 0 && todos.every(t => t.completed);

    return createElement('section', { class: 'todoapp' }, [
        createElement('header', { class: 'header' }, [
            createElement('h1', {}, ['todos']),
            createElement('input', {
                class: 'new-todo',
                placeholder: 'What needs to be done?',
                autofocus: 'autofocus',
                onKeydown: (e) => {
                    if (e.key === 'Enter' && e.target.value.trim()) {
                        addTodo(e.target.value.trim());
                        e.target.value = '';
                    }
                },
            }, []),
        ]),

        ...(todos.length > 0 ? [
            createElement('main', { class: 'main' }, [
                createElement('div', { class: 'toggle-all-container' }, [
                    createElement('input', {
                        class: 'toggle-all',
                        id: 'toggle-all',
                        type: 'checkbox',
                        ...(allCompleted ? { checked: 'checked' } : {}),
                        onChange: toggleAll,
                    }, []),
                    createElement('label', {
                        class: 'toggle-all-label',
                        for: 'toggle-all',
                    }, ['Mark all as complete']),
                ]),
                createElement('ul', { class: 'todo-list' }, visible.map(t => todoItem(t, editing))),
            ]),
            todoFooter(todos, filter),
        ] : []),
    ]);
}

// ─── Actions ──────────────────────────────────────────────────────────────────

function addTodo(title) {
    const { todos } = getState();
    setState({ todos: [...todos, { id: nextId(), title, completed: false }] });
}

function removeTodo(id) {
    const { todos } = getState();
    setState({ todos: todos.filter(t => t.id !== id) });
}

function toggleTodo(id) {
    const { todos } = getState();
    setState({ todos: todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t) });
}

function toggleAll() {
    const { todos } = getState();
    const allDone = todos.every(t => t.completed);
    setState({ todos: todos.map(t => ({ ...t, completed: !allDone })) });
}

function clearCompleted() {
    const { todos } = getState();
    setState({ todos: todos.filter(t => !t.completed) });
}

function startEdit(id) {
    setState({ editing: id });
}

function saveEdit(id, newTitle) {
    const { todos } = getState();
    const title = newTitle.trim();
    if (!title) {
        removeTodo(id);
    } else {
        setState({
            todos: todos.map(t => t.id === id ? { ...t, title } : t),
            editing: null,
        });
    }
}

function cancelEdit() {
    setState({ editing: null });
}

// ─── Render loop ──────────────────────────────────────────────────────────────

const container = document.getElementById('app');
let oldVnode = null;

subscribe((state) => {
    const newVnode = view(state);

    if (oldVnode === null) {
        render(newVnode, container);
    } else {
        const patches = diff(oldVnode, newVnode);
        patch(container.firstChild, patches, container);
    }

    oldVnode = newVnode;
    saveTodos(state.todos);

    if (state.editing !== null) {
        const editInput = container.querySelector('.edit');
        if (editInput) editInput.focus();
    }
});

// ─── Routes ───────────────────────────────────────────────────────────────────

addRoute('#/',          () => setState({ filter: 'all' }));
addRoute('#/active',    () => setState({ filter: 'active' }));
addRoute('#/completed', () => setState({ filter: 'completed' }));

// ─── Boot ─────────────────────────────────────────────────────────────────────

startRouter();
