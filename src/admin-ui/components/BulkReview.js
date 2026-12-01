import Component from './Component.js';
import { html, render } from '../shared/html.js';
import { api } from '../shared/api.js';
import { plural } from '../shared/format.js';

// Approval and rejection differ only in wording and the request they send.
const reviewActions = {
    approve: {
        title: 'Approve submissions',
        verb: 'Approve',
        variant: 'success',
        done: 'Published',
        explanation: 'Each submission is approved against the SHA-256 shown, which the server verified at upload. Items are processed one at a time; a failure does not stop the rest.',
        notesLabel: 'Review notes (optional, applied to each)',
        notesRequired: false,
        send: (submission, notes) =>
            api.approveSubmission(submission.id, { reviewedHash: submission.verifiedHash, notes })
    },
    reject: {
        title: 'Reject submissions',
        verb: 'Reject',
        variant: 'danger',
        done: 'Rejected',
        explanation: 'Each selected submission is rejected with the reason below. Publishers can see this reason.',
        notesLabel: 'Reason',
        notesRequired: true,
        send: (submission, notes) => api.rejectSubmission(submission.id, { notes })
    }
};

/*
 * <reg-bulk-review> confirms and runs a bulk action on submissions, reporting a result
 * per item. Emits "records-changed" when closed after any item succeeded.
 */
export default class BulkReview extends Component {
    changed = false;
    running = false;

    connectedCallback() {
        render(this, html`<sl-dialog>
            <p data-explanation></p>
            <ul></ul>
            <sl-textarea rows="2" resize="auto"></sl-textarea>
            <sl-button slot="footer" data-click-action="cancel">Cancel</sl-button>
            <sl-button slot="footer" data-click-action="confirm"></sl-button>
        </sl-dialog>`);
        this.handleEvents('click', {
            cancel: () => this.dialog.hide(),
            confirm: () => this.confirm()
        });
        this.on('sl-request-close', event => {
            if (this.running) event.preventDefault();
        });
        this.on('sl-after-hide', event => this.afterHide(event));
    }

    get dialog() {
        return this.querySelector('sl-dialog');
    }

    get list() {
        return this.querySelector('ul');
    }

    get notes() {
        return this.querySelector('sl-textarea');
    }

    get cancelButton() {
        return this.querySelector('[data-click-action="cancel"]');
    }

    get confirmButton() {
        return this.querySelector('[data-click-action="confirm"]');
    }

    itemTemplate(submission) {
        return html`<li data-result="pending" data-id=${submission.id}>
            <sl-icon name="circle"></sl-icon>
            <span><strong>${submission.extensionId} ${submission.version}</strong>
                <small>${submission.publisherName} · ${(submission.verifiedHash ?? '').slice(0, 12)}…</small></span>
            <small></small>
        </li>`;
    }

    // Takes submission view objects, as returned by the admin API.
    open(action, submissions) {
        this.action = reviewActions[action];
        this.submissions = submissions;
        this.finished = false;
        this.dialog.label = this.action.title;
        this.querySelector('[data-explanation]').textContent = this.action.explanation;
        render(this.list, html`${submissions.map(submission => this.itemTemplate(submission))}`);
        Object.assign(this.notes, {
            label: this.action.notesLabel, value: '', disabled: false, helpText: ''
        });
        this.cancelButton.hidden = false;
        Object.assign(this.confirmButton, {
            variant: this.action.variant, disabled: false, loading: false
        });
        this.confirmButton.textContent = `${this.action.verb} ${plural(submissions.length, 'submission')}`;
        this.dialog.show();
    }

    confirm() {
        if (this.finished) return this.dialog.hide();
        if (this.action.notesRequired && !this.notes.value.trim()) {
            this.notes.helpText = 'A reason is required.';
            return this.notes.focus();
        }
        this.run();
    }

    async run() {
        this.running = true;
        this.confirmButton.loading = true;
        this.cancelButton.hidden = true;
        this.notes.disabled = true;
        for (const submission of this.submissions) await this.process(submission);
        this.running = false;
        this.finished = true;
        this.confirmButton.loading = false;
        this.confirmButton.variant = 'primary';
        this.confirmButton.textContent = 'Done';
    }

    async process(submission) {
        const item = this.list.querySelector(`[data-id="${CSS.escape(submission.id)}"]`);
        const icon = item.querySelector('sl-icon');
        icon.name = 'arrow-repeat';
        try {
            await this.action.send(submission, this.notes.value.trim());
            this.changed = true;
            this.showResult(item, 'success', 'check-circle-fill', this.action.done);
        } catch (error) {
            this.showResult(item, 'error', 'x-circle-fill', error.message);
        }
    }

    showResult(item, result, icon, message) {
        item.dataset.result = result;
        item.querySelector('sl-icon').name = icon;
        item.lastElementChild.textContent = message;
    }

    afterHide(event) {
        if (event.target !== this.dialog || !this.changed) return;
        this.changed = false;
        this.emit('records-changed');
    }
}
