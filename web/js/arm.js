// Budget's two-tap delete on the kit's Confirm: the same tap, Escape and
// focus rules, but the button shows the trash icon, says "Sure?" in the
// instance language at each render, and takes extra classes ("small",
// "ghost-danger") that Confirm's own button has no room for.
import { html } from '../auril/index.js';
import { Confirm } from '../kit/confirm.js';
import { t } from './i18n.js';
import { icon } from './icons.js';

export class Arm extends Confirm {
  // button renders the delete button for key; label names what it deletes.
  button(key, label, cls = '') {
    const armed = this.armed(key);
    return html`<button type="button" id="${key}" class="button danger ${cls} ${armed ? 'armed' : ''}" data-confirm="${key}" aria-label="${armed ? t('sure') : label}">${armed ? t('sure') : icon('trash')}</button>`;
  }
}
