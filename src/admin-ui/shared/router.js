const PARAMETER = /^:/;

function compile(route) {
    const segments = route.path.split('/').filter(Boolean);
    return {
        ...route,
        match(pathname) {
            const parts = pathname.split('/').filter(Boolean);
            if (parts.length !== segments.length) return null;
            const params = {};
            for (let index = 0; index < segments.length; index++) {
                const expected = segments[index];
                if (PARAMETER.test(expected)) {
                    params[expected.slice(1)] = decodeURIComponent(parts[index]);
                    continue;
                }
                if (expected !== parts[index]) return null;
            }
            return params;
        }
    };
}

function isPlainClick(event) {
    return event.button === 0
        && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
        && !event.defaultPrevented;
}

function linkFrom(event) {
    return event.composedPath().find(node => node instanceof HTMLAnchorElement);
}

// History-based routing for /admin URLs. Emits "route" with the matched route.
export class Router extends EventTarget {
    constructor(routes, fallback) {
        super();
        this.routes = routes.map(compile);
        this.fallback = fallback;
    }

    start() {
        addEventListener('popstate', () => this.resolve());
        document.addEventListener('click', event => this.interceptLink(event));
        this.resolve();
    }

    interceptLink(event) {
        if (!isPlainClick(event)) return;
        const link = linkFrom(event);
        if (!link || link.target || link.hasAttribute('download')) return;
        const url = new URL(link.href);
        if (url.origin !== location.origin || !url.pathname.startsWith('/admin')) return;
        event.preventDefault();
        this.navigate(url.pathname + url.search);
    }

    navigate(path) {
        history.pushState(null, '', path);
        this.resolve();
        scrollTo(0, 0);
    }

    resolve() {
        for (const route of this.routes) {
            const params = route.match(location.pathname);
            if (params) return this.emitRoute(route, params);
        }
        this.emitRoute(this.fallback, {});
    }

    emitRoute(route, params) {
        this.dispatchEvent(new CustomEvent('route', { detail: { route, params } }));
    }
}
