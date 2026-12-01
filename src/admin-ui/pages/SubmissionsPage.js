import Page from './Page.js';
import { html } from '../shared/html.js';
import { api } from '../shared/api.js';
import { optionsFrom, plural } from '../shared/format.js';
import { stateOptions, typeOptions } from '../shared/states.js';
import { dataTable } from '../shared/table.js';
import { crumbs, filterSelect, searchInput, statusBar } from './links.js';
import {
    isApprovable,
    submissionColumns,
    submissionLabel,
    submissionRowData
} from './columns.js';
import { bindBulkReview, bulkReviewControls } from './bulkReview.js';

const STATES = stateOptions('pending_review', 'awaiting_upload', 'approved', 'rejected', 'withdrawn');

export default class SubmissionsPage extends Page {
    bind() {
        bindBulkReview(this, () => this.data.submissions);
    }

    load() {
        return api.submissions();
    }

    title() {
        return 'Submissions';
    }

    template({ submissions }) {
        const pending = submissions.filter(isApprovable).length;
        return html`
            ${crumbs(['Review'], ['Submissions'])}
            <div class="page-header"><hgroup><h1>Submissions</h1>
                <p>${plural(pending, 'submission')} awaiting review. Select several to approve or reject them together.</p>
            </hgroup></div>
            <reg-table-filter for="submissions" noun="submissions">
                ${searchInput('Filter by extension, version, hash…')}
                ${filterSelect('state', 'Any state', STATES, 'pending_review')}
                ${filterSelect('type', 'Any type', typeOptions)}
                ${filterSelect('publisher', 'Any publisher', optionsFrom(submissions, 'publisherId', 'publisherName'))}
            </reg-table-filter>
            ${dataTable({
                id: 'submissions',
                columns: submissionColumns(),
                rows: submissions,
                rowData: submissionRowData,
                selectable: isApprovable,
                rowLabel: submissionLabel,
                emptyMessage: 'No submissions yet.'
            })}
            ${statusBar('submissions')}
            ${bulkReviewControls('submissions')}`;
    }
}
