/* =========================================================
   Bharath Parthipan portfolio
   - Lenis smooth scroll + GSAP ScrollTrigger choreography
   - Three.js particle scene: sphere > galaxy > wave > ring > sphere
   - Pinned 3D horizontal project track (desktop)
   ========================================================= */
(() => {
    'use strict';

    // ---- Config -------------------------------------------------------
    // The form posts to api/contact.js (Resend). If that isn't configured or fails,
    // it falls back to opening the visitor's email app with the message filled in.
    const FORM_ENDPOINT = '/api/contact';
    const MAX_MESSAGE = 5000; // same limit as api/contact.js
    const EMAIL = 'bharath.parthiban.official@gmail.com';
    // Paste your Cal.com or Calendly link here to show the "Book a call" buttons. Empty = hidden.
    const BOOKING_URL = '';
    const CV_URL = '/public/Bharath-Parthipan-CV.pdf';

    const root = document.documentElement;
    root.classList.add('chat-off'); // removed once /api/chat answers

    // ---- Interface sounds (Web Audio, no files; off by default) -------
    let audioCtx = null;
    let soundOn = false;
    try { soundOn = localStorage.getItem('bp-sound') === '1'; } catch (err) { /* storage blocked */ }
    let lastSfx = 0;
    function sfx(kind) {
        if (!soundOn) return;
        const now = performance.now();
        if (now - lastSfx < 40) return;
        lastSfx = now;
        try {
            audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const t = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const presets = {
                click: { type: 'sine', from: 620, to: 420, dur: 0.07, vol: 0.05 },
                tick: { type: 'triangle', from: 1400, to: 1200, dur: 0.025, vol: 0.015 },
                open: { type: 'sine', from: 440, to: 880, dur: 0.14, vol: 0.045 },
                sweep: { type: 'sine', from: 260, to: 720, dur: 0.35, vol: 0.04 },
                shock: { type: 'sine', from: 180, to: 60, dur: 0.4, vol: 0.07 },
            };
            const p = presets[kind] || presets.click;
            osc.type = p.type;
            osc.frequency.setValueAtTime(p.from, t);
            osc.frequency.exponentialRampToValueAtTime(p.to, t + p.dur);
            gain.gain.setValueAtTime(p.vol, t);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
            osc.connect(gain).connect(audioCtx.destination);
            osc.start(t);
            osc.stop(t + p.dur + 0.02);
        } catch (err) { /* audio unavailable */ }
    }

    // Vercel Web Analytics: loads only on the deployed site (enable it in the Vercel dashboard).
    const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.hostname.endsWith('github.io');
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    if (!isLocal) {
        const tag = document.createElement('script');
        tag.defer = true;
        tag.src = '/_vercel/insights/script.js';
        document.head.append(tag);
    }
    const track = (name, data) => { try { window.va('event', { name, data }); } catch (e) { /* analytics is optional */ } };
    const reduceMotion = root.classList.contains('reduce-motion');
    const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

    document.getElementById('year').textContent = new Date().getFullYear();


    // ---- Themes -------------------------------------------------------
    // Each theme sets every colour token; particles use p0 (accent), p1, p2.
    const THEMES = {
        indigo: { name: 'Indigo', mode: 'dark', bg: '#17163F', surface: '#211F55', surface2: '#2E2B6E', text: '#EEE8DA', muted: '#A3A0C2', accent: '#E8AE3A', shadow: '#08071E', p1: '#EEE8DA', p2: '#8F8BD6' },
        ocean: { name: 'Ocean', mode: 'dark', bg: '#08192C', surface: '#0F2540', surface2: '#173353', text: '#E6F1F8', muted: '#8FA9BF', accent: '#3FD0C9', shadow: '#020A14', p1: '#E6F1F8', p2: '#5B8DEF' },
        ember: { name: 'Ember', mode: 'dark', bg: '#1C0E12', surface: '#2A151A', surface2: '#3A1D24', text: '#F6E9E4', muted: '#BC9C97', accent: '#FF7A45', shadow: '#0A0406', p1: '#F6E9E4', p2: '#E0446A' },
        forest: { name: 'Forest', mode: 'dark', bg: '#0D1A15', surface: '#14261F', surface2: '#1C3329', text: '#E8F0EA', muted: '#95AE9F', accent: '#C8E46B', shadow: '#040A07', p1: '#E8F0EA', p2: '#4FB487' },
        paper: { name: 'Paper', mode: 'light', bg: '#F3F4F9', surface: '#FFFFFF', surface2: '#E4E6F1', text: '#1B1A3A', muted: '#5D5B7A', accent: '#4B44D6', shadow: '#9A9CB8', p1: '#1B1A3A', p2: '#E8AE3A' },
    };
    const DEFAULT_THEME = 'indigo';
    let themeState = { key: DEFAULT_THEME, accent: null };
    try {
        const stored = JSON.parse(localStorage.getItem('bp-theme') || 'null');
        if (stored && THEMES[stored.key]) themeState = stored;
        else if (root.dataset.autoTheme && THEMES[root.dataset.autoTheme]) themeState = { key: root.dataset.autoTheme, accent: null };
    } catch (err) { /* storage blocked */ }

    function onAccentFor(hex) {
        const n = parseInt(hex.slice(1), 16);
        const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
        return lum > 0.6 ? '#141322' : '#FFFFFF';
    }

    function themePalette() {
        const t = THEMES[themeState.key];
        const accent = themeState.accent || t.accent;
        return { ...t, accent, onAccent: onAccentFor(accent) };
    }

    function applyTheme() {
        const t = themePalette();
        const vars = {
            '--bg': t.bg, '--surface': t.surface, '--surface-2': t.surface2,
            '--text': t.text, '--muted': t.muted, '--accent': t.accent,
            '--on-accent': t.onAccent, '--shadow': t.shadow,
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
        root.style.colorScheme = t.mode;
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', t.bg);
        try {
            localStorage.setItem('bp-theme', JSON.stringify(themeState));
            localStorage.setItem('bp-theme-vars', JSON.stringify(vars));
        } catch (err) { /* storage blocked */ }
        window.dispatchEvent(new CustomEvent('bp:theme', { detail: t }));
        syncThemeUI();
        sfx('sweep');
    }

    // Circular reveal from the point the visitor clicked
    function changeTheme(update, x, y) {
        const run = () => {
            update();
            applyTheme();
        };
        if (!document.startViewTransition || reduceMotion) {
            run();
            return;
        }
        const t = document.startViewTransition(run);
        t.ready.then(() => {
            const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
            root.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
                { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
            );
        }).catch(() => {});
    }

    const themeDock = document.getElementById('themeDock');
    const themeToggle = document.getElementById('themeToggle');
    const themePanel = document.getElementById('themePanel');
    const swatchWrap = document.getElementById('themeSwatches');
    const accentPicker = document.getElementById('accentPicker');
    const swatchName = document.createElement('span');
    swatchName.className = 'theme-swatch-name';

    Object.entries(THEMES).forEach(([key, t]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'theme-swatch';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-label', `${t.name} theme`);
        b.dataset.theme = key;
        b.style.setProperty('--sw-accent', t.accent);
        b.style.setProperty('--sw-bg', t.bg);
        b.style.setProperty('--sw-text', t.text);
        b.addEventListener('click', (e) => {
            const r = b.getBoundingClientRect();
            changeTheme(() => { themeState = { key, accent: null }; }, e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
        });
        b.addEventListener('pointerenter', () => { swatchName.textContent = t.name; });
        b.addEventListener('pointerleave', () => { swatchName.textContent = THEMES[themeState.key].name; });
        swatchWrap.appendChild(b);
    });
    swatchWrap.after(swatchName);

    function syncThemeUI() {
        swatchWrap.querySelectorAll('.theme-swatch').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.theme === themeState.key)));
        swatchName.textContent = THEMES[themeState.key].name;
        accentPicker.value = themePalette().accent;
    }

    let accentFrame = 0;
    accentPicker.addEventListener('input', () => {
        cancelAnimationFrame(accentFrame);
        accentFrame = requestAnimationFrame(() => {
            themeState = { key: themeState.key, accent: accentPicker.value.toUpperCase() };
            applyTheme();
        });
    });
    document.getElementById('themeReset').addEventListener('click', (e) => {
        changeTheme(() => { themeState = { key: DEFAULT_THEME, accent: null }; }, e.clientX, e.clientY);
    });

    // Card style: flat (default), glass or neumorphism. Saved separately from colours.
    const surfaceSwitch = document.getElementById('surfaceSwitch');
    let surface = 'flat';
    try { surface = localStorage.getItem('bp-surface') || 'flat'; } catch (err) { /* storage blocked */ }
    function setSurface(next) {
        surface = ['glass', 'neu'].includes(next) ? next : 'flat';
        root.classList.remove('surface-glass', 'surface-neu');
        if (surface !== 'flat') root.classList.add(`surface-${surface}`);
        surfaceSwitch.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.surface === surface)));
        try { localStorage.setItem('bp-surface', surface); } catch (err) { /* storage blocked */ }
    }
    surfaceSwitch.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', (e) => {
            if (b.dataset.surface === surface) return;
            changeTheme(() => setSurface(b.dataset.surface), e.clientX, e.clientY);
        });
    });
    setSurface(surface);

    function setThemePanel(open) {
        themeToggle.setAttribute('aria-expanded', String(open));
        if (open) {
            themePanel.hidden = false;
            if (window.gsap && !reduceMotion) {
                gsap.fromTo(themePanel, { opacity: 0, scale: 0.85, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' });
                gsap.fromTo(swatchWrap.children, { scale: 0, rotate: -90 }, { scale: 1, rotate: 0, duration: 0.5, stagger: 0.05, delay: 0.1, ease: 'back.out(2)' });
            }
        } else {
            themePanel.hidden = true;
        }
    }
    themeToggle.addEventListener('click', () => setThemePanel(themePanel.hidden));
    document.addEventListener('pointerdown', (e) => {
        if (!themePanel.hidden && !e.target.closest('#themeDock')) setThemePanel(false);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !themePanel.hidden) {
            setThemePanel(false);
            themeToggle.focus();
        }
    });

    applyTheme();

    if (!hasGsap) root.classList.remove('js');
    else gsap.registerPlugin(ScrollTrigger);

    // Shared state read by the particle scene (scene.js) every frame.
    const scene3d = {
        intro: reduceMotion || !hasGsap ? 0 : 1, // 1 scattered, 0 gathered into shape
        camZ: 9,
        velocity: 0,
        projectProg: 0,
        ready: false,
        onReady: null,
        buildWaypoints: null,
    };

    // ---- Smooth scroll ------------------------------------------------
    let lenis = null;
    if (hasGsap && !reduceMotion && typeof window.Lenis !== 'undefined') {
        lenis = new Lenis({
            duration: 1.15,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
        });
        lenis.on('scroll', (e) => {
            ScrollTrigger.update();
            scene3d.velocity = e.velocity;
        });
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    let ensureBelowFold = () => {};
    // Where the page has to scroll to. A pinned section's on-screen position is not its place
    // in the page, so those use the start of their pin.
    function targetTop(target) {
        if (typeof target === 'number') return target;
        const pin = hasGsap ? ScrollTrigger.getAll().find((t) => t.pin && t.trigger === target) : null;
        return pin ? pin.start : target.getBoundingClientRect().top + window.scrollY;
    }

    // The last place a link sent the visitor, for a few seconds or until they scroll or press something.
    // Content that loads late (the brief) changes the page height, so the target is checked again.
    const HOLD_MS = 8000;
    let heldTarget = null;
    let heldAt = 0;
    let arrived = false;
    function scrollToTarget(target, { immediate = false } = {}) {
        ensureBelowFold();
        heldAt = performance.now();
        moveTo(target, immediate);
    }
    function moveTo(target, immediate) {
        if (!lenis) {
            window.scrollTo({ top: targetTop(target), behavior: reduceMotion || immediate ? 'auto' : 'smooth' });
            return;
        }
        heldTarget = target;
        arrived = immediate;
        lenis.resize();
        lenis.scrollTo(targetTop(target), {
            duration: 1.4, immediate, force: immediate,
            onComplete: () => {
                if (immediate) return;
                arrived = true;
                settleTarget();
            },
        });
    }
    function settleTarget() {
        if (heldTarget === null || performance.now() - heldAt > HOLD_MS) return;
        const end = document.documentElement.scrollHeight - window.innerHeight;
        if (Math.abs(Math.min(end, targetTop(heldTarget)) - window.scrollY) > 2) moveTo(heldTarget, arrived);
    }
    if (lenis) {
        const release = () => { heldTarget = null; };
        ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((type) => window.addEventListener(type, release, { passive: true, capture: true }));
        // Late content (skill sphere, brief) changes the page height, which leaves the pins measured wrong.
        // Measure again once scrolling stops, then correct the place a link led to.
        let measuredHeight = 0;
        let refreshTimer = 0;
        ScrollTrigger.addEventListener('refresh', () => {
            measuredHeight = document.documentElement.scrollHeight;
            requestAnimationFrame(settleTarget);
        });
        if ('ResizeObserver' in window) {
            new ResizeObserver(() => {
                clearTimeout(refreshTimer);
                refreshTimer = setTimeout(() => {
                    if (measuredHeight && document.documentElement.scrollHeight !== measuredHeight) ScrollTrigger.refresh(true);
                }, 150);
            }).observe(document.body);
        }
        window.addEventListener('load', settleTarget);
    }

    // Opens /#projects and similar links at the right place. The browser jumps before the pinned
    // sections add their height. Reloads keep the browser's own restored position.
    function openHashLink() {
        const id = location.hash.slice(1);
        const target = id && document.getElementById(id);
        if (!target || id === 'home') return;
        if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
        ScrollTrigger.refresh();
        scrollToTarget(target, { immediate: true });
    }

    // ---- Navigation ---------------------------------------------------
    const nav = document.getElementById('nav');
    const indicator = document.getElementById('navIndicator');
    const navLinks = [...document.querySelectorAll('.nav-link')];
    const menuToggle = document.getElementById('menuToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    const progressBar = document.getElementById('scrollProgress');
    let menuOpen = false;
    let lastY = window.scrollY;

    function setMenu(open) {
        menuOpen = open;
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.textContent = open ? 'Close' : 'Menu';
        nav.classList.remove('is-hidden');
        if (open) {
            mobileMenu.hidden = false;
            if (lenis) lenis.stop();
            document.body.style.overflow = 'hidden';
            if (hasGsap && !reduceMotion) {
                gsap.fromTo(mobileMenu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.6, ease: 'power3.inOut' });
                gsap.fromTo('.mobile-menu-links li a', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, stagger: 0.05, delay: 0.2, ease: 'power3.out' });
                gsap.fromTo('.mobile-menu-status, .mobile-menu-foot', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.12, delay: 0.35, ease: 'power3.out' });
                gsap.fromTo('.mobile-menu-links li', { borderBottomColor: 'transparent' }, { borderBottomColor: '', duration: 0.8, stagger: 0.05, delay: 0.3, clearProps: 'borderBottomColor' });
            }
            mobileMenu.querySelector('a').focus({ preventScroll: true });
        } else {
            mobileMenu.hidden = true;
            if (lenis) lenis.start();
            document.body.style.overflow = '';
        }
    }

    menuToggle.addEventListener('click', () => setMenu(!menuOpen));

    // Short tap feedback on touch screens that support it
    if (window.matchMedia('(pointer: coarse)').matches && 'vibrate' in navigator) {
        document.addEventListener('click', (e) => {
            if (navigator.userActivation?.isActive !== false && e.isTrusted && e.target.closest('a, button, .theme-swatch, input[type="color"], select')) {
                try { navigator.vibrate(8); } catch (_) { /* blocked until user gesture */ }
            }
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menuOpen) {
            setMenu(false);
            menuToggle.focus();
        }
    });

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', (e) => {
            const id = link.getAttribute('href');
            if (id.length < 2) return;
            const target = document.querySelector(id);
            if (!target) return;
            e.preventDefault();
            if (menuOpen) setMenu(false);
            scrollToTarget(id === '#home' ? 0 : target);
            history.replaceState(null, '', id);
            if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: true });
        });
    });

    function onScroll() {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progressBar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        nav.classList.toggle('is-scrolled', y > 40);
        if (!menuOpen) {
            const goingDown = y > lastY && y > 320;
            nav.classList.toggle('is-hidden', goingDown);
            if (themeDock && themePanel.hidden) themeDock.classList.toggle('is-hidden', goingDown);
            const chatDockEl = document.getElementById('chatDock');
            if (chatDockEl && !chatDockEl.classList.contains('is-open')) chatDockEl.classList.toggle('is-hidden', goingDown);
        }
        lastY = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    function moveIndicator(link) {
        if (!link) {
            indicator.style.opacity = '0';
            return;
        }
        indicator.style.opacity = '1';
        indicator.style.width = `${link.offsetWidth}px`;
        indicator.style.transform = `translateX(${link.offsetLeft}px)`;
    }

    // Sections without their own nav link light up the closest one
    const navFor = { home: null, about: 'about', services: 'services', experience: 'experience', skills: 'experience', projects: 'projects', process: 'projects', brief: 'contact', contact: 'contact' };
    let activeId;
    const menuLinks = [...document.querySelectorAll('.mobile-menu-links a')];
    const railLinks = [...document.querySelectorAll('#rail a')];
    let activeSection;
    function setMenuCurrent(section) {
        if (section === activeSection) return;
        activeSection = section;
        menuLinks.forEach((link) => {
            const on = link.dataset.nav === (section === 'process' ? 'projects' : section);
            link.classList.toggle('is-current', on);
            if (on) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });
    }
    function setActive(id) {
        if (id === activeId) return;
        activeId = id;
        let activeLink = null;
        navLinks.forEach((link) => {
            const on = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('is-active', on);
            if (on) {
                link.setAttribute('aria-current', 'true');
                activeLink = link;
            } else {
                link.removeAttribute('aria-current');
            }
        });
        moveIndicator(activeLink);
    }

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            setActive(navFor[entry.target.id] ?? null);
            setMenuCurrent(entry.target.id);
            railLinks.forEach((a) => a.classList.toggle('is-current', a.dataset.rail === entry.target.id));
        });
    }, { rootMargin: '-50% 0px -50% 0px' });
    document.querySelectorAll('[data-section]').forEach((s) => sectionObserver.observe(s));

    const activeLink = () => navLinks.find((l) => l.classList.contains('is-active'));
    window.addEventListener('resize', () => moveIndicator(activeLink()));
    if (document.fonts) document.fonts.ready.then(() => moveIndicator(activeLink()));

    // ---- Contact form -------------------------------------------------
    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');

    function showStatus(text, kind) {
        status.textContent = text;
        status.className = `form-status${kind ? ` is-${kind}` : ''}`;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fields = { name: form.elements.name, email: form.elements.email, message: form.elements.message };
        let firstBad = null;
        Object.values(fields).forEach((field) => {
            const value = field.value.trim();
            const bad = !value || (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
            field.setAttribute('aria-invalid', String(bad));
            if (bad && !firstBad) firstBad = field;
        });
        if (firstBad) {
            showStatus(firstBad === fields.email ? 'Enter a valid email address so I can reply.' : 'Fill in your name, email and message.', 'error');
            firstBad.focus();
            return;
        }
        const extra = fields.message.value.trim().length - MAX_MESSAGE;
        if (extra > 0) {
            fields.message.setAttribute('aria-invalid', 'true');
            showStatus(`Your message is ${extra} character${extra === 1 ? '' : 's'} too long. The limit is ${MAX_MESSAGE}.`, 'error');
            fields.message.focus();
            return;
        }

        const name = fields.name.value.trim();
        const email = fields.email.value.trim();
        const type = form.elements.type.value;
        const message = fields.message.value.trim();

        const openMailApp = () => {
            const subject = encodeURIComponent(`${type} enquiry from ${name}`);
            const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
            window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
            showStatus(`Your email app should open with the message filled in. If it doesn't, email ${EMAIL}.`, 'ok');
        };

        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        button.textContent = 'Sending…';
        try {
            const res = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ name, email, type, message, website: form.elements.website?.value || '' }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) {
                form.reset();
                showStatus(`Message sent. I'll reply to ${email} soon.`, 'ok');
                track('contact_sent', { type });
            } else if (res.status === 400 || res.status === 429) {
                showStatus(data.error || `The message didn't send. Email me at ${EMAIL}.`, 'error');
            } else {
                openMailApp(); // 404 on static hosting, 503 when not configured, 5xx upstream
            }
        } catch (err) {
            openMailApp();
        } finally {
            button.disabled = false;
            button.textContent = 'Send message';
        }
    });

    // Tracks whether an element is on screen, so per-frame work can skip it when it isn't
    function whenVisible(el, onChange) {
        const hasIO = !!(el && 'IntersectionObserver' in window);
        const state = { on: !hasIO };
        if (!hasIO) return state;
        new IntersectionObserver(([entry]) => {
            state.on = entry.isIntersecting;
            if (onChange) onChange(state.on);
        }, { rootMargin: '100px' }).observe(el);
        return state;
    }

    // ---- Marquee (always moving, speeds up and reverses with scroll) ----
    function initMarquee() {
        const track = document.getElementById('marqueeTrack');
        track.innerHTML += track.innerHTML; // duplicate for a seamless loop
        if (reduceMotion || !hasGsap) return;
        let pos = 0;
        let dir = -1;
        let half = track.scrollWidth / 2;
        const measure = () => { half = track.scrollWidth / 2; };
        window.addEventListener('resize', measure, { passive: true });
        if (document.fonts) document.fonts.ready.then(measure);
        const seen = whenVisible(track);
        gsap.ticker.add((time, delta) => {
            if (!seen.on || !half) return;
            const v = scene3d.velocity;
            if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
            const speed = 0.04 + Math.min(Math.abs(v) * 0.02, 0.6);
            pos += dir * speed * delta;
            if (pos <= -half) pos += half;
            if (pos > 0) pos -= half;
            track.style.transform = `translate3d(${pos}px, 0, 0)`;
        });
    }

    let projectsST = null; // pinned projects ScrollTrigger, used by drag-to-scroll

    // ---- GSAP choreography -------------------------------------------
    function splitWords(el) {
        el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(' ');
        return el.querySelectorAll('.word');
    }

    function splitChars(el) {
        el.setAttribute('aria-label', el.textContent.trim());
        el.innerHTML = el.textContent.trim().split(' ').map((word) =>
            `<span class="word" aria-hidden="true" style="display:inline-block;white-space:nowrap">${[...word].map((c) => `<span class="char">${c}</span>`).join('')}</span>`
        ).join(' ');
        return el.querySelectorAll('.char');
    }

    // Letters cycle through random glyphs, then settle left to right
    function scramble(el) {
        const final = el.dataset.text || el.textContent;
        el.dataset.text = final;
        el.setAttribute('aria-label', final);
        const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+/<>';
        const duration = 900;
        const start = performance.now();
        const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const settled = Math.floor(p * final.length);
            let out = '';
            for (let i = 0; i < final.length; i++) {
                out += i < settled || final[i] === ' ' ? final[i] : glyphs[Math.floor(Math.random() * glyphs.length)];
            }
            el.textContent = out;
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    function initMotion() {
        // Timeline progress line exists in every mode
        const timeline = document.getElementById('timeline');
        const progress = document.createElement('li');
        progress.className = 'timeline-progress';
        progress.setAttribute('aria-hidden', 'true');
        timeline.prepend(progress);

        if (!hasGsap || reduceMotion) return;

        // 1. Loader counts up, splits open, then the hero builds
        let seen = false;
        try {
            seen = sessionStorage.getItem('bp-seen') === '1';
            sessionStorage.setItem('bp-seen', '1');
        } catch (err) { /* storage blocked: play the full loader */ }

        const heroTitle = document.querySelector('.hero-title');
        gsap.set('.hero-line', { y: 0, yPercent: 105 });

        const intro = gsap.timeline({ paused: true });
        intro
            .to(scene3d, { intro: 0, duration: seen ? 1.1 : 1.9, ease: 'power3.inOut' }, 0)
            .fromTo(scene3d, { camZ: 13 }, { camZ: 9, duration: seen ? 1.2 : 2.0, ease: 'power3.out' }, 0)
            .to('.hero-line', { yPercent: 0, duration: 0.65, stagger: 0.06, ease: 'power4.out' }, 0)
            .set('.mask', { overflow: 'visible' }, 0.7);

        let introDone = false;
        const cleanupSkip = () => {
            window.removeEventListener('wheel', skipIntro);
            window.removeEventListener('touchstart', skipIntro);
            window.removeEventListener('pointerdown', skipIntro);
            window.removeEventListener('keydown', skipIntro);
            window.removeEventListener('scroll', onScrollSkip);
        };
        const skipIntro = () => {
            if (introDone) return;
            introDone = true;
            cleanupSkip();
            if (heroTitle) heroTitle.style.transition = 'none';
            intro.progress(1);
            gsap.set('.hero-line', { y: 0, yPercent: 0, opacity: 1 });
            gsap.set('.hero-status, .hero-foot, .hero-facts, .hero-facts > div', { opacity: 1, y: 0 });
            gsap.set('.mask', { overflow: 'visible' });
            scene3d.intro = 0;
            scene3d.camZ = 9;
            if (heroTitle) requestAnimationFrame(() => { heroTitle.style.transition = ''; });
            ensureBelowFold?.();
        };
        const onScrollSkip = () => {
            if (window.scrollY > 2) skipIntro();
        };
        intro.eventCallback('onComplete', () => {
            introDone = true;
            cleanupSkip();
        });

        const loader = document.getElementById('loader');
        const countEl = document.getElementById('loaderCount');
        const barEl = document.getElementById('loaderBar');
        const count = { v: 0 };
        if (lenis) lenis.stop();
        gsap.timeline()
            .to(count, {
                v: 100, duration: seen ? 0.06 : 0.09, ease: 'power2.inOut',
                onUpdate: () => {
                    countEl.textContent = Math.round(count.v);
                    barEl.style.transform = `scaleX(${count.v / 100})`;
                },
            })
            .to('.loader-inner, .loader-bar', { opacity: 0, y: -16, duration: 0.05, ease: 'power2.in' })
            .addLabel('split')
            .to('.loader-panel-top', { yPercent: -100, duration: 0.18, ease: 'expo.inOut' }, 'split')
            .to('.loader-panel-bottom', { yPercent: 100, duration: 0.18, ease: 'expo.inOut' }, 'split')
            .add(() => {
                if (!introDone) {
                    gsap.timeline()
                        .fromTo('.hero-status', { opacity: 0.05, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 0)
                        .fromTo('.hero-facts > div', { opacity: 0.05, y: 10 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.03, ease: 'power3.out' }, 0.05)
                        .set('.hero-facts', { opacity: 1 }, 0.05);
                    window.addEventListener('wheel', skipIntro, { passive: true, once: true });
                    window.addEventListener('touchstart', skipIntro, { passive: true, once: true });
                    window.addEventListener('pointerdown', skipIntro, { passive: true, once: true });
                    window.addEventListener('keydown', skipIntro, { passive: true, once: true });
                    window.addEventListener('scroll', onScrollSkip, { passive: true });
                    const startIntro = () => {
                        if (introDone || !intro.paused()) return;
                        intro.play(0);
                    };
                    startIntro();
                }
                if (lenis) lenis.start();
            }, 'split')
            .set(loader, { display: 'none' });

        // Defer below-the-fold DOM splits & ScrollTriggers until first scroll/interaction (or idle)
        let belowFoldDone = false;
        let aboutWords, contactChars, footerChars;
        ensureBelowFold = () => {
            if (belowFoldDone) return;
            belowFoldDone = true;
            window.removeEventListener('wheel', ensureBelowFold);
            window.removeEventListener('touchstart', ensureBelowFold);
            window.removeEventListener('scroll', ensureBelowFold);
            window.removeEventListener('keydown', ensureBelowFold);
            aboutWords = splitWords(document.getElementById('aboutStatement'));
            contactChars = splitChars(document.getElementById('contactTitle'));
            footerChars = splitChars(document.getElementById('footerName'));
            initBelowFoldA();
        };
        window.addEventListener('wheel', ensureBelowFold, { passive: true, once: true });
        window.addEventListener('touchstart', ensureBelowFold, { passive: true, once: true });
        window.addEventListener('scroll', ensureBelowFold, { passive: true, once: true });
        window.addEventListener('keydown', ensureBelowFold, { passive: true, once: true });
        const initBelowFoldA = () => {
        // 1b. Hero backdrop (aurora, floor) drifts up and fades as the hero leaves
        gsap.to('#heroBg', {
            opacity: 0, yPercent: -12, ease: 'none',
            scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
        });

        // 2. Leaving the hero: lines lift, soften and fade (no per-char 3D scatter)
        gsap.timeline({ scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: 1 } })
            .fromTo('.hero-line', { yPercent: 0, opacity: 1, filter: 'blur(0px)' }, {
                yPercent: -30, opacity: 0, filter: 'blur(8px)', stagger: 0.08, ease: 'none', immediateRender: false,
            }, 0)
            .fromTo('.hero-status, .hero-foot, .hero-facts', { y: 0, opacity: 1 }, { y: -90, opacity: 0, ease: 'none', immediateRender: false }, 0);

        // 3. Section heads slide in & decode on arrival
        gsap.utils.toArray('.section-head').forEach((head) => {
            const title = head.querySelector('.section-title');
            gsap.fromTo(head.children, { x: -40, opacity: 0 }, {
                x: 0, opacity: 1, duration: 1, stagger: 0.1, ease: 'power3.out',
                scrollTrigger: {
                    trigger: head, start: 'top 86%', once: true,
                    onEnter: title ? () => scramble(title) : undefined,
                },
            });
        });

        // 5. About statement lights up word by word
        gsap.fromTo(aboutWords, { opacity: 0.14 }, {
            opacity: 1, stagger: 0.05, ease: 'none',
            scrollTrigger: { trigger: '#aboutStatement', start: 'top 80%', end: 'bottom 45%', scrub: true },
        });

        // 6. Cards tip up out of the page (scrubbed)
        ['.about-cards'].forEach((sel) => {
            const group = document.querySelector(sel);
            gsap.fromTo(group.children, { y: 90, rotateX: -32, opacity: 0, transformPerspective: 1000, transformOrigin: '50% 100%' }, {
                y: 0, rotateX: 0, opacity: 1, stagger: 0.15, ease: 'power2.out',
                scrollTrigger: { trigger: group, start: 'top 92%', end: 'top 50%', scrub: 1 },
            });
        });

        // 6b. Interlude: pinned words fly at the camera while it dives into the galaxy
        const words = gsap.utils.toArray('.interlude-word');
        const kinetic = gsap.timeline({
            scrollTrigger: { trigger: '#interlude', start: 'top top', end: '+=280%', pin: true, scrub: 1, anticipatePin: 1 },
        });
        words.forEach((word, i) => {
            kinetic
                .fromTo(word, { scale: 0.25, opacity: 0, rotationX: i % 2 ? -35 : 35, transformPerspective: 900 },
                    { scale: 1, opacity: 1, rotationX: 0, duration: 1, ease: 'power3.out' })
                .to(word, { scale: 5, opacity: 0, duration: 1, ease: 'power2.in' }, '+=0.35');
        });
        kinetic
            .fromTo('.interlude-caption', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8 }, 0.3)
            .to('.interlude-caption', { opacity: 0, y: -30, duration: 0.6 }, '-=0.8');

        // 6c. Services: cards tip up, then shrink behind the next one
        const services = gsap.utils.toArray('.service');
        services.forEach((card, i) => {
            card.style.setProperty('--i', i);
            gsap.fromTo(card, { y: 140, rotationX: -22, opacity: 0, transformPerspective: 1100 }, {
                y: 0, rotationX: 0, opacity: 1, ease: 'power2.out',
                scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 52%', scrub: 1 },
            });
            const next = services[i + 1];
            if (next) {
                gsap.fromTo(card, { scale: 1, opacity: 1 }, {
                    scale: 0.9, opacity: 0.35, ease: 'none', immediateRender: false,
                    scrollTrigger: { trigger: next, start: 'top 85%', end: 'top 25%', scrub: true },
                });
            }
        });

        // 8. Timeline line draws and each card lights up
        gsap.fromTo(progress, { scaleY: 0 }, {
            scaleY: 1, ease: 'none',
            scrollTrigger: { trigger: timeline, start: 'top 65%', end: 'bottom 60%', scrub: true },
        });
        gsap.utils.toArray('.timeline-item').forEach((item) => {
            ScrollTrigger.create({
                trigger: item, start: 'top 64%',
                onEnter: () => item.classList.add('is-lit'),
                onLeaveBack: () => item.classList.remove('is-lit'),
            });
            gsap.fromTo(item.querySelector('.timeline-card'), { x: 60, opacity: 0 }, {
                x: 0, opacity: 1, ease: 'power2.out',
                scrollTrigger: { trigger: item, start: 'top 90%', end: 'top 60%', scrub: 1 },
            });
        });
        setTimeout(initBelowFoldMid, 0);
        };
        const initBelowFoldMid = () => {
        // 11. Projects: pinned horizontal track, coverflow 3D depth, image parallax (all screen sizes)
        {
            const track = document.getElementById('projectsTrack');
            const counter = document.getElementById('projectIndex');
            const items = gsap.utils.toArray('.project');
            const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
            const coverflowSetters = items.map((item) => ({
                setRotY: gsap.quickSetter(item, 'rotateY', 'deg'),
                setZ: gsap.quickSetter(item, 'z', 'px'),
                setScale: gsap.quickSetter(item, 'scale'),
                setOpacity: gsap.quickSetter(item, 'opacity'),
            }));
            let itemMetrics = [];
            const measureCoverflow = () => {
                itemMetrics = items.map((item) => ({
                    center: item.offsetLeft + item.offsetWidth * 0.5,
                }));
            };
            const updateCoverflow = () => {
                if (!itemMetrics.length) measureCoverflow();
                const trackX = Number(gsap.getProperty(track, 'x')) || 0;
                const viewCenter = window.innerWidth * 0.5;
                const halfSpan = Math.max(320, window.innerWidth * 0.55);
                for (let i = 0; i < items.length; i++) {
                    const d = Math.max(-1.4, Math.min(1.4, (itemMetrics[i].center + trackX - viewCenter) / halfSpan));
                    const absD = Math.abs(d);
                    coverflowSetters[i].setRotY(-d * 24);
                    coverflowSetters[i].setZ(-absD * 220);
                    coverflowSetters[i].setScale(Math.max(0.78, 1 - absD * 0.14));
                    coverflowSetters[i].setOpacity(Math.max(0.45, 1 - absD * 0.35));
                }
            };
            const slide = gsap.to(track, {
                x: () => -distance(),
                ease: 'none',
                onUpdate: updateCoverflow,
                scrollTrigger: {
                    trigger: '#projects',
                    start: 'top top',
                    end: () => `+=${distance()}`,
                    pin: true,
                    scrub: 1,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                    onRefresh: () => {
                        requestAnimationFrame(() => {
                            measureCoverflow();
                            updateCoverflow();
                        });
                    },
                    onUpdate: (self) => {
                        scene3d.projectProg = self.progress;
                        const n = Math.min(items.length, Math.round(self.progress * (items.length - 1)) + 1);
                        counter.textContent = String(n).padStart(2, '0');
                    },
                },
            });

            projectsST = slide.scrollTrigger;
            initProjectDrag();
            items.forEach((item, i) => {
                const media = item.querySelector('.project-media');
                if (media && i > 0) {
                    gsap.fromTo(media, { clipPath: 'inset(0% 100% 0% 0%)' }, {
                        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
                        scrollTrigger: { trigger: item, containerAnimation: slide, start: 'left 95%', end: 'left 40%', scrub: true },
                    });
                }
                const img = item.querySelector('.project-media img');
                if (img) {
                    gsap.fromTo(img, { xPercent: 6 }, {
                        xPercent: -6, ease: 'none',
                        scrollTrigger: { trigger: item, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true },
                    });
                }
            });
        }

        // 11b. Phone mockup turns toward you as Projects arrive
        gsap.fromTo('.phone', { rotateY: -38, rotateX: 14, y: 40 }, {
            rotateY: -10, rotateX: 4, y: 0, ease: 'none',
            scrollTrigger: { trigger: '#projects', start: 'top 85%', end: 'top top', scrub: 1 },
        });
        setTimeout(initBelowFoldB, 0);
        };
        const initBelowFoldB = () => {
        // 11c & 12. Section entry clip-path reveals + Process pinned 3D card deck (single matchMedia)
        {
            const clipSections = gsap.utils.toArray('#services, #experience, #skills, #process, #contact');
            const processSec = document.getElementById('process');
            const steps = gsap.utils.toArray('.step');
            const head = processSec?.querySelector('.section-head');
            let countEl = processSec?.querySelector('.process-count');
            if (head && !countEl && steps.length) {
                countEl = document.createElement('p');
                countEl.className = 'process-count';
                countEl.setAttribute('aria-hidden', 'true');
                countEl.innerHTML = `<span class="process-count-cur">01</span> / ${String(steps.length).padStart(2, '0')}`;
                head.append(countEl);
            }
            const curEl = countEl?.querySelector('.process-count-cur');

            const mm = gsap.matchMedia();
            mm.add('(min-width: 768px)', () => {
                clipSections.forEach((sec) => {
                    gsap.fromTo(sec, { clipPath: 'circle(0% at 50% 0%)' }, {
                        clipPath: 'circle(160% at 50% 0%)',
                        ease: 'none',
                        scrollTrigger: { trigger: sec, start: 'top 95%', end: 'top 40%', scrub: 0.8 },
                    });
                });

                if (!processSec || !steps.length || reduceMotion) return;
                processSec.classList.add('is-deck');
                let lastIdx = 0;

                steps.forEach((step, i) => {
                    gsap.set(step, {
                        zIndex: 10 + i,
                        z: i === 0 ? 0 : -600,
                        rotateX: i === 0 ? 0 : 25,
                        scale: 1,
                        opacity: i === 0 ? 1 : 0,
                        '--dim': 0,
                    });
                    step.style.setProperty('--fill', i === 0 ? '1' : '0');
                    step.classList.toggle('is-done', i === 0);
                });

                const deckTl = gsap.timeline({
                    scrollTrigger: {
                        trigger: '#process',
                        start: 'top top',
                        end: () => `+=${steps.length * 100}%`,
                        pin: true,
                        scrub: 1,
                        anticipatePin: 1,
                        invalidateOnRefresh: true,
                        onUpdate: (self) => {
                            const idx = Math.min(steps.length - 1, Math.round(self.progress * (steps.length - 1)));
                            if (curEl && idx !== lastIdx) {
                                const dir = idx > lastIdx ? 1 : -1;
                                lastIdx = idx;
                                curEl.textContent = String(idx + 1).padStart(2, '0');
                                gsap.fromTo(curEl, { yPercent: dir * 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.3, ease: 'power3.out', overwrite: true });
                            }
                            steps.forEach((step, i) => {
                                const fill = i <= idx ? 1 : 0;
                                step.style.setProperty('--fill', String(fill));
                                step.classList.toggle('is-done', i <= idx);
                            });
                        },
                    },
                });

                for (let i = 1; i < steps.length; i++) {
                    const pos = i - 1;
                    for (let j = 0; j < i; j++) {
                        const depth = i - j;
                        deckTl.to(steps[j], {
                            z: -120 * depth,
                            scale: Math.max(0.76, 1 - 0.08 * depth),
                            '--dim': Math.min(0.7, 0.32 * depth),
                            opacity: depth > 2 ? 0 : 1,
                            duration: 1,
                            ease: 'power2.inOut',
                        }, pos);
                    }
                    deckTl.fromTo(steps[i], { z: -600, rotateX: 25, opacity: 0 }, {
                        z: 0, rotateX: 0, opacity: 1, duration: 1, ease: 'power2.out',
                    }, pos);
                }

                return () => {
                    processSec.classList.remove('is-deck');
                    gsap.set(steps, { clearProps: 'transform,opacity,filter,zIndex,--dim' });
                };
            });

            mm.add('(max-width: 767px)', () => {
                clipSections.forEach((sec) => {
                    gsap.fromTo(sec, { clipPath: 'circle(0% at 50% 0%)' }, {
                        clipPath: 'circle(160% at 50% 0%)',
                        duration: 0.85,
                        ease: 'power3.out',
                        clearProps: 'clipPath',
                        scrollTrigger: { trigger: sec, start: 'top 90%', once: true },
                    });
                });

                ScrollTrigger.create({
                    trigger: '#steps', start: 'top 75%', end: 'bottom 45%', scrub: true,
                    onUpdate: (self) => {
                        steps.forEach((step, i) => {
                            const fill = Math.min(1, Math.max(0, self.progress * steps.length - i));
                            step.style.setProperty('--fill', fill.toFixed(3));
                            step.classList.toggle('is-done', fill > 0.98);
                        });
                    },
                });
                gsap.fromTo(steps, { y: 60, opacity: 0 }, {
                    y: 0, opacity: 1, stagger: 0.12, duration: 0.9, ease: 'power3.out',
                    scrollTrigger: { trigger: '#steps', start: 'top 85%', once: true },
                });

                gsap.utils.toArray('.skill-col').forEach((col, i) => {
                    gsap.fromTo(col.querySelectorAll('li'), { yPercent: 80, opacity: 0 }, {
                        yPercent: 0, opacity: 1, stagger: 0.06, duration: 0.9, delay: i * 0.08, ease: 'power3.out', clearProps: 'transform,opacity',
                        scrollTrigger: { trigger: col, start: 'top 85%', once: true },
                    });
                });
            });
        }

        // 13. Measure section anchors for scrubbed morph journey (Phase 24 replaces stage tween)
        if (scene3d.buildWaypoints) scene3d.buildWaypoints();
        ScrollTrigger.addEventListener('refresh', () => scene3d.buildWaypoints?.());

        // 14. Contact headline letters rise
        gsap.fromTo(contactChars, { yPercent: 110, opacity: 0, rotate: 8 }, {
            yPercent: 0, opacity: 1, rotate: 0, stagger: 0.025, ease: 'power2.out',
            scrollTrigger: { trigger: '#contact', start: 'top 80%', end: 'top 35%', scrub: 1 },
        });
        gsap.fromTo('.contact-form', { y: 80, opacity: 0 }, {
            y: 0, opacity: 1, ease: 'power2.out',
            scrollTrigger: { trigger: '#contact', start: 'top 80%', end: 'top 40%', scrub: 1 },
        });

        gsap.fromTo('.contact-form > *:not(.hp)', { y: 26, opacity: 0 }, {
            y: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: 'power3.out',
            scrollTrigger: { trigger: '.contact-form', start: 'top 75%', once: true },
        });

        // 15. Footer name rises letter by letter
        gsap.fromTo(footerChars, { yPercent: 120, rotate: 14, opacity: 0 }, {
            yPercent: 0, rotate: 0, opacity: 1, stagger: 0.03, ease: 'power3.out',
            scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: 1 },
        });

        // 16. Scroll speed bends moving content
        const skewTargets = gsap.utils.toArray('.project, .marquee, .skill-list');
        const setSkew = gsap.quickSetter(skewTargets, 'skewY', 'deg');
        const skew = { v: 0 };
        const clampSkew = gsap.utils.clamp(-7, 7);
        ScrollTrigger.create({
            onUpdate: (self) => {
                const v = clampSkew(self.getVelocity() / -400);
                if (Math.abs(v) > Math.abs(skew.v)) {
                    skew.v = v;
                    gsap.to(skew, { v: 0, duration: 0.8, ease: 'power3', overwrite: true, onUpdate: () => setSkew(skew.v) });
                }
            },
        });

        openHashLink();
        };
        setTimeout(ensureBelowFold, 80);
    }

    // ---- Cursor ring + magnetic buttons ------------------------------
    function initCursor() {
        if (reduceMotion || !hasGsap || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const cursor = document.getElementById('cursor');
        const xTo = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
        const yTo = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
        window.addEventListener('pointermove', (e) => {
            xTo(e.clientX);
            yTo(e.clientY);
            cursor.classList.add('is-visible');
        }, { passive: true });
        document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('is-visible'));

        const HOVERABLE = 'a, button, input, textarea, select, label, .cta-band';
        document.addEventListener('pointerover', (e) => {
            cursor.classList.toggle('is-link', !!e.target.closest(HOVERABLE));
        }, { passive: true });

        // Project cards tilt toward the cursor (on inner .project-card to compose with coverflow)
        gsap.utils.toArray('.project').forEach((item) => {
            const card = item.querySelector('.project-card');
            if (!card) return;
            gsap.set(card, { transformPerspective: 1100 });
            const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
            const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
            item.addEventListener('pointermove', (e) => {
                const r = item.getBoundingClientRect();
                ry(((e.clientX - r.left) / r.width - 0.5) * 10);
                rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
            });
            item.addEventListener('pointerleave', () => {
                rx(0);
                ry(0);
            });
        });

        document.querySelectorAll('.btn, .nav-cta, .nav-logo, .menu-toggle, .theme-toggle, .hero-badge').forEach((el) => {
            const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
            const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
            el.addEventListener('pointermove', (e) => {
                const r = el.getBoundingClientRect();
                mx((e.clientX - (r.left + r.width / 2)) * 0.35);
                my((e.clientY - (r.top + r.height / 2)) * 0.35);
            });
            el.addEventListener('pointerleave', () => {
                mx(0);
                my(0);
            });
        });
    }

    // ---- Particle scene (scene.js) -------------------------------------
    async function initScene() {
        try {
            const { startScene } = await import('/scene.js');
            startScene({
                state: scene3d,
                reduceMotion: reduceMotion || !hasGsap,
                palette: themePalette,
                whenVisible,
                pinOf: (id) => (hasGsap ? ScrollTrigger.getAll().find((t) => t.pin && t.trigger?.id === id) : null),
                onShock: () => { track('particle_shock'); sfx('shock'); },
            });
        } catch (err) {
            document.getElementById('scene-canvas')?.remove();
        }
    }

    // ---- AI assistant ---------------------------------------------------
    // Talks to /api/chat (api/chat.js). The Gemini key lives only on the server.
    const CHAT_ENDPOINT = '/api/chat';
    let askAI = () => false;
    function initChat() {
        const dock = document.getElementById('chatDock');
        if (!dock) return;
        const panel = document.getElementById('chatPanel');
        const toggle = document.getElementById('chatToggle');
        const closeBtn = document.getElementById('chatClose');
        const log = document.getElementById('chatLog');
        const form = document.getElementById('chatForm');
        const input = document.getElementById('chatInput');
        const send = form.querySelector('.chat-send');
        const suggest = document.getElementById('chatSuggest');
        const history = [];
        let busy = false;
        let open = false;

        // Hide the widget where the API can't run (GitHub Pages, Live Server) or has no key.
        dock.classList.add('is-unavailable');
        fetch(CHAT_ENDPOINT, { method: 'GET', headers: { Accept: 'application/json' } })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
                if (!d || !d.ok) return;
                dock.classList.remove('is-unavailable');
                root.classList.remove('chat-off');
            })
            .catch(() => {});

        const SOURCE_LABELS = {
            about: 'About', services: 'Services', experience: 'Experience', skills: 'Skills',
            projects: 'Projects', 'case-study': 'Case study', process: 'How I work', contact: 'Contact',
        };
        function addSources(sources) {
            const ids = (sources || []).filter((id) => SOURCE_LABELS[id]);
            if (!ids.length) return;
            const row = document.createElement('p');
            row.className = 'chat-sources';
            row.append('From: ');
            ids.forEach((id) => {
                const a = document.createElement('a');
                a.textContent = SOURCE_LABELS[id];
                a.href = id === 'case-study' ? '/case-study/field-service' : `#${id}`;
                if (id !== 'case-study') {
                    a.addEventListener('click', (e) => {
                        e.preventDefault();
                        if (window.matchMedia('(max-width: 640px)').matches) setOpen(false);
                        scrollToTarget(document.getElementById(id));
                    });
                }
                row.append(a);
            });
            log.append(row);
            log.scrollTop = log.scrollHeight;
        }

        function setOpen(next) {
            open = next;
            toggle.setAttribute('aria-expanded', String(open));
            dock.classList.toggle('is-open', open);
            dock.classList.remove('is-hidden');
            panel.hidden = !open;
            const phone = window.matchMedia('(max-width: 640px)').matches;
            if (open) {
                if (phone && lenis) lenis.stop();
                if (hasGsap && !reduceMotion) {
                    gsap.fromTo(panel, { opacity: 0, y: 24, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' });
                }
                if (!phone) input.focus({ preventScroll: true });
                log.scrollTop = log.scrollHeight;
            } else {
                if (lenis && !menuOpen) lenis.start();
                toggle.focus({ preventScroll: true });
            }
        }

        // Plain text in, with emails and links turned into anchors. Never innerHTML for replies.
        function addMessage(text, kind) {
            const p = document.createElement('p');
            p.className = `chat-msg is-${kind}`;
            const re = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+)/g;
            let last = 0;
            for (const m of text.matchAll(re)) {
                const value = m[0].replace(/[.,]+$/, '');
                p.append(text.slice(last, m.index));
                const a = document.createElement('a');
                a.textContent = value;
                if (/^https?:/.test(value)) {
                    a.href = value; a.target = '_blank'; a.rel = 'noopener';
                } else {
                    a.href = `mailto:${value}`;
                }
                p.append(a);
                last = m.index + value.length;
            }
            p.append(text.slice(last));
            log.append(p);
            log.scrollTop = log.scrollHeight;
            if (hasGsap && !reduceMotion) gsap.from(p, { opacity: 0, y: 10, duration: 0.35, ease: 'power2.out' });
            return p;
        }

        async function ask(question) {
            question = question.trim();
            if (!question || busy) return;
            busy = true;
            send.disabled = true;
            suggest.hidden = true;
            addMessage(question, 'user');
            history.push({ role: 'user', content: question });
            const typing = document.createElement('p');
            typing.className = 'chat-msg is-bot';
            typing.setAttribute('aria-label', 'Assistant is typing');
            typing.innerHTML = '<span class="chat-typing"><i></i><i></i><i></i></span>';
            log.append(typing);
            log.scrollTop = log.scrollHeight;
            try {
                const res = await fetch(CHAT_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ messages: history.slice(-12) }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.reply) throw new Error(data.error || '');
                history.push({ role: 'assistant', content: data.reply });
                addMessage(data.reply, 'bot');
                addSources(data.sources);
                track('chat_question');
            } catch (err) {
                history.pop();
                const reason = err.message && !/fetch|network/i.test(err.message) ? err.message : 'The assistant is offline right now.';
                addMessage(`${reason} You can email ${EMAIL} instead.`, 'error');
            } finally {
                typing.remove();
                busy = false;
                send.disabled = false;
            }
        }

        // Other parts of the page (project buttons, terminal) open the chat with a question
        askAI = (question) => {
            if (dock.classList.contains('is-unavailable')) return false;
            if (!open) setOpen(true);
            ask(question);
            return true;
        };
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.ask-ai');
            if (btn) askAI(btn.dataset.ask);
        });

        // Voice input (Chrome, Edge, Android). Hidden where the browser can't do it.
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const mic = document.getElementById('chatMic');
        if (Recognition && mic) {
            mic.hidden = false;
            let rec = null;
            const stop = () => { mic.setAttribute('aria-pressed', 'false'); rec = null; };
            mic.addEventListener('click', () => {
                if (rec) { rec.stop(); return; }
                rec = new Recognition();
                rec.lang = 'en-IN';
                rec.interimResults = true;
                rec.maxAlternatives = 1;
                mic.setAttribute('aria-pressed', 'true');
                rec.onresult = (e) => {
                    const text = [...e.results].map((r) => r[0].transcript).join(' ');
                    input.value = text;
                    if (e.results[e.results.length - 1].isFinal) {
                        input.value = '';
                        ask(text);
                    }
                };
                rec.onerror = (e) => {
                    if (e.error === 'not-allowed') addMessage('Microphone access was blocked. You can type your question instead.', 'error');
                    stop();
                };
                rec.onend = stop;
                try { rec.start(); } catch (err) { stop(); }
            });
        }

        toggle.addEventListener('click', () => setOpen(!open));
        closeBtn.addEventListener('click', () => setOpen(false));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false); });
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const q = input.value;
            input.value = '';
            ask(q);
        });
        suggest.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (btn) ask(btn.textContent);
        });
    }

    // ---- Command palette (Ctrl/Cmd + K, or "/") ------------------------
    function initPalette() {
        const palette = document.getElementById('palette');
        if (!palette) return;
        const input = document.getElementById('paletteInput');
        const list = document.getElementById('paletteList');
        const openers = document.querySelectorAll('[data-open-palette]');
        const go = (id) => () => scrollToTarget(id === 'home' ? 0 : document.getElementById(id));
        const click = (id) => () => document.getElementById(id)?.click();
        const commands = [
            { group: 'Go to', label: 'Home', run: go('home') },
            { group: 'Go to', label: 'About', run: go('about') },
            { group: 'Go to', label: 'Services', run: go('services') },
            { group: 'Go to', label: 'Experience', run: go('experience') },
            { group: 'Go to', label: 'Skills', run: go('skills') },
            { group: 'Go to', label: 'Projects', run: go('projects') },
            { group: 'Go to', label: 'How I work', run: go('process') },
            { group: 'Go to', label: 'Contact', run: go('contact') },
            { group: 'Read', label: 'Field-service app case study', run: () => { location.href = '/case-study/field-service'; } },
            { group: 'Read', label: 'T-shirt product page case study', run: () => { location.href = '/case-study/tshirt'; } },
            { group: 'Do', label: 'Plan my project with AI', run: go('brief'), when: () => !document.getElementById('brief').hidden },
            { group: 'Do', label: 'Download CV (PDF)', run: () => { location.href = CV_URL; } },
            { group: 'Do', label: 'Book a call', run: () => window.open(BOOKING_URL, '_blank', 'noopener'), when: () => Boolean(BOOKING_URL) },
            { group: 'Do', label: 'Open terminal', run: () => openTerminal() },
            { group: 'Do', label: 'Turn interface sounds on or off', run: () => setSound(!soundOn) },
            { group: 'Do', label: 'Ask the AI about Bharath', run: click('chatToggle'), when: () => !document.getElementById('chatDock')?.classList.contains('is-unavailable') },
            { group: 'Do', label: 'Message on WhatsApp', run: () => window.open('https://wa.me/919894169716', '_blank', 'noopener') },
            { group: 'Do', label: 'Copy email address', run: () => navigator.clipboard?.writeText(EMAIL).then(() => toast('Email copied')) },
            { group: 'Do', label: 'Change colour theme', run: click('themeToggle') },
            { group: 'Open', label: 'GitHub', run: () => window.open('https://github.com/Bharath09022002', '_blank', 'noopener') },
            { group: 'Open', label: 'LinkedIn', run: () => window.open('https://in.linkedin.com/in/bharathparthipan', '_blank', 'noopener') },
        ];
        let items = [];
        let index = 0;
        let lastFocus = null;

        function render() {
            const q = input.value.trim().toLowerCase();
            items = commands.filter((c) => (!c.when || c.when()) && `${c.group} ${c.label}`.toLowerCase().includes(q));
            index = Math.min(index, Math.max(items.length - 1, 0));
            list.replaceChildren();
            let group = '';
            items.forEach((c, i) => {
                if (c.group !== group) {
                    group = c.group;
                    const h = document.createElement('li');
                    h.className = 'palette-group';
                    h.setAttribute('role', 'presentation');
                    h.textContent = group;
                    list.append(h);
                }
                const li = document.createElement('li');
                li.className = 'palette-item';
                li.id = `palette-item-${i}`;
                li.setAttribute('role', 'option');
                li.setAttribute('aria-selected', String(i === index));
                li.textContent = c.label;
                li.addEventListener('mousemove', () => { if (index !== i) { index = i; mark(); } });
                li.addEventListener('click', () => runAt(i));
                list.append(li);
            });
            if (!items.length) {
                const li = document.createElement('li');
                li.className = 'palette-empty';
                li.textContent = 'No matches. Try "projects" or "email".';
                list.append(li);
            }
            mark();
        }
        function mark() {
            list.querySelectorAll('.palette-item').forEach((li, i) => li.setAttribute('aria-selected', String(i === index)));
            const active = document.getElementById(`palette-item-${index}`);
            if (active) {
                input.setAttribute('aria-activedescendant', active.id);
                active.scrollIntoView({ block: 'nearest' });
            } else {
                input.removeAttribute('aria-activedescendant');
            }
        }
        function setOpen(next) {
            if (next === !palette.hidden) return;
            if (next) {
                lastFocus = document.activeElement;
                if (menuOpen) setMenu(false);
                palette.hidden = false;
                sfx('open');
                input.value = '';
                index = 0;
                render();
                if (lenis) lenis.stop();
                if (hasGsap && !reduceMotion) {
                    gsap.fromTo('.palette-box', { opacity: 0, y: -16, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'power3.out' });
                }
                input.focus({ preventScroll: true });
                track('palette_open');
            } else {
                palette.hidden = true;
                if (lenis) lenis.start();
                lastFocus?.focus?.({ preventScroll: true });
            }
        }
        function runAt(i) {
            const c = items[i];
            if (!c) return;
            setOpen(false);
            c.run();
        }

        input.addEventListener('input', () => { index = 0; render(); });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); index = (index + 1) % Math.max(items.length, 1); mark(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); index = (index - 1 + items.length) % Math.max(items.length, 1); mark(); }
            else if (e.key === 'Enter') { e.preventDefault(); runAt(index); }
            else if (e.key === 'Tab') { e.preventDefault(); }
        });
        palette.addEventListener('click', (e) => { if (e.target === palette) setOpen(false); });
        openers.forEach((b) => b.addEventListener('click', () => setOpen(true)));
        document.addEventListener('keydown', (e) => {
            const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
            if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setOpen(palette.hidden); }
            else if (e.key === '/' && !typing && palette.hidden) { e.preventDefault(); setOpen(true); }
            else if (e.key === 'Escape' && !palette.hidden) setOpen(false);
        });
    }

    // Small confirmation message at the bottom of the screen
    function toast(text) {
        let el = document.getElementById('toast');
        if (!el) {
            el = document.createElement('p');
            el.id = 'toast';
            el.className = 'toast';
            el.setAttribute('role', 'status');
            document.body.append(el);
        }
        el.textContent = text;
        el.classList.add('is-on');
        clearTimeout(toast.t);
        toast.t = setTimeout(() => el.classList.remove('is-on'), 1800);
    }


    // ---- UI upgrade: interactions and extra scroll motion -------------
    function initExtras() {
        const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        const animate = hasGsap && !reduceMotion;

        // Live local time in the hero
        const timeEl = document.getElementById('localTime');
        if (timeEl) {
            const fmt = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
            const tick = () => { timeEl.textContent = `· ${fmt.format(new Date())} IST`; };
            tick();
            setInterval(tick, 30000);
        }

        // Text roll: duplicate label slides up on hover
        document.querySelectorAll('.nav-link, .nav-cta, .btn:not([type="submit"]), .project-links a, .contact-meta a, .mobile-menu-social a').forEach((el) => {
            if (el.querySelector('svg, .roll') || !el.textContent.trim()) return;
            const text = el.textContent.trim();
            const roll = document.createElement('span');
            roll.className = 'roll';
            const a = document.createElement('span');
            a.className = 'roll-a';
            a.textContent = text;
            const b = document.createElement('span');
            b.className = 'roll-b';
            b.setAttribute('aria-hidden', 'true');
            b.textContent = text;
            roll.append(a, b);
            el.replaceChildren(roll);
        });

        // Spotlight glow follows the pointer inside cards (one rAF per frame at most)
        const spots = document.querySelectorAll('.info-card, .timeline-card, .step, .service, .project-card, .contact-form');
        spots.forEach((el) => el.classList.add('spot'));
        if (fine) {
            let pending = null;
            document.addEventListener('pointermove', (e) => {
                const el = e.target.closest('.spot');
                if (!el) return;
                if (!pending) requestAnimationFrame(() => {
                    const { el: card, x, y } = pending;
                    const r = card.getBoundingClientRect();
                    card.style.setProperty('--mx', `${x - r.left}px`);
                    card.style.setProperty('--my', `${y - r.top}px`);
                    pending = null;
                });
                pending = { el, x: e.clientX, y: e.clientY };
            }, { passive: true });
        }

        // Page wipe when leaving for the case study
        const wipe = document.getElementById('pageWipe');
        document.querySelectorAll('a[href^="/case-study"]').forEach((link) => {
            link.addEventListener('click', (e) => {
                if (!animate || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                gsap.to(wipe, { scaleY: 1, duration: 0.6, ease: 'expo.inOut', onComplete: () => { location.href = link.href; } });
            });
        });
        window.addEventListener('pageshow', () => { if (hasGsap) gsap.set(wipe, { scaleY: 0 }); });

        // CTA band marquee: always moving, speeds up and flips with scroll
        const ctaTrack = document.getElementById('ctaTrack');
        ctaTrack.innerHTML += ctaTrack.innerHTML;

        if (!animate) return;

        {
            let pos = 0;
            let dir = -1;
            const seen = whenVisible(ctaTrack);
            gsap.ticker.add((time, delta) => {
                if (!seen.on) return;
                const v = scene3d.velocity;
                if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
                pos += dir * (0.06 + Math.min(Math.abs(v) * 0.025, 0.8)) * delta;
                const half = ctaTrack.scrollWidth / 2;
                if (pos <= -half) pos += half;
                if (pos > 0) pos -= half;
                ctaTrack.style.transform = `translate3d(${pos}px, 0, 0)`;
            });
            gsap.fromTo('#ctaBand', { rotate: -2.5, scale: 1.04 }, {
                rotate: 0, scale: 1, ease: 'none',
                scrollTrigger: { trigger: '#ctaBand', start: 'top bottom', end: 'bottom 40%', scrub: true },
            });
        }

        // Hero badge spins faster with scroll speed and fades as the hero leaves
        const badgeText = document.getElementById('heroBadgeText');
        if (badgeText) {
            let rot = 0;
            const seen = whenVisible(badgeText);
            gsap.ticker.add((time, delta) => {
                if (!seen.on) return;
                rot += (0.012 + Math.min(Math.abs(scene3d.velocity) * 0.01, 0.4)) * delta;
                badgeText.style.transform = `rotate(${rot % 360}deg)`;
            });
            gsap.fromTo('#heroBadge', { opacity: 1, scale: 1 }, {
                opacity: 0, scale: 0.6, ease: 'none', immediateRender: false,
                scrollTrigger: { trigger: '#home', start: 'top top', end: '45% top', scrub: true },
            });
            gsap.from('#heroBadge', { scale: 0, rotate: -120, duration: 1.2, delay: 2.6, ease: 'back.out(1.6)' });
        }

        // Hero letters hop when the pointer touches them
        if (fine) {
            gsap.utils.toArray('.hero-line .char').forEach((c) => {
                c.addEventListener('pointerenter', () => {
                    gsap.fromTo(c, { yPercent: 0 }, { yPercent: -16, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 1, overwrite: 'auto' });
                });
            });
        }

        // Giant outlined words drift sideways behind sections
        const GHOSTS = { about: 'About', services: 'Services', experience: 'Experience', process: 'Process' };
        Object.entries(GHOSTS).forEach(([id, word]) => {
            const section = document.getElementById(id);
            if (!section) return;
            const ghost = document.createElement('div');
            ghost.className = 'ghost';
            ghost.setAttribute('aria-hidden', 'true');
            ghost.textContent = word;
            section.prepend(ghost);
            gsap.fromTo(ghost, { xPercent: 8 }, {
                xPercent: -38, ease: 'none',
                scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
            });
        });

        // Service icons draw themselves in
        gsap.utils.toArray('.service').forEach((card) => {
            const shapes = card.querySelectorAll('.service-icon rect, .service-icon path, .service-icon ellipse');
            shapes.forEach((s) => {
                s.setAttribute('pathLength', '1');
                s.style.strokeDasharray = '1';
            });
            gsap.fromTo(shapes, { strokeDashoffset: 1 }, {
                strokeDashoffset: 0, stagger: 0.1, ease: 'none',
                scrollTrigger: { trigger: card, start: 'top 90%', end: 'top 45%', scrub: true },
            });
        });

        // Timeline dates slide in from the left as their card arrives
        gsap.utils.toArray('.timeline-when').forEach((el) => {
            gsap.fromTo(el, { x: -30, opacity: 0 }, {
                x: 0, opacity: 1, ease: 'power2.out',
                scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 65%', scrub: 1 },
            });
        });

        // Process steps tilt toward the pointer
        if (fine) {
            gsap.utils.toArray('.step').forEach((el) => {
                gsap.set(el, { transformPerspective: 900 });
                const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3' });
                const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3' });
                el.addEventListener('pointermove', (e) => {
                    const r = el.getBoundingClientRect();
                    ry(((e.clientX - r.left) / r.width - 0.5) * 12);
                    rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
                });
                el.addEventListener('pointerleave', () => { rx(0); ry(0); });
            });
        }
    }

    // Projects: drag the track sideways (moves the page through the pinned range).
    // Called once the projects pin exists.
    function initProjectDrag() {
        const viewport = document.querySelector('.projects-viewport');
        const cursor = document.getElementById('cursor');
        const cursorLabel = document.getElementById('cursorLabel');
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || !lenis || !viewport || !projectsST) return;
        viewport.classList.add('is-draggable');
        let drag = null;
        let moved = false;
        viewport.addEventListener('pointerenter', () => { cursorLabel.textContent = 'Drag'; cursor.classList.add('is-label'); });
        viewport.addEventListener('pointerleave', () => cursor.classList.remove('is-label'));
        // Links and images would otherwise start the browser's own drag and cancel ours
        viewport.addEventListener('dragstart', (e) => e.preventDefault());
        viewport.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || e.pointerType === 'touch') return;
            drag = { x: e.clientX, scroll: lenis.scroll };
            moved = false;
        });
        window.addEventListener('pointermove', (e) => {
            if (!drag) return;
            const dx = e.clientX - drag.x;
            if (!moved && Math.abs(dx) < 6) return;
            if (!moved) {
                moved = true;
                viewport.classList.add('is-dragging');
            }
            const target = Math.min(projectsST.end, Math.max(projectsST.start, drag.scroll - dx * 1.4));
            lenis.scrollTo(target, { immediate: true });
        }, { passive: true });
        const endDrag = () => {
            if (!drag) return;
            drag = null;
            viewport.classList.remove('is-dragging');
            setTimeout(() => { moved = false; }, 0); // after the click that follows a drag
        };
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
        viewport.addEventListener('click', (e) => {
            if (moved) {
                e.preventDefault();
                e.stopPropagation();
                moved = false;
            }
        }, true);
    }

    // ---- Sound switch ----------------------------------------------------
    const soundToggle = document.getElementById('soundToggle');
    function setSound(on) {
        soundOn = on;
        if (soundToggle) soundToggle.checked = on;
        try { localStorage.setItem('bp-sound', on ? '1' : '0'); } catch (err) { /* storage blocked */ }
        if (on) sfx('open');
        toast(on ? 'Sounds on' : 'Sounds off');
    }
    if (soundToggle) {
        soundToggle.checked = soundOn;
        soundToggle.addEventListener('change', () => setSound(soundToggle.checked));
    }
    document.addEventListener('click', (e) => { if (e.target.closest('a, button, .theme-swatch, .cta-band')) sfx('click'); });
    document.addEventListener('pointerover', (e) => { if (e.target.closest('.nav-link, .rail a, .palette-item')) sfx('tick'); }, { passive: true });

    // ---- Booking and CV links -------------------------------------------
    function initLinks() {
        if (BOOKING_URL) {
            document.querySelectorAll('[data-booking]').forEach((a) => { a.href = BOOKING_URL; a.hidden = false; });
        }
        document.querySelectorAll('[data-cv]').forEach((a) => a.addEventListener('click', () => track('cv_download')));
    }

    // ---- AI project brief ------------------------------------------------
    function initBrief() {
        const section = document.getElementById('brief');
        const form = document.getElementById('briefForm');
        if (!section || !form) return;
        const statusEl = document.getElementById('briefStatus');
        const out = document.getElementById('briefOut');
        const submit = document.getElementById('briefSubmit');
        let current = null;

        fetch('/api/brief', { headers: { Accept: 'application/json' } })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
                if (!d || !d.ok) return;
                section.hidden = false;
                if (hasGsap) ScrollTrigger.refresh();
            })
            .catch(() => {});

        const COLS = [['users', 'Who uses it'], ['screens', 'Main screens'], ['features', 'First version'], ['stack', 'Suggested stack']];
        function asText(b) {
            const lines = [`Project: ${b.title}`, '', b.summary, ''];
            COLS.forEach(([k, label]) => { if (b[k].length) lines.push(`${label}:`, ...b[k].map((x) => `- ${x}`), ''); });
            if (b.questions.length) lines.push('Questions to answer:', ...b.questions.map((x) => `- ${x}`));
            return lines.join('\n').trim();
        }
        function render(b) {
            document.getElementById('briefTitle').textContent = b.title;
            document.getElementById('briefSummary').textContent = b.summary;
            const cols = document.getElementById('briefCols');
            cols.replaceChildren();
            [...COLS, ['questions', 'Questions I would ask']].forEach(([k, label]) => {
                if (!b[k].length) return;
                const div = document.createElement('div');
                const h = document.createElement('h4');
                h.textContent = label;
                const ul = document.createElement('ul');
                ul.className = 'tick-list';
                b[k].forEach((x) => { const li = document.createElement('li'); li.textContent = x; ul.append(li); });
                div.append(h, ul);
                cols.append(div);
            });
            out.hidden = false;
            if (hasGsap && !reduceMotion) {
                gsap.fromTo(out, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' });
                gsap.fromTo(cols.querySelectorAll('li'), { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.03, delay: 0.2, ease: 'power2.out' });
            }
            if (hasGsap) ScrollTrigger.refresh();
            out.focus({ preventScroll: true });
            scrollToTarget(out);
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const idea = form.elements.idea.value.trim();
            if (idea.length < 20) {
                statusEl.textContent = 'Describe your idea in a sentence or two.';
                statusEl.className = 'form-status is-error';
                form.elements.idea.focus();
                return;
            }
            submit.disabled = true;
            submit.textContent = 'Drafting…';
            statusEl.className = 'form-status';
            statusEl.innerHTML = '<span class="brief-loading" aria-label="Working"><i></i><i></i><i></i></span>';
            try {
                const res = await fetch('/api/brief', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ idea, type: form.elements.type.value }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.brief) throw new Error(data.error || 'The brief helper is offline right now.');
                current = data.brief;
                statusEl.textContent = '';
                render(current);
                track('brief_made', { type: form.elements.type.value });
            } catch (err) {
                statusEl.textContent = `${err.message} You can still use the contact form below.`;
                statusEl.className = 'form-status is-error';
            } finally {
                submit.disabled = false;
                submit.textContent = 'Draft my brief';
            }
        });

        document.getElementById('briefUse').addEventListener('click', () => {
            if (!current) return;
            const contact = document.getElementById('contactForm');
            contact.elements.message.value = asText(current);
            const type = form.elements.type.value;
            [...contact.elements.type.options].forEach((o) => { o.selected = o.value === type || o.text === type; });
            scrollToTarget(document.getElementById('contact'));
            setTimeout(() => contact.elements.name.focus({ preventScroll: true }), 1200);
            toast('Brief added to the contact form');
        });
        document.getElementById('briefCopy').addEventListener('click', () => {
            if (current) navigator.clipboard?.writeText(asText(current)).then(() => toast('Brief copied'));
        });
    }

    // ---- GitHub activity (public events, last ~13 weeks; no repo names shown) ----
    async function initGitHub() {
        const wrap = document.getElementById('ghActivity');
        if (!wrap) return;
        const USER = 'Bharath09022002';
        let data = null;
        try { data = JSON.parse(sessionStorage.getItem('bp-gh') || 'null'); } catch (err) { /* storage blocked */ }
        if (!data || Date.now() - data.at > 3600e3) {
            try {
                const [userRes, ...pages] = await Promise.all([
                    fetch(`https://api.github.com/users/${USER}`),
                    ...[1, 2, 3].map((p) => fetch(`https://api.github.com/users/${USER}/events/public?per_page=100&page=${p}`)),
                ]);
                if (!userRes.ok) return;
                const user = await userRes.json();
                const events = (await Promise.all(pages.map((r) => (r.ok ? r.json() : [])))).flat();
                const days = {};
                events.forEach((ev) => {
                    const day = ev.created_at?.slice(0, 10);
                    if (!day) return;
                    const n = ev.type === 'PushEvent' ? (ev.payload?.size || 1) : 1;
                    days[day] = (days[day] || 0) + n;
                });
                data = { at: Date.now(), repos: user.public_repos, days, last: events[0]?.created_at || null };
                try { sessionStorage.setItem('bp-gh', JSON.stringify(data)); } catch (err) { /* storage blocked */ }
            } catch (err) { return; }
        }
        const grid = document.getElementById('ghGrid');
        const today = new Date();
        const start = new Date(today);
        start.setDate(today.getDate() - (7 * 13 - 1) - today.getDay());
        let active = 0;
        let total = 0;
        for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
            const key = d.toISOString().slice(0, 10);
            const n = data.days[key] || 0;
            if (n) active++;
            total += n;
            const cell = document.createElement('i');
            cell.dataset.l = n === 0 ? 0 : n < 3 ? 1 : n < 8 ? 2 : 3;
            cell.title = `${key}: ${n} contribution${n === 1 ? '' : 's'}`;
            grid.append(cell);
        }
        const ago = data.last ? Math.max(0, Math.round((Date.now() - new Date(data.last)) / 864e5)) : null;
        // Client work is private, so public activity can look thin: show the grid only when it's busy
        const busy = total >= 30 && active >= 12;
        grid.hidden = !busy;
        document.getElementById('ghStats').textContent =
            `${data.repos} public repos` + (busy ? ` · ${total} public events on ${active} days` : '') + (ago !== null ? ` · last active ${ago === 0 ? 'today' : `${ago} day${ago === 1 ? '' : 's'} ago`}` : '');
        wrap.hidden = false;
    }

    // ---- Terminal ----------------------------------------------------------
    let openTerminal = () => {};
    function initTerminal() {
        const term = document.getElementById('term');
        if (!term) return;
        const log = document.getElementById('termLog');
        const form = document.getElementById('termForm');
        const input = document.getElementById('termInput');
        const history = [];
        let hIndex = 0;
        let lastFocus = null;
        const SECTIONS = ['home', 'about', 'services', 'experience', 'skills', 'projects', 'process', 'brief', 'contact'];

        function line(text, cls = 't-out') {
            const p = document.createElement('p');
            p.className = cls;
            p.textContent = text;
            log.append(p);
            log.scrollTop = log.scrollHeight;
            return p;
        }
        function linkLine(label, href) {
            const p = line('', 't-out');
            const a = document.createElement('a');
            a.href = href;
            a.textContent = label;
            if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
            p.append(a);
        }
        const goTo = (id) => { setOpen(false); scrollToTarget(id === 'home' ? 0 : document.getElementById(id)); };

        const COMMANDS = {
            help: () => line([
                'about        who Bharath is',
                'skills       what he works with',
                'projects     selected work',
                'experience   work and study',
                'contact      how to reach him',
                'hire         jump to the contact form',
                'brief        plan your project with AI',
                'ask <q>      ask the AI assistant',
                'cv           download the CV (PDF)',
                'goto <name>  scroll to a section (ls lists them)',
                'theme <name> indigo, ocean, ember, forest, paper',
                'style <name> flat, glass, neu',
                'sound on|off interface sounds',
                'github, linkedin, whatsapp, email',
                'clear, exit',
            ].join('\n')),
            about: () => line('Bharath Parthipan. Full-stack (MERN) and Flutter developer in Tiruppur, India.\nFreelancer since 2026, moving into AI engineering. Available for freelance work.'),
            whoami: () => line('visitor. Bharath would like to know who you are: type "hire".'),
            skills: () => line('frontend  React, JavaScript, Tailwind CSS, HTML and CSS\nbackend   Node.js, Express, MongoDB, Socket.IO\nmobile    Flutter, Dart, Riverpod, Firebase\nlearning  LLM APIs, RAG, AI agents, Python'),
            projects: () => {
                line('01 Field-service technician app   Flutter, Socket.IO, Firebase\n02 Scroll-driven T-shirt page      Next.js, React, Tailwind\n03 College library system         Node, Express, MongoDB\n04 Canteen payment system          Node, Express, MongoDB');
                linkLine('Read the field-service case study', '/case-study/field-service');
                linkLine('Read the T-shirt page case study', '/case-study/tshirt');
            },
            experience: () => line('Aug 2026 to now  Freelance full-stack and Flutter developer\nMCA             RVS College of Arts and Science\nBCA             RVS College of Arts and Science'),
            contact: () => { line(`email     ${EMAIL}\nphone     +91 98941 69716`); linkLine('WhatsApp', 'https://wa.me/919894169716'); },
            hire: () => { line('Opening the contact form…', 't-acc'); goTo('contact'); },
            brief: () => {
                if (document.getElementById('brief').hidden) return line('The brief helper is offline here. Try "hire".', 't-err');
                goTo('brief');
            },
            cv: () => { line('Downloading the CV…', 't-acc'); location.href = CV_URL; },
            ls: () => line(SECTIONS.join('  ')),
            goto: (arg) => {
                const id = arg ? SECTIONS.find((s) => s.startsWith(arg.toLowerCase())) : null;
                if (!id) return line(`Unknown section. Try: ${SECTIONS.join(', ')}`, 't-err');
                goTo(id);
            },
            theme: (arg) => {
                const key = Object.keys(THEMES).find((k) => k === (arg || '').toLowerCase());
                if (!key) return line(`Themes: ${Object.keys(THEMES).join(', ')}`, 't-err');
                changeTheme(() => { themeState = { key, accent: null }; }, innerWidth / 2, innerHeight / 2);
                line(`Theme set to ${THEMES[key].name}.`, 't-acc');
            },
            style: (arg) => {
                const v = (arg || '').toLowerCase().replace('neumorphism', 'neu');
                if (!['flat', 'glass', 'neu'].includes(v)) return line('Styles: flat, glass, neu', 't-err');
                changeTheme(() => setSurface(v), innerWidth / 2, innerHeight / 2);
                line(`Card style set to ${v}.`, 't-acc');
            },
            sound: (arg) => {
                if (!['on', 'off'].includes(arg)) return line('Use: sound on, or sound off', 't-err');
                setSound(arg === 'on');
                line(`Sounds ${arg}.`, 't-acc');
            },
            ask: (arg) => {
                if (!arg) return line('Use: ask <your question>', 't-err');
                setOpen(false);
                if (!askAI(arg)) { setOpen(true); line('The AI assistant is offline here.', 't-err'); }
            },
            github: () => window.open('https://github.com/Bharath09022002', '_blank', 'noopener'),
            linkedin: () => window.open('https://in.linkedin.com/in/bharathparthipan', '_blank', 'noopener'),
            whatsapp: () => window.open('https://wa.me/919894169716', '_blank', 'noopener'),
            email: () => navigator.clipboard?.writeText(EMAIL).then(() => line('Email copied to the clipboard.', 't-acc')),
            date: () => line(new Date().toString()),
            sudo: () => line('Permission denied. Try "hire" instead.', 't-err'),
            clear: () => log.replaceChildren(),
            exit: () => setOpen(false),
        };

        function run(raw) {
            const text = raw.trim();
            if (!text) return;
            line(text, 't-cmd');
            history.push(text);
            hIndex = history.length;
            const [cmd, ...rest] = text.split(/\s+/);
            const fn = COMMANDS[cmd.toLowerCase()];
            if (fn) fn(rest.join(' '));
            else line(`command not found: ${cmd}. Type "help".`, 't-err');
            track('terminal_command', { cmd: fn ? cmd.toLowerCase() : 'unknown' });
        }

        function setOpen(next) {
            if (next === !term.hidden) return;
            if (next) {
                lastFocus = document.activeElement;
                if (menuOpen) setMenu(false);
                term.hidden = false;
                if (lenis) lenis.stop();
                sfx('open');
                if (!log.childElementCount) line('Welcome to bharath@portfolio. Type "help" to see what you can do.', 't-acc');
                if (hasGsap && !reduceMotion) gsap.fromTo('.term-box', { opacity: 0, y: -16, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'power3.out' });
                input.focus({ preventScroll: true });
            } else {
                term.hidden = true;
                if (lenis) lenis.start();
                lastFocus?.focus?.({ preventScroll: true });
            }
        }
        openTerminal = () => setOpen(true);

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const v = input.value;
            input.value = '';
            run(v);
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowUp') { e.preventDefault(); hIndex = Math.max(0, hIndex - 1); input.value = history[hIndex] || ''; }
            else if (e.key === 'ArrowDown') { e.preventDefault(); hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ''; }
            else if (e.key === 'Tab') {
                e.preventDefault();
                const match = Object.keys(COMMANDS).filter((c) => c.startsWith(input.value.toLowerCase()));
                if (match.length === 1) input.value = `${match[0]} `;
                else if (match.length > 1) line(match.join('  '));
            }
        });
        document.getElementById('termClose').addEventListener('click', () => setOpen(false));
        term.addEventListener('click', (e) => { if (e.target === term) setOpen(false); });
        document.addEventListener('keydown', (e) => {
            const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
            if (e.key === '`' && !typing && term.hidden) { e.preventDefault(); setOpen(true); }
            else if (e.key === 'Escape' && !term.hidden) setOpen(false);
        });
    }

    // ---- Skills 3D tag sphere (CSS 3D, desktop only, no WebGL) -------
    function initSkillsSphere() {
        const skillsSec = document.getElementById('skills');
        const wrap = document.getElementById('skillSphereWrap');
        const sphere = document.getElementById('skillSphere');
        if (!skillsSec || !wrap || !sphere || reduceMotion) return;

        const sourceItems = [...document.querySelectorAll('#skills .skill-list li')];
        if (!sourceItems.length) return;

        const R = 165;
        const golden = Math.PI * (3 - Math.sqrt(5));
        const nodes = sourceItems.map((li, i) => {
            const el = document.createElement('span');
            el.className = 'skill-tag';
            if (li.closest('.skill-list-soft')) el.classList.add('is-soft');
            el.textContent = li.textContent.trim();
            sphere.append(el);

            const y = 1 - ((i + 0.5) / sourceItems.length) * 2;
            const rad = Math.sqrt(Math.max(0, 1 - y * y));
            const th = golden * i;
            return {
                el,
                x: Math.cos(th) * rad * R,
                y: y * R,
                z: Math.sin(th) * rad * R,
            };
        });

        let active = false;
        const syncMode = () => {
            active = window.innerWidth >= 768 && !reduceMotion;
            skillsSec.classList.toggle('is-sphere', active);
        };
        syncMode();
        window.addEventListener('resize', syncMode);

        let vx = 0.0018;
        let vy = 0.0045;
        let dragging = false;
        let lastX = 0;
        let lastY = 0;

        wrap.addEventListener('pointerdown', (e) => {
            if (!active) return;
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            wrap.classList.add('is-dragging');
            wrap.setPointerCapture?.(e.pointerId);
        });
        wrap.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            vy = Math.max(-0.08, Math.min(0.08, dx * 0.006));
            vx = Math.max(-0.08, Math.min(0.08, -dy * 0.006));
        });
        const stopDrag = () => {
            if (!dragging) return;
            dragging = false;
            wrap.classList.remove('is-dragging');
        };
        wrap.addEventListener('pointerup', stopDrag);
        wrap.addEventListener('pointercancel', stopDrag);

        const seen = whenVisible(wrap);
        const step = (dtScale = 1) => {
            if (!active || !seen.on || document.hidden) return;
            if (!dragging) {
                const scrollSpin = Math.max(-0.035, Math.min(0.035, scene3d.velocity * 0.0012));
                vy += (0.0045 + scrollSpin - vy) * 0.05;
                vx += (0.0018 - vx) * 0.05;
            }
            const ax = vx * dtScale;
            const ay = vy * dtScale;
            const cx = Math.cos(ax), sx = Math.sin(ax);
            const cy = Math.cos(ay), sy = Math.sin(ay);

            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                // Rotate around Y then X
                const x1 = n.x * cy + n.z * sy;
                const z1 = -n.x * sy + n.z * cy;
                const y2 = n.y * cx - z1 * sx;
                const z2 = n.y * sx + z1 * cx;
                const len = Math.hypot(x1, y2, z2) || 1;
                const norm = R / len;
                n.x = x1 * norm;
                n.y = y2 * norm;
                n.z = z2 * norm;

                const depth = (n.z / R + 1) * 0.5; // 0 (back) -> 1 (front)
                const alpha = 0.22 + 0.78 * Math.pow(depth, 1.35);
                const scale = 0.76 + 0.34 * depth;
                n.el.style.transform = `translate3d(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px, ${n.z.toFixed(1)}px) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
                n.el.style.opacity = alpha.toFixed(3);
                n.el.style.zIndex = String(Math.round(depth * 100));
            }
        };

        step(0);
        if (hasGsap) {
            gsap.ticker.add((_, delta) => step(Math.min(2.5, (delta || 16.67) / 16.67)));
        } else {
            const loop = () => {
                step(1);
                requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);
        }
    }

    // ---- Phone mockup: pause its CSS loops while off screen -----------------
    function initPhone() {
        const screen = document.querySelector('.phone-screen');
        if (screen) whenVisible(screen, (on) => screen.classList.toggle('is-paused', !on));
    }

    // ---- Offline support (deployed site only, so local edits never go stale) ----
    if ('serviceWorker' in navigator && !isLocal) {
        window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
    }

    if (hasGsap) ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: 'visibilitychange,resize' });
    initLinks();
    initExtras();
    initMotion();
    setTimeout(() => initScene(), 200);
    const onNear = (el, fn) => {
        if (!el || !('IntersectionObserver' in window)) { fn(); return; }
        const io = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            fn();
        }, { rootMargin: '500px' });
        io.observe(el);
    };
    onNear(document.getElementById('skills'), initSkillsSphere);
    onNear(document.getElementById('skills'), initMarquee);
    onNear(document.getElementById('projects'), initGitHub);
    onNear(document.getElementById('ctaBand'), initBrief);
    onNear(document.querySelector('.phone-screen'), initPhone);
    setTimeout(() => {
        initPalette();
        initTerminal();
        initCursor();
        initChat();
    }, 500);
})();
