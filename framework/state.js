// framework/state.js

let state = {};
const subscribers = [];

function createStore(initialState) {
    state = { ...initialState };
}

function getState() {
    return state;
}

// merges partial update into state and notifies all subscribers
function setState(partial) {
    state = { ...state, ...partial };
    notify();
}

function subscribe(callback) {
    subscribers.push(callback);
}

function notify() {
    for (const callback of subscribers) {
        callback(state);
    }
}

export { createStore, getState, setState, subscribe };
