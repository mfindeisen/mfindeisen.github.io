import * as THREE from 'three';
import { EarthScene } from '../earth/EarthScene.js';
import { t } from '../i18n/i18n.js';
import { ScrollController } from '../ScrollController.js';
import { UIManager } from '../ui/UIManager.js';
import { Tooltip } from '../ui/Tooltip.js';
import { mapHandoffProgress } from '../map/handoff.js';
import type { MapManager } from '../map/MapManager.js';
import type { PlacesManager } from '../places/PlacesManager.js';
import { MobileTouchHandler } from '../ui/MobileTouchHandler.js';
import { MathUtils } from '../utils/MathUtils.js';
import { prefersReducedMotion } from '../utils/motion.js';

import { EasterEggManager } from '../effects/EasterEggManager.js';

// 36.1892566,44.0100967
const ERBIL_CENTER: [number, number] = [44.0100967, 36.1892566];
const ERBIL_ZOOM = 13;

const MAP_STYLE_URL = 'https://api.maptiler.com/maps/0199257a-01d6-7358-b3cb-99a4e119c9cb/style.json';
// Restricted to the production domain, so it is safe to publish
const MAPTILER_KEY = '8gl234ODD2pw5oJkzeVo';
// How long the flight waits for the map before the visitor gets the portfolio instead
const MAP_TIMEOUT_MS = 15000;
const MAP_LOADING_HINT_MS = 800;

/** MapLibre is large, so everything that needs it is loaded separately from the globe */
const importMapModules = () => Promise.all([
    import('../map/MapManager.js'),
    import('../places/PlacesManager.js')
]);

