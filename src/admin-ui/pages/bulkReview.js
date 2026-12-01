import { html } from '../shared/html.js';

export const bulkReviewControls = tableId => html`
    <reg-bulk-actions for=${tableId}></reg-bulk-actions>
    <reg-bulk-review></reg-bulk-review>`;

// Opens the page's bulk review dialog for rows chosen in <reg-bulk-actions>.
export function bindBulkReview(page, submissions) {
    page.on('bulk-action', event => {
        const byId = new Map(submissions().map(submission => [submission.id, submission]));
        const selected = event.detail.rows.map(row => byId.get(row.dataset.id)).filter(Boolean);
        if (!selected.length) return;
        page.querySelector('reg-bulk-review').open(event.detail.action, selected);
    });
}
