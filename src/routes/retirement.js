import * as extensions from '../database/extensions.js';
import { transaction } from '../database/connection.js';
import { z } from 'zod';
import { idSchema } from '../package.js';
import { notesSchema } from '../schemas.js';
import { jsonBody } from '../http.js';
import {
    ExtensionNotFound,
    ExtensionNotRetired,
    InvalidReplacement
} from '../errors.js';

const retireSchema = notesSchema.extend({
    replacedBy: idSchema.nullable().default(null)
});

// Retirement is reversible and leaves every release's own state untouched.
export function registerRetirementRoutes(app, { admin }) {
    app.post('/v1/admin/extensions/:id/retire', context => retire(context, admin));
    app.post('/v1/admin/extensions/:id/restore', context => restore(context, admin));
}

function existing(id) {
    const extension = extensions.findById(id);
    if (!extension) throw new ExtensionNotFound();
    return extension;
}

// Targets must be live, so replacement chains always end and never loop.
function validateReplacement(id, replacedBy) {
    if (replacedBy === null) return;
    if (replacedBy === id)
        throw new InvalidReplacement('An extension cannot replace itself');
    const target = extensions.findPublic(replacedBy);
    if (!target) throw new InvalidReplacement('Replacement extension does not exist');
    if (target.retired !== null)
        throw new InvalidReplacement('Replacement extension is retired');
}

function retire(context, admin) {
    const { notes, replacedBy } = jsonBody(context, retireSchema);
    return transaction(() => {
        const extension = existing(context.req.param('id'));
        validateReplacement(extension.id, replacedBy);
        const retired = extension.retired ?? Date.now();
        extensions.retire({ id: extension.id, retired, replacedBy, notes });
        admin.audit('extension.retire', extension.id, { replacedBy, notes });
        return context.json({ retired, replacedBy, notes });
    });
}

function restore(context, admin) {
    const { notes } = jsonBody(context, notesSchema);
    return transaction(() => {
        const extension = existing(context.req.param('id'));
        if (extension.retired === null) throw new ExtensionNotRetired();
        extensions.restore(extension.id);
        admin.audit('extension.restore', extension.id, { notes });
        return context.json({ retired: null });
    });
}
