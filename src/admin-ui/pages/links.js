import { html } from '../shared/html.js';
import { paths } from '../shared/paths.js';
import { session } from '../shared/session.js';

export const youTag = publisherId =>
    session.isOwnPublisher(publisherId) ? html` <span class="tag you">you</span>` : '';

export const publisherLink = (id, name) =>
    html`<a href=${paths.publisher(id)}>${name}</a>${youTag(id)}`;

export const extensionLink = id =>
    html`<a href=${paths.extension(id)}><strong>${id}</strong></a>`;

export function crumbs(...items) {
    return html`<sl-breadcrumb>${items.map(([label, href]) => href
        ? html`<sl-breadcrumb-item href=${href}>${label}</sl-breadcrumb-item>`
        : html`<sl-breadcrumb-item>${label}</sl-breadcrumb-item>`)}</sl-breadcrumb>`;
}

export function searchInput(placeholder) {
    return html`<sl-input name="q" type="search" size="small" placeholder=${placeholder} clearable>
        <sl-icon name="search" slot="prefix"></sl-icon></sl-input>`;
}

export function filterSelect(name, placeholder, options, value = '') {
    return html`<sl-select name=${name} size="small" placeholder=${placeholder} value=${value} clearable>
        ${options.map(option => html`<sl-option value=${option.value}>${option.label}</sl-option>`)}
    </sl-select>`;
}

export const statusBar = tableId => html`<div class="status-bar" data-status-for=${tableId}></div>`;
