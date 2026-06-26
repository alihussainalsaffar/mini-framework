// framework/events.js

// WeakMap tracks registered handlers per element
const registry = new WeakMap();

// SUPPORTED_EVENTS — full list of event types this system handles (not used yet)
// const SUPPORTED_EVENTS = ['click', 'dblclick', 'change', 'keydown', 'keyup', 'blur', 'focus', 'input', 'submit'];

function attachEvent(element, eventType, handler) {
    if (!registry.has(element)) registry.set(element, {});
    registry.get(element)[eventType] = handler;
    element['on' + eventType] = handler;
}

function onClick(element, handler)    { attachEvent(element, 'click', handler); }
function onDblclick(element, handler) { attachEvent(element, 'dblclick', handler); }
function onChange(element, handler)   { attachEvent(element, 'change', handler); }
function onKeydown(element, handler)  { attachEvent(element, 'keydown', handler); }
function onBlur(element, handler)     { attachEvent(element, 'blur', handler); }

// onKeyup — fires when a key is released (not used yet)
// function onKeyup(element, handler)    { attachEvent(element, 'keyup', handler); }

// onFocus — fires when an element receives focus (not used yet)
// function onFocus(element, handler)    { attachEvent(element, 'focus', handler); }

// onInput — fires on every keystroke while typing (not used yet)
// function onInput(element, handler)    { attachEvent(element, 'input', handler); }

// onSubmit — fires when a form is submitted (not used yet)
// function onSubmit(element, handler)   { attachEvent(element, 'submit', handler); }

function removeEvent(element, eventType) {
    if (!registry.has(element)) return;
    delete registry.get(element)[eventType];
    element['on' + eventType] = null;
}

function removeAllEvents(element) {
    if (!registry.has(element)) return;
    const events = registry.get(element);
    for (const eventType of Object.keys(events)) {
        element['on' + eventType] = null;
    }
    registry.delete(element);
}

// returns the event types currently registered on an element
function getRegisteredEvents(element) {
    if (!registry.has(element)) return [];
    return Object.keys(registry.get(element));
}

export {
    onClick, onDblclick, onChange, onKeydown, onBlur,
    removeEvent, removeAllEvents, getRegisteredEvents
};
