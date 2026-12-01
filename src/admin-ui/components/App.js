import Component from './Component.js';
import { html, render } from '../shared/html.js';
import { api } from '../shared/api.js';
import { session } from '../shared/session.js';
import { Router } from '../shared/router.js';
import { notFoundRoute, routes } from '../pages/routes.js';

// <reg-app> shows sign-in until a token is accepted, then the shell and routed page.
export default class App extends Component {
    router = new Router(routes, notFoundRoute);
    started = false;

    connectedCallback() {
        this.on('route', event => this.showRoute(event.detail), this.router);
        this.on('change', () => this.renderFrame(), session);
        this.on('navigate', event => this.router.navigate(event.detail.path));
        this.restoreSession();
    }

    get sidebar() {
        return this.querySelector('reg-sidebar');
    }

    get main() {
        return this.querySelector('main');
    }

    async restoreSession() {
        if (!session.token) return this.renderFrame();
        try {
            session.restore(await api.identify(session.token));
        } catch {
            this.renderFrame();
        }
    }

    renderFrame() {
        this.toggleAttribute('signed-out', !session.isSignedIn);
        if (!session.isSignedIn) return render(this, html`<reg-login></reg-login>`);
        render(this, html`<reg-sidebar></reg-sidebar><main></main>`);
        if (this.started) return this.router.resolve();
        this.started = true;
        this.router.start();
    }

    showRoute({ route, params }) {
        if (!session.isSignedIn) return;
        this.sidebar.setAttribute('active', route.nav);
        const page = document.createElement(route.page);
        page.params = params;
        this.main.replaceChildren(page);
    }
}
