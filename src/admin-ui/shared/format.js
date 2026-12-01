import { html } from './html.js';

export const relativeTime = iso => iso
    ? html`<sl-tooltip content=${new Date(iso).toLocaleString()} hoist><sl-relative-time date=${iso} sync></sl-relative-time></sl-tooltip>`
    : html`<span class="muted">—</span>`;

export const date = iso => iso
    ? html`<sl-format-date date=${iso} month="short" day="numeric" year="numeric"></sl-format-date>`
    : html`<span class="muted">—</span>`;

export const dateTime = iso => html`<sl-format-date date=${iso} month="short" day="numeric"
    year="numeric" hour="numeric" minute="2-digit"></sl-format-date>`;

export const bytes = value => html`<sl-format-bytes value=${value}></sl-format-bytes>`;

export const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

export const optionsFrom = (rows, value, label = value) => {
    const options = new Map();
    for (const row of rows) if (row[value]) options.set(row[value], row[label]);
    return [...options].map(([optionValue, optionLabel]) => ({
        value: optionValue,
        label: optionLabel
    })).sort((a, b) => a.label.localeCompare(b.label));
};
