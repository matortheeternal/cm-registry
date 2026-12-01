import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { ask } from '../shared/dialogs.js';
import { plural, relativeTime } from '../shared/format.js';
import { paths } from '../shared/paths.js';
import { stateOptions } from '../shared/states.js';
import { dataTable } from '../shared/table.js';
import { crumbs, filterSelect, searchInput, statusBar } from './links.js';

const reviewedColumns = [
    {
        label: 'Requester',
        render: request => html`<strong>${request.displayName}</strong><small>${request.email ?? 'no email'}</small>`
    },
    { label: 'Outcome', render: request => html`<reg-state state=${request.state}></reg-state>` },
    {
        label: 'Publisher',
        render: request => request.publisherId
            ? html`<a href=${paths.publisher(request.publisherId)}>View</a>`
            : html`<span class="muted">—</span>`
    },
    { label: 'Description', className: 'wrap', render: request => html`<small>${request.description}</small>` },
    { label: 'Notes', className: 'wrap', render: request => html`<small>${request.notes ?? ''}</small>` },
    { label: 'Requested', render: request => relativeTime(request.created) }
];

function requestCard(request) {
    return html`<section class="panel">
        <header><sl-icon name="person-plus"></sl-icon><h2>${request.displayName}</h2>
            <small>requested ${relativeTime(request.created)}</small></header>
        <dl class="details">
            <dt>Email</dt><dd>${request.email ?? '—'}</dd>
            <dt>Key fingerprint</dt><dd><reg-hash value=${request.fingerprint}></reg-hash></dd>
            <dt>Description</dt><dd>${request.description}</dd>
        </dl>
        <div class="actions">
            <sl-button size="small" variant="success" data-click-action="approve" data-id=${request.id}>
                <sl-icon slot="prefix" name="check2"></sl-icon>Approve</sl-button>
            <sl-button size="small" variant="danger" outline data-click-action="reject" data-id=${request.id}>Reject…</sl-button>
        </div>
    </section>`;
}

export default class AccessRequestsPage extends Page {
    bind() {
        this.handleEvents('click', {
            approve: (event, button) => this.approve(button.dataset.id),
            reject: (event, button) => this.reject(button.dataset.id)
        });
    }

    load() {
        return api.accessRequests();
    }

    title() {
        return 'Access requests';
    }

    request(id) {
        return this.data.accessRequests.find(request => request.id === id);
    }

    async approve(id) {
        const request = this.request(id);
        const result = await ask({
            label: `Approve ${request.displayName}?`,
            message: 'This creates a publisher account that can sign submissions with the requester\'s key.',
            confirmLabel: 'Approve',
            variant: 'success'
        });
        if (!result) return;
        await this.perform(() => api.approveAccessRequest(id), `${request.displayName} is now a publisher.`);
    }

    async reject(id) {
        const request = this.request(id);
        const result = await ask({
            label: `Reject ${request.displayName}?`,
            fields: [{ name: 'notes', type: 'textarea', label: 'Notes', help: 'Shown to the requester.' }],
            confirmLabel: 'Reject',
            variant: 'danger'
        });
        if (!result) return;
        await this.perform(() => api.rejectAccessRequest(id, result), `Rejected ${request.displayName}.`);
    }

    template({ accessRequests }) {
        const pending = accessRequests.filter(request => request.state === 'pending');
        const reviewed = accessRequests.filter(request => request.state !== 'pending');
        return html`
            ${crumbs(['Review'], ['Access requests'])}
            <div class="page-header"><hgroup><h1>Access requests</h1>
                <p>${pending.length ? `${plural(pending.length, 'person')} waiting to become publishers.` : 'Nobody is waiting for access.'}</p>
            </hgroup></div>
            ${pending.map(requestCard)}
            <h2>Reviewed</h2>
            <reg-table-filter for="access-history" noun="requests">
                ${searchInput('Filter reviewed requests…')}
                ${filterSelect('state', 'Any outcome', stateOptions('approved', 'rejected'))}
            </reg-table-filter>
            ${dataTable({
                id: 'access-history',
                columns: reviewedColumns,
                rows: reviewed,
                rowData: request => ({ state: request.state, search: request.fingerprint }),
                emptyMessage: 'No requests have been reviewed yet.'
            })}
            ${statusBar('access-history')}`;
    }
}
