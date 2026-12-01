// Presentation for every record state the registry stores.
export const states = {
    awaiting_upload: { variant: 'neutral', label: 'Awaiting upload' },
    pending_review: { variant: 'warning', label: 'Pending review' },
    approved: { variant: 'success', label: 'Approved' },
    rejected: { variant: 'danger', label: 'Rejected' },
    withdrawn: { variant: 'neutral', label: 'Withdrawn' },
    pending: { variant: 'warning', label: 'Pending' },
    published: { variant: 'success', label: 'Published' },
    deprecated: { variant: 'warning', label: 'Deprecated' },
    revoked: { variant: 'danger', label: 'Revoked' },
    retired: { variant: 'neutral', label: 'Retired' },
    active: { variant: 'success', label: 'Active' },
    suspended: { variant: 'danger', label: 'Suspended' }
};

export function stateOptions(...names) {
    return names.map(name => ({ value: name, label: states[name].label }));
}

export const extensionTypes = {
    game: { icon: 'controller', label: 'Game' },
    template: { icon: 'layout-text-window', label: 'Template' },
    cardpart: { icon: 'bricks', label: 'Card part' },
    exporter: { icon: 'box-arrow-up-right', label: 'Exporter' }
};

export const typeOptions = Object.entries(extensionTypes)
    .map(([value, type]) => ({ value, label: type.label }));

export const auditCategories = {
    submission: { icon: 'inbox' },
    access: { icon: 'person-plus' },
    release: { icon: 'tag' },
    extension: { icon: 'archive' },
    publisher: { icon: 'people' },
    key: { icon: 'key' }
};
