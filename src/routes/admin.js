import * as accessRequests from '../database/accessRequests.js';
import * as publisherKeys from '../database/publisherKeys.js';
import * as publishers from '../database/publishers.js';
import { transaction } from '../database/connection.js';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { publicIdentity } from '../auth.js';
import { notesSchema } from '../schemas.js';
import { jsonBody } from '../http.js';
import {
    ApplicationAlreadyReviewed,
    KeyAssociatedWithApplication,
    PublisherNotFound,
    PublishingKeyNotFound,
    ReviewRequestNotFound
} from '../errors.js';
import { registerAdminAssetRoutes } from '../adminAssets.js';
import { registerReviewRoutes } from './reviews.js';
import { registerRetirementRoutes } from './retirement.js';
import { registerAdminViewRoutes } from './adminViews.js';

const stateSchema = z.object({ state: z.enum(['active', 'suspended']) }).strict();
const keySchema = z.object({
    publicKey: z.string().max(100),
    notes: z.string().min(10).max(4000)
}).strict();

export function registerAdminRoutes(app, { storage, admin, submissions }) {
    registerAdminAssetRoutes(app);
    app.use('/v1/admin/*', admin.middleware);
    registerAdminViewRoutes(app, { admin });
    app.post('/v1/admin/access-requests/:id/approve',
        context => approveApplication(context, admin));
    app.post('/v1/admin/access-requests/:id/reject',
        context => rejectApplication(context, admin));
    app.post('/v1/admin/publishers/:id',
        context => setPublisherState(context, admin));
    app.post('/v1/admin/keys/:fingerprint/revoke', context => revokeKey(context, admin));
    app.post('/v1/admin/publishers/:id/keys', context => recoverKey(context, admin));
    registerReviewRoutes(app, { storage, admin, submissions });
    registerRetirementRoutes(app, { admin });
}

function approveApplication(context, admin) {
    const state = 'approved';
    const { notes } = jsonBody(context, notesSchema);
    return transaction(() => {
        const id = context.req.param('id');
        const row = accessRequests.findById(id);
        if (!row) throw new ReviewRequestNotFound();
        if (row.state === state)
            return context.json({ id, state, publisherId: row.publisher_id });
        if (row.state !== 'pending') throw new ApplicationAlreadyReviewed();
        const publisherId = randomUUID();
        publishers.create({
            id: publisherId,
            displayName: row.display_name,
            email: row.email
        });
        publisherKeys.createInitial({
            fingerprint: row.fingerprint,
            publisherId,
            publicKey: row.public_key
        });
        accessRequests.review({ id, state, publisherId, notes });
        admin.audit(`access.approve`, id, { publisherId });
        return context.json({ id, state, publisherId });
    });
}

function rejectApplication(context, admin) {
    const state = 'rejected';
    const { notes } = jsonBody(context, notesSchema);
    return transaction(() => {
        const id = context.req.param('id');
        const row = accessRequests.findById(id);
        if (!row) throw new ReviewRequestNotFound();
        if (row.state === state)
            return context.json({ id, state, publisherId: row.publisher_id });
        if (row.state !== 'pending') throw new ApplicationAlreadyReviewed();
        const publisherId = null;
        accessRequests.review({ id, state, publisherId, notes, });
        admin.audit(`access.reject`, id, { publisherId });
        return context.json({ id, state, publisherId });
    });
}

function setPublisherState(context, admin) {
    const details = jsonBody(context, stateSchema);
    return transaction(() => {
        const id = context.req.param('id');
        const result = publishers.setState({ id, state: details.state });
        if (!result.changes) throw new PublisherNotFound();
        admin.audit(`publisher.${details.state}`, id);
        return context.json(details);
    });
}

function revokeKey(context, admin) {
    return transaction(() => {
        const fingerprint = context.req.param('fingerprint');
        const result = publisherKeys.revoke({ revoked: Date.now(), fingerprint });
        if (!result.changes) throw new PublishingKeyNotFound();
        admin.audit('key.revoke', fingerprint);
        return context.json({ revoked: true });
    });
}

async function recoverKey(context, admin) {
    const { publicKey, notes } = jsonBody(context, keySchema);
    const identity = await publicIdentity(publicKey);
    const fingerprint = identity.fingerprint;
    const publisherId = context.req.param('id');
    return transaction(() => {
        if (!publishers.exists(publisherId))
            throw new PublisherNotFound();
        if (accessRequests.exists(fingerprint))
            throw new KeyAssociatedWithApplication();
        const label = 'Admin recovery';
        publisherKeys.create({ fingerprint, publisherId, publicKey, label });
        admin.audit('key.recover', fingerprint, { publisherId, notes });
        return context.json({ fingerprint }, 201);
    });
}
