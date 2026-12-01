import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { paths } from '../shared/paths.js';
import { query } from '../shared/query.js';
import { dataTable } from '../shared/table.js';
import { crumbs } from './links.js';
import {
    extensionColumns,
    publisherColumns,
    submissionColumns
} from './columns.js';

const RESULT_LIMIT = 10;

function matches(record, needle) {
    return JSON.stringify(record).toLowerCase().includes(needle);
}

// Each result group searches one record kind and links to its full, filtered list.
const groups = [
    {
        title: 'Extensions',
        icon: 'puzzle',
        records: data => data.extensions.extensions,
        columns: extensionColumns(),
        more: q => paths.extensions({ q })
    },
    {
        title: 'Submissions',
        icon: 'inbox',
        records: data => data.submissions.submissions,
        columns: submissionColumns(),
        more: q => paths.submissions({ q, state: '' })
    },
    {
        title: 'Publishers',
        icon: 'people',
        records: data => data.publishers.publishers,
        columns: publisherColumns,
        more: q => paths.publishers({ q })
    }
];

function groupTemplate(group, data, q) {
    const needle = q.toLowerCase();
    const results = group.records(data).filter(record => matches(record, needle));
    if (!results.length) return '';
    return html`<section class="panel">
        <header><sl-icon name=${group.icon}></sl-icon><h2>${group.title}</h2>
            <sl-badge variant="neutral" pill>${results.length}</sl-badge>
            <sl-button size="small" variant="text" href=${group.more(q)}>Open in ${group.title}
                <sl-icon slot="suffix" name="arrow-right"></sl-icon></sl-button></header>
        ${dataTable({ columns: group.columns, rows: results.slice(0, RESULT_LIMIT) })}
    </section>`;
}

export default class SearchPage extends Page {
    get q() {
        return (query.get('q') ?? '').trim();
    }

    async load() {
        const [extensions, submissions, publishers] = await Promise.all([
            api.extensions(), api.submissions(), api.publishers()
        ]);
        return { extensions, submissions, publishers };
    }

    title() {
        return `Search: ${this.q}`;
    }

    template(data) {
        const sections = groups.map(group => groupTemplate(group, data, this.q));
        const found = sections.some(Boolean);
        return html`
            ${crumbs(['Search'])}
            <div class="page-header"><hgroup><h1>Search results</h1>
                <p>Results for <strong>${this.q}</strong> across extensions, submissions and publishers.</p></hgroup></div>
            ${found ? sections : html`<div class="page-state"><sl-icon name="search"></sl-icon><p>Nothing matches.</p></div>`}`;
    }
}
