import { html, render } from '../shared/html.js';

// <reg-hash value="…" [full]> shows a SHA-256 or fingerprint with a copy button.
export default class Hash extends HTMLElement {
    connectedCallback() {
        const value = this.getAttribute('value') ?? '';
        const text = this.hasAttribute('full') ? value : `${value.slice(0, 8)}…${value.slice(-6)}`;
        render(this, html`
            <sl-tooltip content=${value} hoist><code>${text}</code></sl-tooltip>
            <sl-copy-button value=${value} copy-label="Copy"></sl-copy-button>`);
    }
}
