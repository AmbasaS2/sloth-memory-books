// Copyright (C) 2024–2026 Aiko Hanasaki
// SPDX-License-Identifier: AGPL-3.0-only

// Keep the wrapper interactive so disabled controls still have an accessible reason.
export function setGroupSettingDisabled(wrapper, disabled, reason) {
    if (!wrapper) return;
    const controls = wrapper.querySelectorAll('input, select, button, textarea');
    if (disabled) {
        if (!wrapper.hasAttribute('data-sloth_mb-policy-disabled')) {
            wrapper.dataset.sloth_mbPreviousTitle = wrapper.getAttribute('title') || '';
            wrapper.dataset.sloth_mbPreviousTabindex = wrapper.getAttribute('tabindex') ?? '';
            wrapper.dataset.sloth_mbPreviousOpacity = String(wrapper.classList.contains('opacity50p'));
            for (const control of controls) {
                control.dataset.sloth_mbPreviousDisabled = String(control.disabled);
                control.dataset.sloth_mbPreviousControlTitle = control.getAttribute('title') || '';
            }
        }
        wrapper.setAttribute('data-sloth_mb-policy-disabled', 'true');
        wrapper.classList.add('opacity50p');
        wrapper.setAttribute('tabindex', '0');
        wrapper.setAttribute('aria-disabled', 'true');
        wrapper.setAttribute('title', reason);
        wrapper.setAttribute('aria-label', reason);
        for (const control of controls) {
            control.disabled = true;
            control.setAttribute('title', reason);
        }
    } else if (wrapper.hasAttribute('data-sloth_mb-policy-disabled')) {
        for (const control of controls) {
            control.disabled = control.dataset.sloth_mbPreviousDisabled === 'true';
            control.setAttribute('title', control.dataset.sloth_mbPreviousControlTitle || '');
            delete control.dataset.sloth_mbPreviousDisabled;
            delete control.dataset.sloth_mbPreviousControlTitle;
        }
        wrapper.classList.toggle('opacity50p', wrapper.dataset.sloth_mbPreviousOpacity === 'true');
        wrapper.setAttribute('title', wrapper.dataset.sloth_mbPreviousTitle || '');
        if (wrapper.dataset.sloth_mbPreviousTabindex === '') wrapper.removeAttribute('tabindex');
        else wrapper.setAttribute('tabindex', wrapper.dataset.sloth_mbPreviousTabindex);
        wrapper.removeAttribute('aria-disabled');
        wrapper.removeAttribute('aria-label');
        wrapper.removeAttribute('data-sloth_mb-policy-disabled');
        delete wrapper.dataset.sloth_mbPreviousTitle;
        delete wrapper.dataset.sloth_mbPreviousTabindex;
        delete wrapper.dataset.sloth_mbPreviousOpacity;
    }
}
