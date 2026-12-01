import Component from '../components/Component.js';
import { html, render } from '../shared/html.js';
import { alertError, notify } from '../shared/dialogs.js';

const loadingTemplate = html`<div class="page-state"><sl-spinner></sl-spinner></div>`;

function errorTemplate(error) {
    const icon = error.status === 404 ? 'question-circle' : 'exclamation-triangle';
    return html`<div class="page-state">
        <sl-icon name=${icon}></sl-icon>
        <h2>${error.status === 404 ? 'Not found' : 'This page could not be loaded'}</h2>
        <p>${error.message}</p>
    </div>`;
}

/*
 * A routed page. Subclasses implement load() and template(data), and may override
 * title(data) and afterRender(). Pages reload whenever "records-changed" fires.
 */
export default class Page extends Component {
    params = {};
    data = null;
    #request = 0;

    connectedCallback() {
        this.classList.add('page');
        this.on('records-changed', () => this.refresh(), document);
        this.bind();
        this.refresh();
    }

    bind() {}

    title() {
        return '';
    }

    afterRender() {}

    isCurrent(request) {
        return this.isConnected && request === this.#request;
    }

    async refresh() {
        const request = ++this.#request;
        if (!this.data) render(this, loadingTemplate);
        try {
            const data = await this.load();
            if (!this.isCurrent(request)) return;
            this.data = data;
            render(this, this.template(data));
            document.title = `${this.title(data)} · CM Registry admin`;
            this.afterRender(data);
        } catch (error) {
            if (!this.isCurrent(request) || error.status === 401) return;
            render(this, errorTemplate(error));
        }
    }

    // Runs a write, reports the outcome, and reloads dependent views on success.
    async perform(action, successMessage) {
        try {
            await action();
            notify(successMessage);
            this.emit('records-changed');
        } catch (error) {
            alertError(error);
        }
    }
}
