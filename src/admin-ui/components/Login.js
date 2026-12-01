import Component from './Component.js';
import { html, render } from '../shared/html.js';
import { api } from '../shared/api.js';
import { session } from '../shared/session.js';

export default class Login extends Component {
    connectedCallback() {
        render(this, html`
            <form>
                <header><sl-icon name="box-seam"></sl-icon><h1>CM Registry administration</h1></header>
                <sl-input name="token" type="password" label="Administrator token"
                    autocomplete="current-password" password-toggle required autofocus></sl-input>
                <sl-checkbox name="remember">Remember on this device</sl-checkbox>
                <sl-alert variant="danger" hidden><sl-icon slot="icon" name="exclamation-octagon"></sl-icon><span></span></sl-alert>
                <sl-button type="submit" variant="primary">Sign in</sl-button>
            </form>`);
        this.on('submit', event => this.signIn(event));
    }

    get tokenInput() {
        return this.querySelector('[name="token"]');
    }

    get rememberInput() {
        return this.querySelector('[name="remember"]');
    }

    get submitButton() {
        return this.querySelector('[type="submit"]');
    }

    get errorAlert() {
        return this.querySelector('sl-alert');
    }

    showError(message) {
        this.errorAlert.querySelector('span').textContent = message;
        this.errorAlert.hidden = false;
        this.errorAlert.open = true;
    }

    async signIn(event) {
        event.preventDefault();
        const token = this.tokenInput.value.trim();
        this.submitButton.loading = true;
        try {
            const identity = await api.identify(token);
            session.start(token, identity, { remember: this.rememberInput.checked });
        } catch (error) {
            this.showError(error.status === 401 ? 'That token was not accepted.' : error.message);
        } finally {
            this.submitButton.loading = false;
        }
    }
}
