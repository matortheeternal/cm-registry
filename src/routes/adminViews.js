import * as submissionQueries from '../database/submissions.js';
import {
    ExtensionNotFound,
    PublisherNotFound,
    SubmissionNotFound
} from '../errors.js';
import { summary } from '../views/summary.js';
import { listAccessRequests } from '../views/accessRequests.js';
import { listAudit } from '../views/audit.js';
import { latestReleases } from '../views/releases.js';
import {
    findExtension,
    listExtensions,
    listVersions
} from '../views/extensions.js';
import {
    findPublisher,
    listKeys,
    listPublishers
} from '../views/publishers.js';
import { listSubmissions, submissionDetail } from '../views/submissions.js';

// Read-only endpoints that back the admin application's pages.
export function registerAdminViewRoutes(app, { admin }) {
    app.get('/v1/admin/session', context => context.json({
        adminId: admin.id,
        publisherId: admin.publisherId ?? null
    }));
    app.get('/v1/admin/summary', context => context.json(summary()));
    app.get('/v1/admin/submissions', context => context.json({
        submissions: listSubmissions()
    }));
    app.get('/v1/admin/submissions/:id', showSubmission);
    app.get('/v1/admin/publishers', context => context.json({
        publishers: listPublishers()
    }));
    app.get('/v1/admin/publishers/:id', showPublisher);
    app.get('/v1/admin/extensions', context => context.json({
        extensions: listExtensions()
    }));
    app.get('/v1/admin/extensions/:id', showExtension);
    app.get('/v1/admin/access-requests', context => context.json({
        accessRequests: listAccessRequests()
    }));
    app.get('/v1/admin/audit', context => context.json({ events: listAudit() }));
}

function showSubmission(context) {
    const row = submissionQueries.findById(context.req.param('id'));
    if (!row) throw new SubmissionNotFound();
    const publisher = findPublisher(row.publisher_id);
    const submission = submissionDetail(
        { ...row, publisher_name: publisher.displayName },
        latestReleases()
    );
    return context.json({
        submission,
        publisher,
        extension: findExtension(row.extension_id),
        activity: listAudit({ subject: row.id, limit: 100 })
    });
}

function showPublisher(context) {
    const id = context.req.param('id');
    const publisher = findPublisher(id);
    if (!publisher) throw new PublisherNotFound();
    return context.json({
        publisher,
        keys: listKeys(id),
        extensions: listExtensions({ publisherId: id }),
        submissions: listSubmissions({ publisherId: id }),
        activity: listAudit({ subject: id, limit: 200 })
    });
}

function showExtension(context) {
    const id = context.req.param('id');
    const extension = findExtension(id);
    if (!extension) throw new ExtensionNotFound();
    return context.json({
        extension,
        versions: listVersions(id),
        submissions: listSubmissions({ extensionId: id })
    });
}
