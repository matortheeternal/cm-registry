import Component from './Component.js';
import { query } from '../shared/query.js';

/*
 * <reg-table-filter for="table-id" noun="submissions" [param-prefix="pending-"]>
 * Filters a table's rows using its named descendant controls. A control named "q"
 * matches row text; any other name matches the row's data attribute of that name.
 * Control values are mirrored to the URL so filters survive reloads and links.
 */
export default class TableFilter extends Component {
    async connectedCallback() {
        this.on('sl-input', () => this.update());
        this.on('sl-change', () => this.update());
        this.on('sl-clear', () => queueMicrotask(() => this.update()));
        await Promise.all(['sl-input', 'sl-select'].map(name => customElements.whenDefined(name)));
        this.restore();
        this.apply();
    }

    get table() {
        return document.getElementById(this.getAttribute('for'));
    }

    get wrapper() {
        return this.table.closest('.table-wrap');
    }

    get emptyMessage() {
        return this.wrapper.querySelector('.empty-state p');
    }

    get statusBar() {
        return document.querySelector(`[data-status-for="${this.getAttribute('for')}"]`);
    }

    get rows() {
        return [...this.table.tBodies[0].rows];
    }

    get controls() {
        return [...this.querySelectorAll('[name]')];
    }

    parameter(control) {
        return (this.getAttribute('param-prefix') ?? '') + control.name;
    }

    restore() {
        for (const control of this.controls) {
            const parameter = this.parameter(control);
            if (query.has(parameter)) control.value = query.get(parameter);
        }
    }

    update() {
        const values = {};
        for (const control of this.controls) values[this.parameter(control)] = control.value;
        query.set(values);
        this.apply();
    }

    matches(row) {
        for (const control of this.controls) {
            const value = String(control.value ?? '').trim().toLowerCase();
            if (!value) continue;
            if (control.name === 'q' && !row.textContent.toLowerCase().includes(value)
                && !(row.dataset.search ?? '').toLowerCase().includes(value)) return false;
            if (control.name !== 'q' && (row.dataset[control.name] ?? '').toLowerCase() !== value)
                return false;
        }
        return true;
    }

    apply() {
        const rows = this.rows;
        let shown = 0;
        for (const row of rows) {
            row.hidden = !this.matches(row);
            if (!row.hidden) shown++;
        }
        this.wrapper.classList.toggle('is-empty', shown === 0);
        if (rows.length) this.emptyMessage.textContent = `No ${this.getAttribute('noun')} match these filters.`;
        if (this.statusBar) this.statusBar.textContent = `Showing ${shown} / ${rows.length} ${this.getAttribute('noun')}`;
        this.table.dispatchEvent(new CustomEvent('rows-filtered', { bubbles: true }));
    }
}
