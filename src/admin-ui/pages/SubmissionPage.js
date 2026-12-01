import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { ask } from '../shared/dialogs.js';
import { paths } from '../shared/paths.js';
import { relativeTime } from '../shared/format.js';
import { crumbs, extensionLink, publisherLink } from './links.js';
import { timeline } from './audit.js';
import { manifestComparison } from './manifest.js';

function extensionPanel(extension, submission) {
    if (!extension)
        return html`<section class="panel"><header><h3>Extension</h3></header>
            <p><code>${submission.extensionId}</code> <span class="tag">new</span></p>
            <p class="muted">Approving this submission creates the extension.</p></section>`;
    return html`<section class="panel"><header><h3>Extension</h3></header>
        <dl class="details">
            <dt>ID</dt><dd>${extensionLink(extension.id)}</dd>
            <dt>Type</dt><dd>${extension.type}</dd>
            <dt>Game</dt><dd>${extension.gameId ?? '—'}</dd>
            <dt>Latest</dt><dd>${extension.latestRelease
                ? html`<code>${extension.latestRelease.version}</code> <reg-state state=${extension.latestRelease.state}></reg-state>`
                : '—'}</dd>
        </dl></section>`;
}

function publisherPanel(publisher) {
    return html`<section class="panel"><header><h3>Publisher</h3></header>
        <dl class="details">
            <dt>Name</dt><dd>${publisherLink(publisher.id, publisher.displayName)}</dd>
            <dt>State</dt><dd><reg-state state=${publisher.state}></reg-state></dd>
            <dt>Releases</dt><dd>${publisher.releaseCount} across ${publisher.extensionCount} extensions</dd>
            <dt>Pending</dt><dd>${publisher.pendingCount}</dd>
        </dl></section>`;
}

function outcomePanel(submission) {
    if (submission.state === 'pending_review') return '';
    return html`<section class="panel"><header><h2>Outcome</h2></header>
        <dl class="details">
            <dt>State</dt><dd><reg-state state=${submission.state}></reg-state></dd>
            ${submission.reviewedBy ? html`<dt>Reviewed by</dt><dd>${submission.reviewedBy}</dd>` : ''}
            ${submission.notes ? html`<dt>Notes</dt><dd>${submission.notes}</dd>` : ''}
            ${submission.state === 'approved'
                ? html`<dt>Release</dt><dd><a href=${paths.extension(submission.extensionId)}>${submission.extensionId} ${submission.version}</a></dd>`
                : ''}
        </dl></section>`;
}

function reviewPanel(submission) {
    if (submission.state !== 'pending_review') return '';
    return html`<section class="panel">
        <header><sl-icon name="shield-check"></sl-icon><h2>Review artifact</h2></header>
        <reg-artifact-review></reg-artifact-review>
    </section>`;
}

export default class SubmissionPage extends Page {
    bind() {
        this.handleEvents('click', { reject: () => this.reject() });
        this.on('artifact-approve', event => this.approve(event.detail));
    }

    get submission() {
        return this.data.submission;
    }

    load() {
        return api.submission(this.params.id);
    }

    title({ submission }) {
        return `${submission.extensionId} ${submission.version}`;
    }

    afterRender({ submission }) {
        this.querySelector('reg-artifact-review')?.show(submission);
    }

    approve({ reviewedHash, notes }) {
        const { id, extensionId, version } = this.submission;
        return this.perform(
            () => api.approveSubmission(id, { reviewedHash, notes }),
            `Published ${extensionId} ${version}.`
        );
    }

    async reject() {
        const { id, extensionId, version } = this.submission;
        const result = await ask({
            label: `Reject ${extensionId} ${version}?`,
            fields: [{ name: 'notes', type: 'textarea', label: 'Reason', help: 'Shown to the publisher.', required: true }],
            confirmLabel: 'Reject',
            variant: 'danger'
        });
        if (!result) return;
        await this.perform(() => api.rejectSubmission(id, result), `Rejected ${extensionId} ${version}.`);
    }

    template({ submission, publisher, extension, activity }) {
        const label = `${submission.extensionId} ${submission.version}`;
        return html`
            ${crumbs(['Review'], ['Submissions', paths.submissions()], [label])}
            <div class="page-header">
                <hgroup>
                    <h1>${submission.extensionId} <code>${submission.version}</code>
                        <reg-state state=${submission.state}></reg-state></h1>
                    <p>${submission.type} ${extension ? 'update' : 'submission'} from
                        ${publisherLink(publisher.id, publisher.displayName)} · submitted
                        ${relativeTime(submission.created)} · <code>${submission.id}</code></p>
                </hgroup>
                ${submission.state === 'pending_review' ? html`<div class="actions">
                    <sl-button size="small" variant="danger" outline data-click-action="reject">
                        <sl-icon slot="prefix" name="x-lg"></sl-icon>Reject…</sl-button></div>` : ''}
            </div>
            <div class="columns">
                <div class="stack">
                    ${reviewPanel(submission)}
                    ${outcomePanel(submission)}
                    ${manifestComparison(submission.metadata, extension)}
                </div>
                <div class="stack">
                    ${publisherPanel(publisher)}
                    ${extensionPanel(extension, submission)}
                    <section class="panel"><header><h3>Activity</h3></header>${timeline(activity)}</section>
                </div>
            </div>`;
    }
}
