import '@fontsource-variable/outfit';
import '../style.css';
import { initOverlayI18n } from './i18n/i18n.js';
import { App } from './core/App.js';

document.addEventListener('DOMContentLoaded', () => {
    initOverlayI18n([
        document.getElementById('portfolio-overlay'),
        document.getElementById('showcase-overlay')
    ]);
    window.app = new App();
});

if (import.meta.hot) {
    import.meta.hot.accept(() => {
        // Force a full reload on HMR so we don't have stale App instances listening to events
        window.location.reload();
    });
}
