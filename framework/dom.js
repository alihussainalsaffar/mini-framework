// framework/dom.js

import {
    onClick, onDblclick, onChange, onKeydown, onBlur,
    removeEvent, removeAllEvents, getRegisteredEvents
} from './events.js';

const eventMap = {
    onclick: onClick, ondblclick: onDblclick, onchange: onChange,
    onkeydown: onKeydown, onblur: onBlur
};

function createElement(tag, attrs = {}, children = []) {
    return { tag, attrs, children };
}

function render(vnode, container) {
    if (typeof vnode === 'string') {
        container.appendChild(document.createTextNode(vnode));
        return;
    }

    const el = document.createElement(vnode.tag);

    for (const [key, value] of Object.entries(vnode.attrs)) {
        if (key.startsWith('on') && typeof value === 'function') {
            const fn = eventMap[key.toLowerCase()];
            if (fn) fn(el, value);
        } else if (key === 'checked') {
            el.checked = true;
        } else {
            el.setAttribute(key, value);
        }
    }

    for (const child of vnode.children) {
        render(child, el);
    }

    container.appendChild(el);
}

function diff(oldVnode, newVnode) {
    if (newVnode === undefined) return { type: 'REMOVE' };
    if (oldVnode === undefined) return { type: 'ADD', newVnode };

    if (typeof oldVnode === 'string' && typeof newVnode === 'string') {
        if (oldVnode !== newVnode) return { type: 'TEXT', value: newVnode };
        return { type: 'NONE' };
    }

    if (typeof oldVnode !== typeof newVnode) return { type: 'REPLACE', newVnode };
    if (oldVnode.tag !== newVnode.tag)        return { type: 'REPLACE', newVnode };

    const attrPatch     = diffAttrs(oldVnode.attrs, newVnode.attrs);
    const childrenPatch = diffChildren(oldVnode.children, newVnode.children);

    const hasEvents = Object.keys(newVnode.attrs).some(k => k.startsWith('on'));
    if (attrPatch.length === 0 && childrenPatch.every(p => p.type === 'NONE') && !hasEvents) {
        // inputs always get patched so .checked stays in sync with the vnode
        if (newVnode.tag !== 'input') return { type: 'NONE' };
    }

    return { type: 'CHILDREN', attrPatch, childrenPatch, newAttrs: newVnode.attrs };
}

function diffAttrs(oldAttrs, newAttrs) {
    const patches = [];

    for (const [key, value] of Object.entries(newAttrs)) {
        if (key.startsWith('on') && typeof value === 'function') continue;
        if (oldAttrs[key] !== value) patches.push({ key, value });
    }

    for (const key of Object.keys(oldAttrs)) {
        if (key.startsWith('on')) continue;
        if (!(key in newAttrs)) patches.push({ key, value: null });
    }

    return patches;
}

function diffChildren(oldChildren, newChildren) {
    const patches = [];
    const max = Math.max(oldChildren.length, newChildren.length);
    for (let i = 0; i < max; i++) {
        patches.push(diff(oldChildren[i], newChildren[i]));
    }
    return patches;
}

function patch(domNode, patchObj, parent = domNode.parentNode) {
    switch (patchObj.type) {

        case 'NONE':
            break;

        case 'REMOVE':
            parent.removeChild(domNode);
            break;

        case 'REPLACE': {
            const newEl = document.createElement('div');
            render(patchObj.newVnode, newEl);
            parent.replaceChild(newEl.firstChild, domNode);
            break;
        }

        case 'TEXT':
            domNode.textContent = patchObj.value;
            break;

        case 'CHILDREN': {
            // overwrite handlers in place — never set to null first (avoids click race)
            const newEventTypes = new Set();
            for (const [key, value] of Object.entries(patchObj.newAttrs || {})) {
                if (key.startsWith('on') && typeof value === 'function') {
                    const fn = eventMap[key.toLowerCase()];
                    if (fn) {
                        fn(domNode, value);
                        newEventTypes.add(key.slice(2).toLowerCase());
                    }
                }
            }
            // remove events that no longer exist in new attrs
            for (const eventType of getRegisteredEvents(domNode)) {
                if (!newEventTypes.has(eventType)) removeEvent(domNode, eventType);
            }

            // keep checkbox state in sync with the vnode
            if (domNode.tagName === 'INPUT') {
                const na = patchObj.newAttrs || {};
                domNode.checked = na.checked === true || na.checked === 'checked';
            }

            for (const attr of patchObj.attrPatch) {
                if (attr.key === 'checked') {
                    domNode.checked = attr.value !== null;
                } else if (attr.value === null) {
                    domNode.removeAttribute(attr.key);
                } else {
                    domNode.setAttribute(attr.key, attr.value);
                }
            }

            // snapshot first — childNodes is live and shifts on removal
            const childNodes = Array.from(domNode.childNodes);
            patchObj.childrenPatch.forEach((childPatch, i) => {
                const childNode = childNodes[i];
                if (childPatch.type === 'ADD') {
                    render(childPatch.newVnode, domNode);
                } else if (childNode) {
                    patch(childNode, childPatch, domNode);
                }
            });

            break;
        }
    }
}

export { createElement, render, diff, patch };
