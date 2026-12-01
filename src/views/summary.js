import * as accessRequests from '../database/accessRequests.js';
import * as extensions from '../database/extensions.js';
import * as publishers from '../database/publishers.js';
import * as submissionQueries from '../database/submissions.js';
import { listSubmissions } from './submissions.js';
import { listAudit } from './audit.js';

function reviewQueue() {
    const queue = new Map();
    for (const submission of listSubmissions()) {
        if (submission.state !== 'pending_review') continue;
        const entry = queue.get(submission.publisherId) ?? {
            publisherId: submission.publisherId,
            publisherName: submission.publisherName,
            submissions: []
        };
        entry.submissions.push(`${submission.extensionId} ${submission.version}`);
        queue.set(submission.publisherId, entry);
    }
    return [...queue.values()].sort((a, b) => b.submissions.length - a.submissions.length);
}

export function summary() {
    return {
        pendingSubmissions: submissionQueries.countPendingReview(),
        pendingAccessRequests: accessRequests.countPending(),
        extensions: extensions.count(),
        publishers: publishers.count(),
        reviewQueue: reviewQueue(),
        recentActivity: listAudit({ limit: 8 })
    };
}
