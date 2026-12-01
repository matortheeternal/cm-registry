import { html } from '../shared/html.js';

const display = value => typeof value === 'string' ? value : JSON.stringify(value);

function comparisonRow(key, previous, next) {
    const changed = display(previous) !== display(next);
    if (!changed) return html`<dt>${key}</dt><dd>${display(next)}</dd>`;
    return html`<dt>${key}</dt><dd>
        ${previous === undefined ? '' : html`<del>${display(previous)}</del> → `}
        ${next === undefined ? html`<em class="muted">removed</em>` : html`<ins>${display(next)}</ins>`}</dd>`;
}

// Compares a submitted manifest with the extension's current catalog metadata.
export function manifestComparison(metadata, extension) {
    if (!metadata) return '';
    const previous = extension?.metadata ?? {};
    const keys = [...new Set([...Object.keys(metadata), ...Object.keys(previous)])];
    const caption = extension?.latestRelease
        ? html`<small>compared with ${extension.latestRelease.version}</small>`
        : '';
    return html`<section class="panel">
        <header><sl-icon name="file-earmark-diff"></sl-icon><h2>Manifest</h2>${caption}</header>
        <dl class="details">${keys.map(key => comparisonRow(key, previous[key], metadata[key]))}</dl>
        <sl-details summary="Raw manifest"><pre><code>${JSON.stringify(metadata, null, 2)}</code></pre></sl-details>
    </section>`;
}
