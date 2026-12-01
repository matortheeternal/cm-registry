import { html, render } from './html.js';

function fieldTemplate(field) {
    if (field.type === 'checkbox')
        return html`<sl-checkbox name=${field.name} ${field.required ? html`required` : ''}>${field.label}</sl-checkbox>`;
    if (field.type === 'textarea')
        return html`<sl-textarea name=${field.name} label=${field.label} help-text=${field.help ?? ''}
            rows="3" resize="auto" minlength=${field.minlength ?? 0}
            ${field.required ? html`required` : ''}></sl-textarea>`;
    return html`<sl-input name=${field.name} label=${field.label} help-text=${field.help ?? ''}
        ${field.required ? html`required` : ''}></sl-input>`;
}

function fieldValue(element) {
    return element.localName === 'sl-checkbox' ? element.checked : element.value.trim();
}

function createDialog({ label, message, fields, confirmLabel, variant, cancelLabel }) {
    const dialog = document.createElement('sl-dialog');
    dialog.label = label;
    render(dialog, html`
        <form class="stack" id="dialog-form">
            ${message ? html`<div>${message}</div>` : ''}
            ${fields.map(fieldTemplate)}
        </form>
        ${cancelLabel ? html`<sl-button slot="footer" data-dismiss>${cancelLabel}</sl-button>` : ''}
        <sl-button slot="footer" variant=${variant} type="submit" form="dialog-form">${confirmLabel}</sl-button>`);
    document.body.append(dialog);
    return dialog;
}

function collect(dialog) {
    const values = {};
    for (const element of dialog.querySelectorAll('[name]'))
        values[element.getAttribute('name')] = fieldValue(element);
    return values;
}

// Shows a simple dialog. Resolves with field values, or null when dismissed.
export async function ask({
    label,
    message = '',
    fields = [],
    confirmLabel = 'OK',
    variant = 'primary',
    cancelLabel = 'Cancel'
}) {
    const dialog = createDialog({ label, message, fields, confirmLabel, variant, cancelLabel });
    // The autoloader defines Shoelace elements once they first appear in the document.
    await customElements.whenDefined('sl-dialog');
    return new Promise(resolve => {
        let result = null;
        dialog.querySelector('form').addEventListener('submit', event => {
            event.preventDefault();
            result = collect(dialog);
            dialog.hide();
        });
        dialog.querySelector('[data-dismiss]')?.addEventListener('click', () => dialog.hide());
        dialog.addEventListener('sl-after-hide', event => {
            if (event.target !== dialog) return;
            dialog.remove();
            resolve(result);
        });
        dialog.show();
    });
}

export function alertError(error, label = 'Action failed') {
    return ask({ label, message: error.message, confirmLabel: 'Close', cancelLabel: '' });
}

export function notify(message, variant = 'success') {
    const alert = document.createElement('sl-alert');
    alert.variant = variant;
    alert.closable = true;
    alert.duration = 4000;
    render(alert, html`<sl-icon slot="icon" name=${variant === 'success' ? 'check2-circle' : 'info-circle'}></sl-icon>${message}`);
    document.body.append(alert);
    customElements.whenDefined('sl-alert').then(() => alert.toast());
}
