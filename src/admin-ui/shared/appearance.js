const SCHEME_KEY = 'cm-registry-admin-scheme';

function systemScheme() {
    return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function storedScheme() {
    try {
        return localStorage.getItem(SCHEME_KEY);
    } catch {
        return null;
    }
}

export const appearance = {
    get scheme() {
        return document.documentElement.dataset.appearanceScheme;
    },

    apply(scheme) {
        const root = document.documentElement;
        root.dataset.appearanceScheme = scheme;
        root.classList.toggle('sl-theme-dark', scheme === 'dark');
    },

    initialize() {
        this.apply(storedScheme() ?? systemScheme());
    },

    toggle() {
        const scheme = this.scheme === 'dark' ? 'light' : 'dark';
        this.apply(scheme);
        try {
            localStorage.setItem(SCHEME_KEY, scheme);
        } catch {
            // The choice then lasts only for this page load.
        }
    }
};
