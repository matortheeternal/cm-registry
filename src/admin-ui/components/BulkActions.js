import Component from './Component.js';
import { html, render } from '../shared/html.js';

/*
 * <reg-bulk-actions for="table-id"> tracks checkbox selection in a table and shows a
 * sticky action bar. Choosing an action emits "bulk-action" with the selected rows.
 */
export default class BulkActions extends Component {
    connectedCallback() {
        render(this, html`
            <strong data-count>0 selected</strong>
            <sl-button size="small" variant="text" data-click-action="clear">Clear</sl-button>
            <sl-button size="small" variant="danger" outline data-click-action="reject">
                <sl-icon slot="prefix" name="x-lg"></sl-icon>Reject…</sl-button>
            <sl-button size="small" variant="success" data-click-action="approve">
                <sl-icon slot="prefix" name="check2-all"></sl-icon>Approve…</sl-button>`);
        this.on('sl-change', event => this.onCheckboxChange(event), this.table);
        this.on('rows-filtered', () => this.update(), this.table);
        this.handleEvents('click', {
            clear: () => this.clear(),
            approve: () => this.request('approve'),
            reject: () => this.request('reject')
        });
        customElements.whenDefined('sl-checkbox').then(() => this.update());
    }

    get table() {
        return document.getElementById(this.getAttribute('for'));
    }

    get selectAll() {
        return this.table.querySelector('[data-select-all]');
    }

    get countLabel() {
        return this.querySelector('[data-count]');
    }

    get rowCheckboxes() {
        return [...this.table.querySelectorAll('tbody [data-select]')]
            .filter(box => !box.disabled && !box.closest('tr').hidden);
    }

    get selectedRows() {
        return this.rowCheckboxes.filter(box => box.checked).map(box => box.closest('tr'));
    }

    onCheckboxChange(event) {
        if (event.target.matches('[data-select-all]'))
            for (const box of this.rowCheckboxes) box.checked = event.target.checked;
        this.update();
    }

    update() {
        const total = this.rowCheckboxes.length;
        const count = this.selectedRows.length;
        this.setAttribute('count', count);
        this.countLabel.textContent = `${count} selected`;
        this.selectAll.checked = total > 0 && count === total;
        this.selectAll.indeterminate = count > 0 && count < total;
        this.selectAll.disabled = total === 0;
    }

    clear() {
        for (const box of this.rowCheckboxes) box.checked = false;
        this.update();
    }

    request(action) {
        this.emit('bulk-action', { action, rows: this.selectedRows });
    }
}
