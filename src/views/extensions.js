import * as extensionVersions from '../database/extensionVersions.js';
import * as extensions from '../database/extensions.js';
import { bySemverDescending, latestReleases } from './releases.js';
import { fromMillis, parseJSON } from './format.js';

export function extensionView(row, releases) {
    const metadata = parseJSON(row.metadata) ?? {};
    return {
        id: row.id,
        type: row.type,
        name: metadata.name ?? metadata.label ?? null,
        description: metadata.description ?? null,
        gameId: metadata.gameId ?? null,
        publisherId: row.publisher_id,
        publisherName: row.publisher_name,
        latestRelease: releases.get(row.id) ?? null,
        versionCount: row.version_count,
        pendingCount: row.pending_count,
        updated: fromMillis(row.updated),
        firstPublished: fromMillis(row.first_published),
        retired: fromMillis(row.retired),
        replacedBy: row.replaced_by,
        retirementNotes: row.retirement_notes,
        metadata
    };
}

export function versionView(row) {
    return {
        version: row.version,
        state: row.state,
        sha256: row.sha256,
        size: row.size,
        published: fromMillis(row.published),
        notes: row.notes,
        submissionId: row.submission_id
    };
}

export function listExtensions(filters) {
    const releases = latestReleases();
    return extensions.listForAdmin(filters).map(row => extensionView(row, releases));
}

export function findExtension(id) {
    return listExtensions({ id })[0] ?? null;
}

export function listVersions(extensionId) {
    return extensionVersions.listForExtension(extensionId)
        .map(versionView)
        .sort(bySemverDescending);
}
