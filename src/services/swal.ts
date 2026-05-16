/**
 * @file swal.ts
 * @description SweetAlert2 instance pre-configured with the ForgeOS Evergreen dark theme.
 *
 * Usage:
 *   import { ForgeAlert } from '../services/swal'
 *   const result = await ForgeAlert.fire({ title: '...', ... })
 */

import Swal from 'sweetalert2'

/**
 * Pre-mixed SweetAlert2 instance styled to match the ForgeOS Evergreen dark palette.
 * Button colours, backgrounds and borders all use design-system tokens.
 */
export const ForgeAlert = Swal.mixin({
    background: 'rgb(var(--c-surface-container))',
    color: 'rgb(var(--c-on-surface))',
    confirmButtonColor: 'rgb(var(--c-primary))',
    cancelButtonColor: 'transparent',
    customClass: {
        popup: 'fos-popup',
        title: 'fos-title',
        htmlContainer: 'fos-html',
        confirmButton: 'fos-confirm-btn',
        cancelButton: 'fos-cancel-btn',
        input: 'fos-input',
        inputLabel: 'fos-input-label',
        validationMessage: 'fos-validation',
        icon: 'fos-icon',
    },
})
