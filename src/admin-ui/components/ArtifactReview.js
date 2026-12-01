import Component from './Component.js';
import { html, render } from '../shared/html.js';
import { api } from '../shared/api.js';
import { alertError } from '../shared/dialogs.js';
import { bytes } from '../shared/format.js';

const HASH = /^[a-f0-9]{64}$/;

const matchStates = {
    empty: { icon: 'info-circle', text: 'Paste the SHA-256 of the file you inspected.' },
    match: { icon: 'check-circle-fill', text: 'Matches the verified upload hash.' },
    mismatch: { icon: 'x-circle-fill', text: 'Does not match the verified upload hash.' }
};

/*
 * <reg-artifact-review> walks through reviewing one submission: download the exact
 * bytes, confirm their hash, then approve. Emits "artifact-approve" with
 * { reviewedHash, notes }; the page performs the request.
 */
export default class ArtifactReview extends Component {
    submission = null;

    connectedCallback() {
        this.handleEvents('click', {
            download: () => this.download(),
            approve: () => this.approve()
        });
        this.on('sl-input', () => this.updateMatch());
    }

    get hashInput() {
        return this.querySelector('[name="reviewed-hash"]');
    }

    get notesInput() {
        return this.querySelector('[name="notes"]');
    }

    get matchIndicator() {
        return this.querySelector('[data-match]');
    }

    get approveButton() {
        return this.querySelector('[data-click-action="approve"]');
    }

    get downloadButton() {
        return this.querySelector('[data-click-action="download"]');
    }

    show(submission) {
        this.submission = submission;
        render(this, html`
            <p class="muted">Download the exact uploaded bytes, inspect them locally, then confirm the hash of what you inspected.</p>
            <dl class="details">
                <dt>SHA-256 (verified)</dt><dd><reg-hash value=${submission.verifiedHash} full></reg-hash></dd>
                <dt>Size</dt><dd>${bytes(submission.size)}</dd>
            </dl>
            <div class="actions">
                <sl-button size="small" data-click-action="download">
                    <sl-icon slot="prefix" name="download"></sl-icon>Download ${submission.id.slice(0, 8)}.cmpkg</sl-button>
            </div>
            <sl-divider></sl-divider>
            <sl-input name="reviewed-hash" size="small" label="SHA-256 of the artifact you inspected"
                autocomplete="off" spellcheck="false"></sl-input>
            <span data-match><sl-icon></sl-icon><span></span></span>
            <sl-textarea name="notes" label="Review notes" rows="2" resize="auto" placeholder="Optional"></sl-textarea>
            <div class="actions">
                <sl-button variant="success" data-click-action="approve" disabled>
                    <sl-icon slot="prefix" name="check2"></sl-icon>Approve and publish ${submission.version}</sl-button>
            </div>`);
        this.updateMatch();
    }

    get reviewedHash() {
        return this.hashInput.value.trim().toLowerCase();
    }

    get matchState() {
        if (!this.reviewedHash) return 'empty';
        return this.reviewedHash === this.submission.verifiedHash ? 'match' : 'mismatch';
    }

    updateMatch() {
        const name = HASH.test(this.reviewedHash) || !this.reviewedHash ? this.matchState : 'mismatch';
        const state = matchStates[name];
        this.matchIndicator.dataset.match = name;
        this.matchIndicator.querySelector('sl-icon').name = state.icon;
        this.matchIndicator.lastElementChild.textContent = state.text;
        this.approveButton.disabled = name !== 'match';
    }

    async download() {
        this.downloadButton.loading = true;
        try {
            const blob = await api.downloadArtifact(this.submission.id);
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${this.submission.id}.cmpkg`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        } catch (error) {
            alertError(error, 'Download failed');
        } finally {
            this.downloadButton.loading = false;
        }
    }

    approve() {
        this.emit('artifact-approve', {
            reviewedHash: this.reviewedHash,
            notes: this.notesInput.value.trim()
        });
    }
}
