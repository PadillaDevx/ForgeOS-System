/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{ts,tsx}', './index.html'],
    theme: {
        extend: {
            colors: {
                'evergreen-bg': '#0e0e0e',
                'evergreen-sidebar': '#161616',
                'evergreen-card': '#1a1a1a',
                'evergreen-accent': '#2d4a2d',
                'evergreen-accent-bright': '#6aaa6a',
                'evergreen-text': '#e8e8e8',
                'evergreen-muted': '#a0a0a0',
                'evergreen-border': 'rgba(255, 255, 255, 0.08)',
            },
            fontFamily: {
                mono: ['"JetBrains Mono"', 'monospace'],
                sans: ['Inter', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
