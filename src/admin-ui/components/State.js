import { html, render } from '../shared/html.js';
import { states } from '../shared/states.js';

// <reg-state state="pending_review"> renders the state's badge.
export default class State extends HTMLElement {
    static observedAttributes = ['state'];

    attributeChangedCallback() {
        const name = this.getAttribute('state');
        const state = states[name] ?? { variant: 'neutral', label: name };
        render(this, html`<sl-badge variant=${state.variant}>${state.label}</sl-badge>`);
    }
}
