// framework/router.js

const routes = {};

function addRoute(hash, callback) {
    routes[hash] = callback;
}

function normalizeHash(hash) {
    if (!hash.startsWith('#')) return '#' + hash;
    return hash;
}

// navigate — programmatically changes the current route (not used yet)
// function navigate(hash) {
//     window.location.hash = normalizeHash(hash);
// }

function resolve() {
    const hash = normalizeHash(window.location.hash || '#/');
    const handler = routes[hash] || routes['#/'];
    if (handler) handler();
}

// call once after all routes are registered
function startRouter() {
    window.addEventListener('hashchange', resolve);
    resolve();
}

export { addRoute, startRouter };
