import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { stateOptions } from '../shared/states.js';
import { dataTable } from '../shared/table.js';
import { crumbs, filterSelect, searchInput, statusBar } from './links.js';
import { publisherColumns, publisherRowData } from './columns.js';

export default class PublishersPage extends Page {
    load() {
        return api.publishers();
    }

    title() {
        return 'Publishers';
    }

    template({ publishers }) {
        return html`
            ${crumbs(['Registry'], ['Publishers'])}
            <div class="page-header"><hgroup><h1>Publishers</h1>
                <p>Approved publishers and their signing keys.</p></hgroup></div>
            <reg-table-filter for="publishers" noun="publishers">
                ${searchInput('Filter by name or email…')}
                ${filterSelect('state', 'Any state', stateOptions('active', 'suspended'))}
            </reg-table-filter>
            ${dataTable({
                id: 'publishers',
                columns: publisherColumns,
                rows: publishers,
                rowData: publisherRowData,
                emptyMessage: 'No publishers yet. Approve an access request to add one.'
            })}
            ${statusBar('publishers')}`;
    }
}
