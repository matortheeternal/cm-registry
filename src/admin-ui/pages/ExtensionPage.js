import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { ask } from '../shared/dialogs.js';
import { bytes, date, relativeTime } from '../shared/format.js';
import { paths } from '../shared/paths.js';
import { extensionTypes } from '../shared/states.js';
import { dataTable } from '../shared/table.js';
import { crumbs, publisherLink } from './links.js';
import { submissionColumns, submissionRowData } from './columns.js';

// Version state changes offered in each version's menu.
const versionActions = {
    deprecated: {
        label: 'Deprecate…',
        icon: 'archive',
        available: version => version.state === 'published',
        dialog: version => ({
            label: `Deprecate ${version.version}?`,
            fields: [{ name: 'notes', type: 'textarea', label: 'Reason', help: 'Shown in the catalog next to this version.' }],
            confirmLabel: 'Deprecate',
            variant: 'warning'
        })
    },
    revoked: {
        label: 'Revoke…',
        icon: 'exclamation-octagon',
        available: version => version.state !== 'revoked',
        dialog: version => ({
            label: `Revoke ${version.version}?`,
            message: 'Revoking is permanent: the package stops being downloadable and the version cannot be republished.',
            fields: [{ name: 'notes', type: 'textarea', label: 'Reason' }],
            confirmLabel: 'Revoke permanently',
            variant: 'danger'
        })
    }
};

function versionMenu(version) {
    const items = Object.entries(versionActions).map(([state, action]) => html`
        <sl-menu-item value=${state} ${action.available(version) ? '' : html`disabled`}>
            <sl-icon slot="prefix" name=${action.icon}></sl-icon>${action.label}</sl-menu-item>`);
    const download = version.state === 'revoked' ? '' : html`
        <sl-menu-item value="download"><sl-icon slot="prefix" name="download"></sl-icon>Download</sl-menu-item>
        <sl-divider></sl-divider>`;
    return html`<sl-dropdown placement="bottom-end" hoist data-version=${version.version}>
        <sl-icon-button slot="trigger" name="three-dots" label="Version actions"></sl-icon-button>
        <sl-menu>${download}${items}</sl-menu>
    </sl-dropdown>`;
}

const versionColumns = [
    { label: 'Version', render: version => html`<code>${version.version}</code>` },
    { label: 'State', render: version => html`<reg-state state=${version.state}></reg-state>` },
    { label: 'SHA-256', render: version => html`<reg-hash value=${version.sha256}></reg-hash>` },
    { label: 'Size', className: 'num', render: version => bytes(version.size) },
    { label: 'Published', render: version => relativeTime(version.published) },
    { label: 'Notes', className: 'wrap', render: version => html`<small>${version.notes ?? ''}</small>` },
    { label: '', className: 'row-actions', render: versionMenu }
];

function pendingAlert(submissions) {
    const pending = submissions.filter(submission => submission.state === 'pending_review');
    if (!pending.length) return '';
    return html`<sl-alert variant="warning" open>
        <sl-icon slot="icon" name="hourglass-split"></sl-icon>
        Pending review: ${pending.map((submission, index) => html`${index ? ', ' : ''}<a
            href=${paths.submission(submission.id)}><strong>${submission.version}</strong></a>`)}
    </sl-alert>`;
}

function requirements(compatibility) {
    const entries = Object.entries(compatibility ?? {});
    if (!entries.length) return '—';
    return entries.map(([name, range]) => html`<code>${name} ${range}</code><br>`);
}

export default class ExtensionPage extends Page {
    bind() {
        this.on('sl-select', event => {
            const dropdown = event.target.closest('sl-dropdown');
            this.versionAction(dropdown.dataset.version, event.detail.item.value);
        });
    }

    load() {
        return api.extension(this.params.id);
    }

    title({ extension }) {
        return extension.id;
    }

    async versionAction(versionNumber, actionName) {
        const version = this.data.versions.find(candidate => candidate.version === versionNumber);
        if (actionName === 'download') return open(paths.package(version.submissionId), '_blank');
        const action = versionActions[actionName];
        const result = await ask(action.dialog(version));
        if (!result) return;
        await this.perform(
            () => api.setVersionState(this.data.extension.id, version.version, {
                state: actionName,
                notes: result.notes ?? ''
            }),
            `${this.data.extension.id} ${version.version} is now ${actionName}.`
        );
    }

    template({ extension, versions, submissions }) {
        const type = extensionTypes[extension.type];
        return html`
            ${crumbs(['Registry'], ['Extensions', paths.extensions()], [extension.id])}
            <div class="page-header"><hgroup>
                <h1><sl-icon name=${type.icon}></sl-icon>${extension.id}
                    ${extension.latestRelease ? html`<code>${extension.latestRelease.version}</code>` : ''}</h1>
                <p>${extension.name ?? extension.id} · ${extension.type}${extension.gameId ? ` for ${extension.gameId}` : ''}
                    · by ${publisherLink(extension.publisherId, extension.publisherName)}</p>
            </hgroup></div>
            ${pendingAlert(submissions)}
            <section class="panel">
                <header><h2>Versions</h2></header>
                ${dataTable({ columns: versionColumns, rows: versions, emptyMessage: 'No versions.' })}
            </section>
            <section class="panel">
                <header><h2>Catalog metadata</h2></header>
                <dl class="details">
                    <dt>ID</dt><dd><code>${extension.id}</code></dd>
                    <dt>Type</dt><dd>${extension.type}</dd>
                    <dt>Game</dt><dd>${extension.gameId ?? '—'}</dd>
                    <dt>Description</dt><dd>${extension.description ?? '—'}</dd>
                    <dt>First published</dt><dd>${date(extension.firstPublished)}</dd>
                    <dt>Requires</dt><dd>${requirements(extension.metadata.compatibility)}</dd>
                </dl>
                <sl-details summary="Raw metadata"><pre><code>${JSON.stringify(extension.metadata, null, 2)}</code></pre></sl-details>
            </section>
            <section class="panel">
                <header><h2>Submissions</h2></header>
                ${dataTable({
                    columns: submissionColumns({ showPublisher: false }),
                    rows: submissions,
                    rowData: submissionRowData,
                    emptyMessage: 'No submissions.'
                })}
            </section>`;
    }
}