export class App {
    uiManager!: UIManager;
    tooltip!: Tooltip;
    scrollController!: ScrollController;
    mapManager?: MapManager;
    earthScene!: EarthScene;
    renderer!: THREE.WebGLRenderer;
    placesManager?: PlacesManager;
    easterEggManager!: EasterEggManager;
    lastScrollProgress: number;
    isSceneHidden = false;
    texturesReady!: Promise<void>;
    // Bumped on every journey start and reset, so callbacks of an abandoned journey can tell they are stale
    journeyToken = 0;
    private mapReady: Promise<MapManager> | null = null;
    portfolioTimer: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        this.lastScrollProgress = 0;
        this.resetScrollPosition();
        this.init();
    }

    resetScrollPosition() {
        // Prevent browser from restoring scroll position
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }

        // Reset scroll to top immediately
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;

        // Also reset after a short delay to override browser restoration
        setTimeout(() => {
            window.scrollTo(0, 0);
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
        }, 100);
    }

    init() {
        // Initialize UI manager
        this.uiManager = new UIManager();

        // Initialize tooltip system
        this.tooltip = new Tooltip();

        // Initialize scroll controller
        this.scrollController = new ScrollController();

        try {
            this.initRenderer();
        } catch (error) {
            console.error('WebGL is not available:', error);
            this.initWithoutWebGL();
            return;
        }

        this.setupLoader();

        // Initialize Earth scene
        this.earthScene = new EarthScene();

        // Start rendering the globe right away
        this.animate();

        // The globe and all buttons must work whether or not the map ever loads
        this.setupUIEvents();
        this.setupEventListeners();

        // The code of the map comes from this server, so it can load once the globe is ready
        this.texturesReady.then(importMapModules).catch(error => console.warn('Map code not preloaded:', error));

        // MapTiler is only contacted when the visitor starts the journey. That spares the quota and
        // the visitor's data, and the Erbil tiles still arrive before the flight does.
        Promise.all([this.texturesReady, this.firstScroll()])
            .then(() => this.loadMap())
            .then(mapManager => {
                if (this.uiManager.phase === 'globe') {
                    return mapManager.prefetchArea(ERBIL_CENTER, [6, 8, 10, 12, ERBIL_ZOOM]);
                }
            })
            .catch(error => console.warn('Map not loaded in advance:', error));
    }

    firstScroll() {
        return new Promise<void>(resolve => {
            const onScroll = () => {
                if (window.scrollY <= 0) return;
                window.removeEventListener('scroll', onScroll);
                resolve();
            };
            window.addEventListener('scroll', onScroll, { passive: true });
        });
    }

    /**
     * Initialize Three.js renderer
     */
    initRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false
        });
        this.renderer.setClearColor(0x000000);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        const container = this.uiManager.getElement('container');
        if (!container) throw new Error('#canvas-container is missing');
        container.appendChild(this.renderer.domElement);
    }

    /**
     * Without WebGL there is no globe or map, so the overlays become the whole site
     */
    initWithoutWebGL() {
        document.body.classList.add('no-webgl');
        document.getElementById('loader')?.remove();

        this.uiManager.getElement('skipButton')?.addEventListener('click', () => this.uiManager.setActiveOverlay('portfolio'));
        this.uiManager.getElement('skipShowcaseBtn')?.addEventListener('click', () => this.uiManager.setActiveOverlay('showcase'));

        this.uiManager.setActiveOverlay('portfolio');
        this.tooltip.show(t('app.webglMissing'), 6000);
    }

    /**
     * Show load progress of the Earth textures and fade the loader out once they are ready
     */
    setupLoader() {
        const loader = document.getElementById('loader');
        const progressLabel = document.getElementById('loader-progress');

        let resolveTexturesReady!: () => void;
        this.texturesReady = new Promise(resolve => { resolveTexturesReady = resolve; });

        if (!loader) {
            resolveTexturesReady();
            return;
        }

        const hide = () => {
            resolveTexturesReady();
            if (loader.classList.contains('done')) return;
            loader.classList.add('done');
            setTimeout(() => loader.remove(), 800);
        };

        const manager = THREE.DefaultLoadingManager;
        manager.onProgress = (_url, loaded, total) => {
            if (progressLabel) progressLabel.textContent = `${Math.round((loaded / total) * 100)}%`;
        };
        manager.onLoad = hide;
        manager.onError = hide;

        // Never keep visitors waiting on a stalled texture request
        setTimeout(hide, 15000);
    }

    /**
     * Load the map once. After a failure the next call tries again.
     */
    loadMap(): Promise<MapManager> {
        this.mapReady ??= this.createMap().catch(error => {
            this.mapReady = null;
            throw error;
        });
        return this.mapReady;
    }

    private async createMap(): Promise<MapManager> {
        const [{ MapManager }, { PlacesManager }] = await importMapModules();
        const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
        const localKey = import.meta.env.VITE_MAPTILER_LOCAL_API_KEY;

        this.mapManager ??= new MapManager();
        const map = await this.mapManager.init(
            'maptiler-map',
            MAP_STYLE_URL,
            (isLocalhost && localKey) || MAPTILER_KEY
        );

        const coronaCompare = document.getElementById('corona-compare');
        if (coronaCompare) this.mapManager.corona?.attach(coronaCompare);

        this.placesManager = new PlacesManager(map);
        this.uiManager.setPlacesManager(this.placesManager);
        return this.mapManager;
    }

    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', this.onWindowResize.bind(this));

        // Scroll events
        window.addEventListener('scroll', this.onScroll.bind(this));

        // Mobile touch handling
        new MobileTouchHandler(this).setup();

        // Easter egg controls
        this.easterEggManager = new EasterEggManager(this);
        this.easterEggManager.setup();
    }

    /**
     * Setup UI event listeners
     */
    setupUIEvents() {
        const ui = this.uiManager;
        ui.getElement('scrollIndicator')?.addEventListener('click', () => ui.startAutoScroll());
        ui.getElement('skipButton')?.addEventListener('click', () => ui.setActiveOverlay('portfolio'));
        ui.getElement('skipShowcaseBtn')?.addEventListener('click', () => ui.setActiveOverlay('showcase'));
        ui.getElement('reopenPortfolioBtn')?.addEventListener('click', () => ui.setActiveOverlay('portfolio'));
        ui.getElement('reopenShowcaseBtn')?.addEventListener('click', () => ui.setActiveOverlay('showcase'));
        ui.getElement('backToBeginningBtn')?.addEventListener('click', () => this.backToBeginning());
        ui.getElement('coronaToggle')?.addEventListener('click', () => {
            this.syncCoronaCompare(!this.mapManager?.corona?.active);
        });
    }

    /**
     * Open or close the 1968/today divider and keep the toolbar button in step with it.
     */
    syncCoronaCompare(active: boolean) {
        const corona = this.mapManager?.corona;
        corona?.setActive(active);
        const shown = corona?.active ?? false;
        const button = this.uiManager.getElement('coronaToggle');
        button?.setAttribute('aria-pressed', shown ? 'true' : 'false');
        button?.setAttribute('aria-label', t(shown ? 'corona.hide' : 'corona.show'));
        button?.classList.toggle('is-active', shown);
    }

    showTooltip(message: string, duration = 2000) {
        this.tooltip.show(message, duration);
    }

    onWindowResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.earthScene.camera.aspect = width / height;
        this.earthScene.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
    }

    onScroll() {
        // A fixed body reports a scroll offset of 0, which says nothing about the real position
        if (this.uiManager.isScrollLocked) return;

        const scrollProgress = this.scrollController.getScrollProgress();
        const scrollingDown = scrollProgress > this.lastScrollProgress;
        this.lastScrollProgress = scrollProgress;

        this.earthScene.updateTransformation(scrollProgress);
        this.updateMapVisibility(scrollProgress, scrollingDown);
        this.uiManager.updateScrollPosition(window.pageYOffset);
    }

    /**
     * Fly from the unwrapped Earth to Erbil and open the map
     */
    async startJourney() {
        const ui = this.uiManager;
        if (ui.phase !== 'globe' || ui.overlay !== 'none') return;
        const token = ++this.journeyToken;

        // Finish the fade instantly and freeze the page, so scrolling up cannot interrupt the flight
        window.scrollTo({ top: this.scrollController.getMaxScroll(), behavior: 'instant' });
        this.lastScrollProgress = 1;
        ui.lockScroll('journey');
        ui.setPhase('flying');
        this.updateMapVisibility(1);

        const mapManager = await this.waitForMap();
        if (token !== this.journeyToken) return;
        if (!mapManager) {
            this.abandonJourney(token);
            return;
        }
        this.updateMapVisibility(1);

        try {
            await mapManager.flyTo(ERBIL_CENTER, ERBIL_ZOOM, prefersReducedMotion() ? 0 : 4000);
        } catch (error) {
            console.error('Error during flyTo animation:', error);
        }
        // reset() stops the camera, which also resolves the flight of an abandoned journey
        if (token !== this.journeyToken) return;

        mapManager.setInteractions(true);
        this.placesManager?.addMarkers();
        ui.setPhase('map');

        if (!ui.portfolioIntroDone) {
            this.portfolioTimer = setTimeout(() => {
                if (token === this.journeyToken) ui.setActiveOverlay('portfolio');
            }, 600);
        }
    }

    /**
     * The map, or null if it fails or takes too long
     */
    private async waitForMap(): Promise<MapManager | null> {
        const hint = setTimeout(() => this.tooltip.show(t('app.mapLoading'), 3000), MAP_LOADING_HINT_MS);
        let timeout: ReturnType<typeof setTimeout> | undefined;
        try {
            return await Promise.race([
                this.loadMap(),
                new Promise<never>((_, reject) => {
                    timeout = setTimeout(() => reject(new Error('Map timed out')), MAP_TIMEOUT_MS);
                })
            ]);
        } catch (error) {
            console.error('Map not available:', error);
            return null;
        } finally {
            clearTimeout(hint);
            clearTimeout(timeout);
        }
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        // The map covers the globe completely, so there is nothing to draw
        if (this.isSceneHidden) return;

        this.earthScene.update();

        // Render
        this.renderer.render(this.earthScene.scene, this.earthScene.camera);
    }

    updateMapVisibility(progress: number, scrollingDown = true) {
        const mapContainer = this.uiManager.getElement('mapContainer');
        const footer = this.uiManager.getElement('footer');
        if (!mapContainer) return;

        const phase = this.uiManager.phase;
        const activationThreshold = mapHandoffProgress();

        if (progress <= activationThreshold) {
            mapContainer.style.zIndex = '0';
            mapContainer.style.opacity = '0';
            mapContainer.classList.remove('visible');
            this.showBackgroundElements();
            if (footer) footer.style.marginBottom = '';
            return;
        }

        this.mapManager?.cancelPrefetch();

        // Once the flight has started the map stays fully visible, wherever the frozen scroll position is
        const followsScroll = phase === 'globe' || phase === 'returning';
        const fadeProgress = followsScroll
            ? Math.min((progress - activationThreshold) / (1 - activationThreshold), 1.0)
            : 1.0;

        // The unfolded net stays on screen until there is a map to replace it
        if (this.mapManager?.isMapInitialized()) {
            mapContainer.style.zIndex = '2';
            mapContainer.style.opacity = fadeProgress.toString();
            mapContainer.classList.add('visible');
            this.hideBackgroundElements(fadeProgress);
        }

        if (fadeProgress >= 0.5 && footer) {
            footer.style.marginBottom = window.innerWidth <= 768 ? '45px' : '25px';
        }

        // Only moving forward starts the journey, never the scroll back up after "Back to Beginning"
        if (phase === 'globe' && scrollingDown && fadeProgress >= 0.5) {
            this.startJourney();
        }
    }

    hideBackgroundElements(fadeProgress: number) {
        const container = this.uiManager.getElement('container');
        if (container) {
            container.style.opacity = Math.max(0, 1 - fadeProgress * 2).toString();
            container.style.pointerEvents = 'none';
        }
        this.isSceneHidden = fadeProgress >= 0.5;
    }

    showBackgroundElements() {
        const container = this.uiManager.getElement('container');
        if (container) {
            container.style.opacity = '1';
            container.style.pointerEvents = 'auto';
        }
        this.isSceneHidden = false;
    }

    backToBeginning() {
        const ui = this.uiManager;
        if (ui.phase !== 'map') return;

        const token = ++this.journeyToken;
        clearTimeout(this.portfolioTimer);

        // Leaving the map phase first hides all map chrome before anything else changes
        ui.setPhase('returning');
        ui.setActiveOverlay('none');
        ui.portfolioIntroDone = false;

        this.placesManager?.reset();
        this.syncCoronaCompare(false);
        this.mapManager?.reset();
        this.earthScene.reset();

        this.leaveBottom();
        this.scrollBackToTop(token);
    }

    /**
     * Unlocking puts the page back at the bottom, from where the Earth wraps up again on the way to the top
     */
    private leaveBottom() {
        this.uiManager.unlockScroll('journey');
        this.lastScrollProgress = 1;
        this.onScroll();
    }

    /**
     * The map did not load, so take the visitor back to the start and show the portfolio there
     */
    private abandonJourney(token: number) {
        this.uiManager.setPhase('returning');
        this.leaveBottom();
        this.tooltip.show(t('app.mapUnavailable'), 6000);
        this.scrollBackToTop(token, () => this.uiManager.setActiveOverlay('portfolio'));
    }

    /**
     * Animated by hand, because browsers silently drop or cut short a native smooth scroll.
     * The return ends at the top, or wherever the visitor takes over by touching or wheeling.
     */
    scrollBackToTop(token: number, onTop?: () => void) {
        const startY = window.pageYOffset;
        const duration = prefersReducedMotion() ? 0 : 1800;
        const startTime = performance.now();
        let frame = 0;

        const finish = (reachedTop: boolean) => {
            cancelAnimationFrame(frame);
            window.removeEventListener('touchstart', interrupt);
            window.removeEventListener('wheel', interrupt);
            if (token !== this.journeyToken) return;
            this.uiManager.setPhase('globe');
            this.onScroll();
            if (reachedTop) onTop?.();
        };
        const interrupt = () => finish(false);

        const step = (now: number) => {
            if (token !== this.journeyToken) return finish(false);
            const progress = duration ? Math.min((now - startTime) / duration, 1) : 1;
            window.scrollTo({ top: startY * (1 - MathUtils.easeInOutQuart(progress)), behavior: 'instant' });
            if (progress < 1) frame = requestAnimationFrame(step);
            else finish(true);
        };

        window.addEventListener('touchstart', interrupt, { passive: true });
        window.addEventListener('wheel', interrupt, { passive: true });
        frame = requestAnimationFrame(step);
    }
}
