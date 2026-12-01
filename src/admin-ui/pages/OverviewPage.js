import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { paths } from '../shared/paths.js';
import { session } from '../shared/session.js';
import { dataTable } from '../shared/table.js';
import { crumbs, publisherLink } from './links.js';
import { timeline } from './audit.js';

const PREVIEW_COUNT = 4;

function queueAction(entry) {
    if (session.isOwnPublisher(entry.publisherId))
        return html`<sl-button size="small" variant="primary"
            href=${paths.publisher(entry.publisherId, { tab: 'pending' })}>Approve batch</sl-button>`;
    return html`<sl-button size="small"
        href=${paths.submissions({ publisher: entry.publisherId, state: 'pending_review' })}>Review</sl-button>`;
}

const queueColumns = [
    { label: 'Publisher', render: entry => publisherLink(entry.publisherId, entry.publisherName) },
    {
        label: 'Submissions',
        className: 'wrap',
        render: entry => html`<small>${entry.submissions.slice(0, PREVIEW_COUNT).join(', ')}${
            entry.submissions.length > PREVIEW_COUNT ? ' …' : ''}</small>`
    },
    {
        label: 'Pending',
        className: 'num',
        render: entry => html`<sl-badge variant="warning" pill>${entry.submissions.length}</sl-badge>`
    },
    { label: '', className: 'row-actions', render: queueAction }
];

function stat(label, value, href, needsAttention) {
    return html`<a href=${href} class=${needsAttention && value ? 'attention' : ''}>
        <small>${label}</small><strong>${value}</strong></a>`;
}

export default class OverviewPage extends Page {
    load() {
        return api.summary();
    }

    title() {
        return 'Overview';
    }

    template(summary) {
        return html`
            ${crumbs(['Review'], ['Overview'])}
            <div class="page-header"><hgroup><h1>Overview</h1>
                <p>What needs your attention in the registry.</p></hgroup></div>
            <div class="stats">
                ${stat('Pending submissions', summary.pendingSubmissions, paths.submissions(), true)}
                ${stat('Access requests', summary.pendingAccessRequests, paths.accessRequests(), true)}
                ${stat('Extensions', summary.extensions, paths.extensions(), false)}
                ${stat('Publishers', summary.publishers, paths.publishers(), false)}
            </div>
            <div class="columns">
                <section class="panel">
                    <header><h2>Review queue by publisher</h2>
                        <sl-button size="small" variant="text" href=${paths.submissions()}>All submissions
                            <sl-icon slot="suffix" name="arrow-right"></sl-icon></sl-button></header>
                    ${dataTable({
                        columns: queueColumns,
                        rows: summary.reviewQueue,
                        emptyMessage: 'Nothing is waiting for review.'
                    })}
                </section>
                <section class="panel">
                    <header><h2>Recent activity</h2>
                        <sl-button size="small" variant="text" href=${paths.audit()}>Audit log</sl-button></header>
                    ${timeline(summary.recentActivity)}
                </section>
            </div>`;
    }
}
