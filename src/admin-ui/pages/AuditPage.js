import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { ask } from '../shared/dialogs.js';
import { auditCategories } from '../shared/states.js';
import { dataTable } from '../shared/table.js';
import { crumbs, filterSelect, searchInput, statusBar } from './links.js';
import { auditColumns, auditRowData } from './audit.js';

const CATEGORIES = Object.keys(auditCategories).map(name => ({ value: name, label: name }));

export default class AuditPage extends Page {
    bind() {
        this.handleEvents('click', {
            details: (event, button) => this.showDetails(Number(button.dataset.eventId))
        });
    }

    load() {
        return api.audit();
    }

    title() {
        return 'Audit log';
    }

    showDetails(id) {
        const event = this.data.events.find(candidate => candidate.id === id);
        return ask({
            label: event.action,
            message: html`<pre>${JSON.stringify({ actor: event.actor, target: event.target.id, details: event.details }, null, 2)}</pre>`,
            confirmLabel: 'Close',
            cancelLabel: ''
        });
    }

    template({ events }) {
        return html`
            ${crumbs(['System'], ['Audit log'])}
            <div class="page-header"><hgroup><h1>Audit log</h1>
                <p>Administrative and publisher actions, newest first.</p></hgroup></div>
            <reg-table-filter for="audit" noun="events">
                ${searchInput('Filter by action, target or actor…')}
                ${filterSelect('category', 'Any category', CATEGORIES)}
            </reg-table-filter>
            ${dataTable({
                id: 'audit',
                columns: auditColumns,
                rows: events,
                rowData: auditRowData,
                emptyMessage: 'No events yet.'
            })}
            ${statusBar('audit')}`;
    }
}
