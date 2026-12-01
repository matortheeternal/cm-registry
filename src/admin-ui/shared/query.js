// Reads and writes page state kept in the URL, so filters survive reloads and links.
export const query = {
    get(name) {
        return new URLSearchParams(location.search).get(name);
    },

    has(name) {
        return new URLSearchParams(location.search).has(name);
    },

    set(values) {
        const search = new URLSearchParams(location.search);
        for (const [name, value] of Object.entries(values)) search.set(name, value);
        history.replaceState(history.state, '', `${location.pathname}?${search}`);
    }
};
