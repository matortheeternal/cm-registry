import * as submissionQueries from '../database/submissions.js';
import { latestReleases } from './releases.js';
import { parseJSON, timestamp } from './format.js';

export function submissionView(row, releases) {
    return {
        id: row.id,
        publisherId: row.publisher_id,
        publisherName: row.publisher_name,
        extensionId: row.extension_id,
        version: row.version,
        type: row.type,
        state: row.state,
        // Approval requires the hash the server verified after upload.
        verifiedHash: row.verified_hash,
        expectedHash: row.expected_hash,
        size: row.size,
        created: timestamp(row.created),
        notes: row.notes,
        reviewedBy: row.reviewed_by,
        latestRelease: releases.get(row.extension_id)?.version ?? null
    };
}

export function listSubmissions(filters) {
    const releases = latestReleases();
    return submissionQueries.listForAdmin(filters)
        .map(row => submissionView(row, releases));
}

export function submissionDetail(row, releases) {
    return {
        ...submissionView(row, releases),
        metadata: parseJSON(row.metadata)
    };
}
