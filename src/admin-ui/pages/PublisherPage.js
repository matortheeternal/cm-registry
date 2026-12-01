import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { ask } from '../shared/dialogs.js';
import { date, plural, relativeTime } from '../shared/format.js';
import { paths } from '../shared/paths.js';
import { query } from '../shared/query.js';
import { session } from '../shared/session.js';
import { stateOptions, typeOptions } from '../shared/states.js';
import { dataTable } from '../shared/table.js';
import { crumbs, filterSelect, searchInput, statusBar, youTag } from './links.js';
import {
    extensionColumns,
    extensionRowData,
    isApprovable,
    submissionColumns,
    submissionLabel,
    submissionRowData
} from './columns.js';
import { bindBulkReview, bulkReviewControls } from './bulkReview.js';
import { timeline } from './audit.js';

const OUTSTANDING = new Set(['pending_review', 'awaiting_upload']);

const keyColumns = [
    { label: 'Fingerprint', render: key => html`<reg-hash value=${key.fingerprint}></reg-hash>` },
    { label: 'Label', render: key => key.label || html`<span class="muted">—</span>` },
    { label: 'Added', render: key => date(key.created) },
    {
        label: 'Status',
        render: key => key.revoked
            ? html`<reg-state state="revoked"></reg-state> <small>${relativeTime(key.revoked)}</small>`
            : html`<reg-state state="active"></reg-state>`
    },
    {
        label: '',
        className: 'row-actions',
        render: key => key.revoked ? '' : html`<sl-button size="small" variant="danger" outline
            data-click-action="revoke-key" data-fingerprint=${key.fingerprint}>Revoke</sl-button>`
    }
];

function pendingAlert(publisher, pendingCount) {
    if (!pendingCount) return '';
    const own = session.isOwnPublisher(publisher.id);
    return html`<sl-alert variant="primary" open>
        <sl-icon slot="icon" name="info-circle"></sl-icon>
        <strong>${plural(pendingCount, 'submission')} ${pendingCount === 1 ? 'is' : 'are'} ready for review.</strong>
        ${own
            ? 'Since you built these yourself, you can approve them together. Each is approved against the hash the server verified at upload.'
            : 'Select several to approve them together, or open one to inspect its artifact first.'}
    </sl-alert>`;
}

function tab(name, label, count, variant = 'neutral') {
    const badge = count ? html` <sl-badge variant=${variant} pill>${count}</sl-badge>` : '';
    return html`<sl-tab slot="nav" panel=${name}>${label}${badge}</sl-tab>`;
}

export default class PublisherPage extends Page {
    bind() {
        bindBulkReview(this, () => this.data.submissions);
        this.handleEvents('click', {
            'set-state': () => this.toggleState(),
            'recover-key': () => this.registerRecoveryKey(),
            'revoke-key': (event, button) => this.revokeKey(button.dataset.fingerprint)
        });
        this.on('sl-tab-show', event => query.set({ tab: event.detail.name }));
    }

    get publisher() {
        return this.data.publisher;
    }

    load() {
        return api.publisher(this.params.id);
    }

    title({ publisher }) {
        return publisher.displayName;
    }

    async afterRender() {
        const group = this.querySelector('sl-tab-group');
        await customElements.whenDefined('sl-tab-group');
        await group.updateComplete;
        group.show(query.get('tab') ?? 'pending');
    }

    async toggleState() {
        const { id, displayName, state } = this.publisher;
        const suspending = state === 'active';
        const result = await ask({
            label: suspending ? `Suspend ${displayName}?` : `Reactivate ${displayName}?`,
            message: suspending
                ? 'Suspending blocks new submissions and approvals. Published releases stay available.'
                : 'The publisher will be able to submit and have submissions approved again.',
            confirmLabel: suspending ? 'Suspend' : 'Reactivate',
            variant: suspending ? 'danger' : 'primary'
        });
        if (!result) return;
        const next = suspending ? 'suspended' : 'active';
        await this.perform(() => api.setPublisherState(id, next), `${displayName} is now ${next}.`);
    }

    async registerRecoveryKey() {
        const result = await ask({
            label: 'Register recovery key',
            fields: [
                { name: 'publicKey', label: 'Public key (base64)', help: 'Raw Ed25519 public key, verified out-of-band.', required: true },
                { name: 'notes', type: 'textarea', label: 'Identity verification evidence', help: 'At least 10 characters. Stored in the audit log.', required: true, minlength: 10 },
                { name: 'verified', type: 'checkbox', label: 'I have independently verified this publisher\'s identity', required: true }
            ],
            confirmLabel: 'Register key'
        });
        if (!result) return;
        const { publicKey, notes } = result;
        await this.perform(
            () => api.registerRecoveryKey(this.publisher.id, { publicKey, notes }),
            'Recovery key registered.'
        );
    }

