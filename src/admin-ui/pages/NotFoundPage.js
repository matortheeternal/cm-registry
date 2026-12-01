import Page from './Page.js';
import { html } from '../shared/html.js';
import { paths } from '../shared/paths.js';

export default class NotFoundPage extends Page {
    load() {
        return {};
    }

    title() {
        return 'Not found';
    }

    template() {
        return html`<div class="page-state">
            <sl-icon name="signpost-split"></sl-icon>
            <h2>Page not found</h2>
            <p><a href=${paths.overview()}>Go to the overview</a></p>
        </div>`;
    }
}
