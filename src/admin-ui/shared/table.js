import { html } from './html.js';

const UPPERCASE = /[A-Z]/g;
const dataAttribute = name => `data-${name.replace(UPPERCASE, letter => `-${letter.toLowerCase()}`)}`;

function rowAttributes(values) {
    return Object.entries(values)
        .map(([name, value]) => html` ${dataAttribute(name)}=${value ?? ''}`);
}

function selectCell(row, selectable, label) {
    if (!selectable) return '';
    const enabled = selectable(row);
    return html`<td class="select"><sl-checkbox data-select aria-label=${`Select ${label(row)}`}
        ${enabled ? '' : html`disabled`}></sl-checkbox></td>`;
}

/*
 * Renders a table from column definitions: { label, className, render(row) }.
 * `rowData` supplies data-* attributes that <reg-table-filter> matches against;
 * `selectable` adds a checkbox column for <reg-bulk-actions>.
 */
export function dataTable({
    id,
    columns,
    rows,
    rowData = () => ({}),
    selectable = null,
    rowLabel = () => '',
    emptyMessage = 'Nothing here yet.'
}) {
    const selectHead = selectable
        ? html`<th class="select"><sl-checkbox data-select-all aria-label="Select all visible"></sl-checkbox></th>`
        : '';
    return html`
        <div class="table-wrap ${rows.length ? '' : 'is-empty'}">
            <table class="data" id=${id ?? ''}>
                <thead><tr>${selectHead}${columns.map(column =>
                    html`<th class=${column.className ?? ''}>${column.label}</th>`)}</tr></thead>
                <tbody>${rows.map(row => html`
                    <tr${rowAttributes(rowData(row))}>
                        ${selectCell(row, selectable, rowLabel)}
                        ${columns.map(column =>
                            html`<td class=${column.className ?? ''}>${column.render(row)}</td>`)}
                    </tr>`)}
                </tbody>
            </table>
            <div class="empty-state" data-empty-message=${emptyMessage}>
                <sl-icon name="inbox"></sl-icon><p>${emptyMessage}</p>
            </div>
        </div>`;
}