    async revokeKey(fingerprint) {
        const result = await ask({
            label: 'Revoke key?',
            message: 'The key will no longer be able to sign requests. This cannot be undone.',
            confirmLabel: 'Revoke',
            variant: 'danger'
        });
        if (!result) return;
        await this.perform(() => api.revokeKey(fingerprint), 'Key revoked.');
    }

    headerTemplate(publisher) {
        const suspended = publisher.state === 'suspended';
        return html`<div class="page-header">
            <hgroup>
                <h1>${publisher.displayName}${youTag(publisher.id)} <reg-state state=${publisher.state}></reg-state></h1>
                <p>${publisher.email ?? 'No email'} · Publisher since ${date(publisher.created)} · <code>${publisher.id}</code></p>
            </hgroup>
            <div class="actions">
                <sl-button size="small" data-click-action="recover-key">
                    <sl-icon slot="prefix" name="key"></sl-icon>Register recovery key</sl-button>
                <sl-button size="small" variant=${suspended ? 'primary' : 'danger'} outline data-click-action="set-state">
                    <sl-icon slot="prefix" name=${suspended ? 'play-circle' : 'slash-circle'}></sl-icon>${suspended ? 'Reactivate' : 'Suspend'}</sl-button>
            </div>
        </div>`;
    }

    template({ publisher, keys, extensions, submissions, activity }) {
        const outstanding = submissions.filter(submission => OUTSTANDING.has(submission.state));
        const history = submissions.filter(submission => !OUTSTANDING.has(submission.state));
        const pendingCount = outstanding.filter(isApprovable).length;
        return html`
            ${crumbs(['Registry'], ['Publishers', paths.publishers()], [publisher.displayName])}
            ${this.headerTemplate(publisher)}
            <sl-tab-group>
                ${tab('pending', 'Pending', pendingCount, 'warning')}
                ${tab('extensions', 'Extensions', extensions.length)}
                ${tab('history', 'Submission history', history.length)}
                ${tab('keys', 'Keys', keys.length)}
                ${tab('activity', 'Activity')}

                <sl-tab-panel name="pending"><div class="stack">
                    ${pendingAlert(publisher, pendingCount)}
                    <reg-table-filter for="pending" noun="submissions" param-prefix="pending-">
                        ${searchInput('Filter pending submissions…')}
                        ${filterSelect('type', 'Any type', typeOptions)}
                    </reg-table-filter>
                    ${dataTable({
                        id: 'pending',
                        columns: submissionColumns({ showPublisher: false }),
                        rows: outstanding,
                        rowData: submissionRowData,
                        selectable: isApprovable,
                        rowLabel: submissionLabel,
                        emptyMessage: 'No submissions are waiting for review.'
                    })}
                    ${statusBar('pending')}
                    ${bulkReviewControls('pending')}
                </div></sl-tab-panel>

                <sl-tab-panel name="extensions"><div class="stack">
                    <reg-table-filter for="publisher-extensions" noun="extensions" param-prefix="extensions-">
                        ${searchInput('Filter extensions…')}
                        ${filterSelect('type', 'Any type', typeOptions)}
                    </reg-table-filter>
                    ${dataTable({
                        id: 'publisher-extensions',
                        columns: extensionColumns({ showPublisher: false }),
                        rows: extensions,
                        rowData: extensionRowData,
                        emptyMessage: 'This publisher has no released extensions.'
                    })}
                    ${statusBar('publisher-extensions')}
                </div></sl-tab-panel>

                <sl-tab-panel name="history"><div class="stack">
                    <reg-table-filter for="history" noun="submissions" param-prefix="history-">
                        ${searchInput('Filter history…')}
                        ${filterSelect('state', 'Any state', stateOptions('approved', 'rejected', 'withdrawn'))}
                    </reg-table-filter>
                    ${dataTable({
                        id: 'history',
                        columns: submissionColumns({ showPublisher: false }),
                        rows: history,
                        rowData: submissionRowData,
                        emptyMessage: 'No reviewed submissions yet.'
                    })}
                    ${statusBar('history')}
                </div></sl-tab-panel>

                <sl-tab-panel name="keys">
                    ${dataTable({ columns: keyColumns, rows: keys, emptyMessage: 'No keys.' })}
                </sl-tab-panel>

                <sl-tab-panel name="activity">
                    <section class="panel">${timeline(activity)}</section>
                </sl-tab-panel>
            </sl-tab-group>`;
    }
}
