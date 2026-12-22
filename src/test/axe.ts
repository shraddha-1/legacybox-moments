import { configureAxe } from 'vitest-axe'

// jsdom can't lay out or paint, so axe's colour-contrast check can't run here.
// Contrast is checked separately (numbers in the README) and in the real browser.
export const axe = configureAxe({ rules: { 'color-contrast': { enabled: false } } })
