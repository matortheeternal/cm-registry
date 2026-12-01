import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { optionsFrom } from '../shared/format.js';
import { typeOptions } from '../shared/states.js';
import { dataTable } from '../shared/table.js';
import { crumbs, filterSelect, searchInput, statusBar } from './links.js';
import { extensionColumns, extensionRowData } from './columns.js';

export default class ExtensionsPage extends Page {
    load() {
        return api.extensions();
    }

    title() {
        return 'Extensions';
    }

    template({ extensions }) {
        return html`
            ${crumbs(['Registry'], ['Extensions'])}
            <div class="page-header"><hgroup><h1>Extensions</h1>
                <p>Everything released to the catalog.</p></hgroup></div>
            <reg-table-filter for="extensions" noun="extensions">
                ${searchInput('Filter by id, name or publisher…')}
                ${filterSelect('type', 'Any type', typeOptions)}
                ${filterSelect('game', 'Any game', optionsFrom(extensions, 'gameId'))}
                ${filterSelect('publisher', 'Any publisher', optionsFrom(extensions, 'publisherId', 'publisherName'))}
            </reg-table-filter>
            ${dataTable({
                id: 'extensions',
                columns: extensionColumns(),
                rows: extensions,
                rowData: extensionRowData,
                emptyMessage: 'No extensions have been released yet.'
            })}
            ${statusBar('extensions')}`;
    }
}
