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

    // Shared state read by the 3D scene every frame.
    // stage: 0 sphere, 1 galaxy, 2 wave field, 3 ring, 4 sphere again
    const scene3d = {
        intro: reduceMotion || !hasGsap ? 0 : 1,
        x: 0,
        y: 0,
        scale: 1,
        camZ: 9,
        velocity: 0,
        write: 1,
        writeFade: 0,
        dragonAct: 0,
        lionRoar: 0,
        roarWave: 0,
        eleAct: 0,
        impact: 0,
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

        // 1. Loader counts up, splits open, then the hero builds (Phase 11 dragon writes name on first visit)
        let seen = false;
        try {
            seen = sessionStorage.getItem('bp-seen') === '1';
            sessionStorage.setItem('bp-seen', '1');
        } catch (err) { /* storage blocked: play the full loader */ }

        const heroTitle = document.querySelector('.hero-title');
        const fullWriteIntro = !seen;
        if (fullWriteIntro) {
            root.classList.add('hero-writing');
            gsap.set('.hero-line', { y: 0, yPercent: 0 });
            scene3d.write = 0;
            scene3d.writeFade = 1;
            scene3d.writeFly = 1;
            scene3d.writeShort = 0;
        } else {
            gsap.set('.hero-line', { y: 0, yPercent: 105 });
            scene3d.write = 0;
            scene3d.writeFade = 0;
            scene3d.writeFly = 1;
            scene3d.writeShort = 1;
        }

        const intro = gsap.timeline({ paused: true });
        if (fullWriteIntro) {
            intro
                .to(scene3d, { intro: 0, duration: 0.4, ease: 'power2.out' }, 0)
                .fromTo(scene3d, { camZ: 13 }, { camZ: 9, duration: 0.9, ease: 'power3.out' }, 0)
                .to(scene3d, { dragonAct: 1, duration: 0.35, ease: 'power2.out' }, 0)
                .to(scene3d, { write: 1, duration: 2.35, ease: 'none' }, 0.08)
                .add(() => {
                    root.classList.remove('hero-writing');
                }, 2.42)
                .to(scene3d, { dragonAct: 0, duration: 0.75, ease: 'power2.inOut' }, 2.35)
                .to(scene3d, { writeFly: 0, duration: 0.8, ease: 'power2.inOut' }, 2.42)
                .to(scene3d, { writeFade: 0, duration: 1.1, ease: 'power2.inOut' }, 2.5)
                .set('.mask', { overflow: 'visible' }, 2.45);
        } else {
            intro
                .to(scene3d, { intro: 0, duration: 0.7, ease: 'power3.inOut' }, 0)
                .fromTo(scene3d, { camZ: 13 }, { camZ: 9, duration: 1.0, ease: 'power3.out' }, 0)
                .to('.hero-line', { yPercent: 0, duration: 0.65, stagger: 0.06, ease: 'power4.out' }, 0)
                .to(scene3d, { write: 1, duration: 1.05, ease: 'power1.inOut' }, 0)
                .to(scene3d, { writeFly: 0, duration: 1.2, ease: 'power2.out' }, 0)
                .set('.mask', { overflow: 'visible' }, 0.7);
        }

        let introDone = false;
        let introFallbackTimer = 0;
        const cleanupSkip = () => {
            clearTimeout(introFallbackTimer);
            scene3d.onReady = null;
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
            root.classList.remove('hero-writing');
            intro.progress(1);
            gsap.set('.hero-line', { y: 0, yPercent: 0, opacity: 1 });
            gsap.set('.hero-status, .hero-foot, .hero-facts, .hero-facts > div', { opacity: 1, y: 0 });
            gsap.set('.mask', { overflow: 'visible' });
            scene3d.intro = 0;
            scene3d.camZ = 9;
            scene3d.write = 1;
            scene3d.writeFade = 0;
            scene3d.writeFly = 0;
            scene3d.dragonAct = 0;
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
                        clearTimeout(introFallbackTimer);
                        scene3d.onReady = null;
                        intro.play(0);
                    };
                    if (scene3d.ready || !fullWriteIntro) startIntro();
                    else {
                        scene3d.onReady = startIntro;
                        introFallbackTimer = setTimeout(startIntro, 1500);
                    }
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

        // 4b. Lion roar sequence when #about settles
        let roarTl = null;
        ScrollTrigger.create({
            trigger: '#about',
            start: 'top 62%',
            onEnter: () => {
                roarTl?.kill();
                scene3d.roarWave = 0;
                roarTl = gsap.timeline()
                    .to(scene3d, { lionRoar: 1, duration: 0.35, ease: 'power2.out' }, 0)
                    .to(scene3d, { roarWave: 1, duration: 1.15, ease: 'power2.out' }, 0.12)
                    .to(scene3d, { lionRoar: 0, duration: 0.9, ease: 'power2.inOut' }, 0.9)
                    .set(scene3d, { roarWave: 0 }, 1.3);
            },
            onLeaveBack: () => {
                roarTl?.kill();
                scene3d.lionRoar = 0;
                scene3d.roarWave = 0;
            },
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

        // 6c. Services: Charging Elephant breaks/cracks cards on impact
        const services = gsap.utils.toArray('.service');
        services.forEach((card, i) => {
            card.style.setProperty('--i', i);
            const crackSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            crackSvg.setAttribute('class', 'card-cracks');
            crackSvg.setAttribute('viewBox', '0 0 400 220');
            crackSvg.setAttribute('preserveAspectRatio', 'none');
            crackSvg.setAttribute('aria-hidden', 'true');
            crackSvg.innerHTML = '<path d="M214 0 L196 46 L228 96 L186 154 L208 220 M196 46 L112 72 L68 58 M228 96 L318 122 L364 104 M186 154 L98 182"/>';
            card.appendChild(crackSvg);

            gsap.fromTo(card, { y: 140, rotationX: -22, opacity: 0, transformPerspective: 1100 }, {
                y: 0, rotationX: 0, opacity: 1, ease: 'power2.out',
                scrollTrigger: {
                    trigger: card, start: 'top bottom', end: 'top 52%', scrub: 1,
                    onUpdate: (self) => {
                        const hit = Math.max(0, Math.sin(Math.PI * Math.max(0, (self.progress - 0.30) / 0.70)));
                        const scar = self.progress > 0.3 ? Math.max(0.35, hit * 0.98) : hit * 0.95;
                        card.style.setProperty('--crack', scar.toFixed(2));
                        card.classList.toggle('is-struck', self.progress > 0.32 && self.progress < 0.96);
                        if (hit > 0.2) {
                            scene3d.eleAct = Math.max(scene3d.eleAct, hit);
                            scene3d.impact = Math.max(scene3d.impact, hit);
                        }
                    },
                },
            });
            const next = services[i + 1];
            if (next) {
                gsap.fromTo(card, { scale: 1, opacity: 1 }, {
                    scale: 0.9, opacity: 0.35, ease: 'none', immediateRender: false,
                    scrollTrigger: { trigger: next, start: 'top 85%', end: 'top 25%', scrub: true },
                });
            }
        });
        ScrollTrigger.create({
            trigger: '#services',
            start: 'top 75%',
            end: 'bottom 25%',
            scrub: 0.5,
            onUpdate: (self) => {
                scene3d.eleAct = Math.sin(Math.PI * self.progress);
                scene3d.impact = Math.sin(Math.PI * Math.min(1, Math.max(0, (self.progress - 0.15) / 0.7)));
            },
            onLeave: () => { scene3d.eleAct = 0; scene3d.impact = 0; },
            onLeaveBack: () => { scene3d.eleAct = 0; scene3d.impact = 0; },
        });

        // 8. Timeline line draws and each card shatters rock shards into the asteroid stream
        gsap.fromTo(progress, { scaleY: 0 }, {
            scaleY: 1, ease: 'none',
            scrollTrigger: { trigger: timeline, start: 'top 65%', end: 'bottom 60%', scrub: true },
        });
        gsap.utils.toArray('.timeline-item').forEach((item, idx) => {
            const cardEl = item.querySelector('.timeline-card');
            if (cardEl) {
                const shards = document.createElement('div');
                shards.className = 'card-shards';
                shards.setAttribute('aria-hidden', 'true');
                const offsets = [
                    ['85%', '12%', '140px', '-80px', '110deg'],
                    ['92%', '44%', '190px', '-24px', '-95deg'],
                    ['76%', '84%', '160px', '75px', '145deg'],
                    ['18%', '10%', '-110px', '-90px', '-120deg'],
                    ['10%', '72%', '-125px', '65px', '85deg'],
                    ['52%', '6%', '65px', '-130px', '-75deg'],
                ];
                shards.innerHTML = offsets.map(([l, t, sx, sy, sr]) =>
                    `<span class="card-shard" style="left:${l};top:${t};--sx:${sx};--sy:${sy};--sr:${sr}"></span>`
                ).join('');
                cardEl.appendChild(shards);
            }
            ScrollTrigger.create({
                trigger: item, start: 'top 64%',
                onEnter: () => {
                    item.classList.add('is-lit');
                    item.classList.remove('is-shattered');
                    void item.offsetWidth;
                    item.classList.add('is-shattered');
                },
                onLeaveBack: () => {
                    item.classList.remove('is-lit', 'is-shattered');
                },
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

    // ---- Three.js particle scene -------------------------------------
    async function initScene() {
        const canvas = document.getElementById('scene-canvas');
        let THREE;
        try {
            THREE = await import('three');
        } catch (err) {
            canvas.remove();
            return;
        }

        const yieldFrame = () => new Promise((r) => setTimeout(r, 30));
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
        } catch (err) {
            canvas.remove();
            scene3d.onReady?.();
            return;
        }
        const gl = renderer.getContext();
        let floatTexOk = !!renderer.capabilities.isWebGL2;
        if (floatTexOk && gl) {
            try {
                while (gl.getError() !== gl.NO_ERROR);
                const probe = gl.createTexture();
                gl.bindTexture(gl.TEXTURE_2D, probe);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1, 1, 0, gl.RGBA, gl.FLOAT, new Float32Array([0, 0, 0, 0]));
                if (gl.getError() !== gl.NO_ERROR) floatTexOk = false;
                gl.deleteTexture(probe);
                gl.bindTexture(gl.TEXTURE_2D, null);
            } catch (err) {
                floatTexOk = false;
            }
        }
        if (!floatTexOk) {
            renderer.dispose();
            canvas.remove();
            scene3d.onReady?.();
            return;
        }
        await yieldFrame();

        const small = window.innerWidth < 768;
        const dpr = Math.min(window.devicePixelRatio, small ? 1.5 : 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(window.innerWidth, window.innerHeight, false);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.z = 9;

        const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
        if (lowEnd) root.classList.add('perf-low');
        const isMobileViewport = () => window.innerWidth < 1024;
        const isCompactMode = () => isMobileViewport() || root.classList.contains('perf-low');
        const isMobile = isMobileViewport();
        const COUNT = lowEnd ? 6000 : (isMobile ? 15000 : 44000);
        const TEX_W = 256;
        const ROWS_PER_SHAPE = Math.ceil(COUNT / TEX_W);

        const mulberry32 = (seed) => () => {
            let t = (seed += 0x6D2B79F5);
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const rng = mulberry32(20261214);

        let monoHits = [];
        let monoMask = null;
        const monoW = 240;
        const monoH = 136;
        const fillMono = () => {
            monoHits = [];
            monoMask = new Uint8Array(monoW * monoH);
            const mc = document.createElement('canvas');
            mc.width = monoW;
            mc.height = monoH;
            const mctx = mc.getContext('2d', { willReadFrequently: true });
            if (mctx) {
                mctx.fillStyle = '#fff';
                mctx.textAlign = 'center';
                mctx.textBaseline = 'middle';
                mctx.font = '800 98px "Bricolage Grotesque", sans-serif';
                mctx.fillText('BP', mc.width / 2, mc.height / 2 + 4);
                const px = mctx.getImageData(0, 0, mc.width, mc.height).data;
                for (let py = 0; py < mc.height; py++) {
                    for (let pxx = 0; pxx < mc.width; pxx++) {
                        if (px[(py * mc.width + pxx) * 4 + 3] > 110) {
                            monoMask[py * monoW + pxx] = 1;
                            monoHits.push([(pxx / mc.width - 0.5) * 5.2, -(py / mc.height - 0.5) * 2.85]);
                        }
                    }
                }
            }
        };

        // Phase 24: Name particles for hero dragon-mouth breath writing
        const namePos = new Float32Array(COUNT * 3);
        const nameU = new Float32Array(COUNT).fill(-1);
        const NAME_COUNT = Math.floor(COUNT * 0.35);
        const fillNamePoints = () => {
            const titleEl = document.querySelector('.hero-title');
            const masks = titleEl ? titleEl.querySelectorAll('.mask') : [];
            const lines = titleEl ? titleEl.querySelectorAll('.hero-line') : [];
            const nameSamples = [];
            nameU.fill(-1);
            if (titleEl && masks.length >= 2 && lines.length >= 2) {
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const worldH = 2 * Math.tan((45 * Math.PI) / 360) * 9;
                const worldW = worldH * (vw / vh);
                const toWorldX = (px) => (px / vw - 0.5) * worldW;
                const toWorldY = (py) => (0.5 - py / vh) * worldH;
                const titleCs = getComputedStyle(titleEl);
                const nc = document.createElement('canvas');
                const nctx = nc.getContext('2d', { willReadFrequently: true });
                if (nctx) {
                    const orderedPts = [];
                    for (let li = 0; li < 2; li++) {
                        const mr = masks[li].getBoundingClientRect();
                        const padLeft = parseFloat(getComputedStyle(lines[li]).paddingLeft) || 0;
                        const text = lines[li].textContent.trim();
                        const r = document.createRange();
                        r.selectNodeContents(lines[li]);
                        const domW = Math.max(40, r.getBoundingClientRect().width);
                        const domH = Math.max(20, mr.height);
                        const ch = 84;
                        const cw = Math.max(100, Math.round((domW / domH) * ch));
                        nc.width = cw;
                        nc.height = ch;
                        nctx.setTransform(1, 0, 0, 1, 0, 0);
                        nctx.clearRect(0, 0, cw, ch);
                        const fontPx = ch * 0.86;
                        nctx.font = `800 ${fontPx}px "Bricolage Grotesque", sans-serif`;
                        if ('letterSpacing' in nctx && titleCs.letterSpacing && titleCs.letterSpacing !== 'normal') {
                            nctx.letterSpacing = `${(parseFloat(titleCs.letterSpacing) || 0) * (ch / domH)}px`;
                        }
                        nctx.textBaseline = 'middle';
                        nctx.textAlign = 'left';
                        const measW = nctx.measureText(text).width || cw;
                        nctx.save();
                        nctx.scale(cw / measW, 1);
                        if (li === 0) {
                            nctx.fillStyle = '#fff';
                            nctx.fillText(text, 0, ch * 0.54);
                        } else {
                            nctx.strokeStyle = '#fff';
                            nctx.lineWidth = Math.max(3, fontPx * 0.045);
                            nctx.lineJoin = 'round';
                            nctx.strokeText(text, 0, ch * 0.54);
                        }
                        nctx.restore();
                        const data = nctx.getImageData(0, 0, cw, ch).data;
                        const baseLeft = mr.left + padLeft;
                        const baseTop = mr.top + window.scrollY;
                        for (let pxx = 0; pxx < cw; pxx += 2) {
                            for (let py = 0; py < ch; py += 2) {
                                if (data[(py * cw + pxx) * 4 + 3] > 95) {
                                    orderedPts.push({
                                        x: toWorldX(baseLeft + (pxx / cw) * domW),
                                        y: toWorldY(baseTop + (py / ch) * domH),
                                    });
                                }
                            }
                        }
                    }
                    const totalPts = orderedPts.length;
                    for (let i = 0; i < totalPts; i++) {
                        nameSamples.push({ x: orderedPts[i].x, y: orderedPts[i].y, u: i / Math.max(1, totalPts - 1) });
                    }
                }
            }
            if (!nameSamples.length) return;
            for (let k = 0; k < NAME_COUNT; k++) {
                const idx = Math.floor((k / NAME_COUNT) * COUNT);
                const s = nameSamples[Math.min(nameSamples.length - 1, Math.floor((k / NAME_COUNT) * nameSamples.length))];
                namePos[idx * 3] = s.x + (rng() - 0.5) * 0.025;
                namePos[idx * 3 + 1] = s.y + (rng() - 0.5) * 0.025;
                namePos[idx * 3 + 2] = (rng() - 0.5) * 0.05;
                nameU[idx] = 0.04 + s.u * 0.80;
            }
        };

        // Phase 23/24: Geometry + name breath targets; all shape coordinates come from RGBA32F DataTextures
        const dummyPos = new Float32Array(COUNT * 3);
        const indexAttr = new Float32Array(COUNT * 2);
        const randAttr = new Float32Array(COUNT);
        for (let i = 0; i < COUNT; i++) {
            indexAttr[i * 2] = i % TEX_W;
            indexAttr[i * 2 + 1] = Math.floor(i / TEX_W);
            randAttr[i] = rng();
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
        geometry.setAttribute('aIndex', new THREE.BufferAttribute(indexAttr, 2));
        geometry.setAttribute('aRand', new THREE.BufferAttribute(randAttr, 1));
        const namePosAttr = new THREE.BufferAttribute(namePos, 3);
        const nameUAttr = new THREE.BufferAttribute(nameU, 1);
        geometry.setAttribute('aName', namePosAttr);
        geometry.setAttribute('aNameU', nameUAttr);
        fillNamePoints();
        namePosAttr.needsUpdate = true;
        nameUAttr.needsUpdate = true;
        if (document.fonts?.ready) {
            document.fonts.ready.then(() => {
                if (sceneDestroyed) return;
                fillNamePoints();
                namePosAttr.needsUpdate = true;
                nameUAttr.needsUpdate = true;
            });
        }

        const placeholderTex = new THREE.DataTexture(new Float32Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.FloatType);
        placeholderTex.minFilter = THREE.NearestFilter;
        placeholderTex.magFilter = THREE.NearestFilter;
        placeholderTex.needsUpdate = true;

        // Phase 24: Scrubbed section -> shape scroll map (#home dragon -> #about lion -> #services eagle -> #experience butterfly -> #skills/#projects solar -> #process sun -> #contact BP)
        let heroEndY = window.innerHeight * 0.7;
        let worldDiag = 15.2;
        const textColBounds = new THREE.Vector2(0.32, 0.78);
        let journeyAnchors = [];
        let journeyStops = [];
        const measureFreeCol = (box, vw, worldW, fallbackX) => {
            if (!box || box.width < 60) return fallbackX;
            const leftGap = box.left;
            const rightGap = vw - box.right;
            const px = rightGap >= leftGap ? (box.right + rightGap * 0.5) : (leftGap * 0.5);
            const rawX = (px / vw - 0.5) * worldW;
            return Math.max(-worldW * 0.36, Math.min(worldW * 0.36, rawX));
        };
        const measureJourney = () => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const sy = window.scrollY;
            const fovRad = (45 * Math.PI) / 180;
            const worldH = 2 * Math.tan(fovRad * 0.5) * 9;
            const worldW = worldH * (vw / vh);
            worldDiag = Math.hypot(worldW, worldH);
            const xScale = Math.min(1.05, camera.aspect / 1.7);
            const mobileCenter = isMobileViewport();

            const homeEl = document.getElementById('home');
            heroEndY = homeEl ? homeEl.offsetHeight * 0.65 : vh * 0.65;
            const bodyCol = document.querySelector('#about .section-body, .section-body');
            if (bodyCol) {
                const br = bodyCol.getBoundingClientRect();
                if (br.width > 80) {
                    textColBounds.set(
                        Math.max(0.15, Math.min(0.45, br.left / vw)),
                        Math.max(0.6, Math.min(0.86, br.right / vw))
                    );
                }
            }

            const topOf = (el) => (el ? el.getBoundingClientRect().top + sy : 0);
            const aboutEl = document.getElementById('about');
            const servicesEl = document.getElementById('services');
            const expEl = document.getElementById('experience');
            const skillsEl = document.getElementById('skills');
            const projectsEl = document.getElementById('projects');
            const processEl = document.getElementById('process');
            const contactEl = document.getElementById('contact');

            const aboutBox = aboutEl?.querySelector('.section-body')?.getBoundingClientRect();
            const servBox = servicesEl?.querySelector('.services-grid, .section-body')?.getBoundingClientRect();
            const expBox = expEl?.querySelector('.timeline')?.getBoundingClientRect();
            const contactBox = contactEl?.querySelector('.contact-form')?.getBoundingClientRect();

            journeyStops = mobileCenter
                ? [
                    { x: 0.0, y: 0.12, z: 0, scale: 2.85 },
                    { x: 0.0, y: 0.10, z: 0, scale: 2.75 },
                    { x: 0.0, y: 0.10, z: 0, scale: 2.75 },
                    { x: 0.0, y: 0.10, z: 0, scale: 2.75 },
                    { x: 0.0, y: 0.12, z: 0, scale: 2.80 },
                    { x: 0.0, y: 0.12, z: 0, scale: 3.00 },
                    { x: 0.0, y: 0.10, z: 0, scale: 1.95 },
                ]
                : [
                    { x: 2.95 * xScale, y: -0.05, z: 0, scale: 3.55 }, // 0 dragon (#home)
                    { x: -2.85 * xScale, y: -0.18, z: 0, scale: 3.70 }, // 1 lion roaring right (#about)
                    { x: -2.85 * xScale, y: -0.20, z: 0, scale: 3.65 }, // 2 charging elephant breaking cards (#services)
                    { x: -2.85 * xScale, y: -0.12, z: 0, scale: 3.75 }, // 3 rocky asteroids (#experience)
                    { x: 2.85 * xScale, y: 0.12, z: 0, scale: 3.95 }, // 4 solar + deep universe (#skills + #projects)
                    { x: -3.20 * xScale, y: -0.95, z: 0, scale: 4.80 }, // 5 star collapse below #process header
                    { x: -2.45 * xScale, y: -1.45, z: 0, scale: 2.15 }, // 6 BP (#contact) clean below contact links
                ];

            const aY = aboutEl ? Math.max(vh * 0.85, topOf(aboutEl) - vh * 0.20) : vh;
            const aHold = aY + Math.max(vh * 0.35, (aboutEl?.offsetHeight || vh) * 0.40);
            const sY = servicesEl ? Math.max(aHold + 160, topOf(servicesEl) - vh * 0.22) : aHold + vh * 0.8;
            const sHold = sY + Math.max(vh * 0.30, (servicesEl?.offsetHeight || vh) * 0.35);
            const eY = expEl ? Math.max(sHold + 160, topOf(expEl) - vh * 0.22) : sHold + vh * 0.8;
            const eHold = eY + Math.max(vh * 0.30, (expEl?.offsetHeight || vh) * 0.38);
            const skY = skillsEl ? Math.max(eHold + 160, topOf(skillsEl) - vh * 0.22) : eHold + vh * 0.8;
            const projEnd = projectsST ? Math.max(skY + 200, projectsST.end) : (projectsEl ? topOf(projectsEl) + Math.max(vh, projectsEl.offsetHeight) : skY + vh * 1.4);
            const prY = processEl ? Math.max(projEnd + 120, topOf(processEl) - vh * 0.12) : projEnd + vh * 0.6;
            const prHold = prY + vh * 0.7;
            const cY = contactEl ? Math.max(prHold + 180, topOf(contactEl) - vh * 0.18) : prHold + vh * 0.8;

            journeyAnchors = [
                { sy: 0, t: 0 },
                { sy: heroEndY * 0.32, t: 0 },
                { sy: aY, t: 1 },
                { sy: aHold, t: 1 },
                { sy: sY, t: 2 },
                { sy: sHold, t: 2 },
                { sy: eY, t: 3 },
                { sy: eHold, t: 3 },
                { sy: skY, t: 4 },
                { sy: projEnd, t: 4 },
                { sy: prY, t: 5 },
                { sy: prHold, t: 5 },
                { sy: cY, t: 6 },
            ];
        };
        const evalJourneyTarget = (sy) => {
            if (!journeyAnchors.length) return 0;
            if (sy <= journeyAnchors[0].sy) return journeyAnchors[0].t;
            for (let i = 0; i < journeyAnchors.length - 1; i++) {
                const a = journeyAnchors[i];
                const b = journeyAnchors[i + 1];
                if (sy <= b.sy) {
                    const span = Math.max(1, b.sy - a.sy);
                    return a.t + ((sy - a.sy) / span) * (b.t - a.t);
                }
            }
            return journeyAnchors[journeyAnchors.length - 1].t;
        };
        const smoothDampScalar = (cur, target, velObj, smoothTime, dt) => {
            const omega = 2 / Math.max(0.001, smoothTime);
            const x = omega * dt;
            const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
            const ch = cur - target;
            const tmp = (velObj.v + omega * ch) * dt;
            velObj.v = (velObj.v - omega * tmp) * exp;
            return target + (ch + tmp) * exp;
        };
        let curJourneyT = 0;
        const journeyVel = { v: 0 };
        scene3d.buildWaypoints = measureJourney;
        measureJourney();

        const morphTestMode = new URLSearchParams(window.location.search).has('morphTest');
        const uniforms = {
            uPosTex: { value: placeholderTex },
            uActTex: { value: placeholderTex },
            uNormTex: { value: placeholderTex },
            uTexW: { value: TEX_W },
            uRowsPer: { value: ROWS_PER_SHAPE },
            uTotalRows: { value: ROWS_PER_SHAPE * 6 },
            uTexReady: { value: 0 },
            uFrom: { value: 0 },
            uTo: { value: 0 },
            uMorph: { value: 0 },
            uActFrom: { value: 0 },
            uActTo: { value: 0 },
            uRoarWave: { value: 0 },
            uImpact: { value: 0 },
            uDragonMouth: { value: new THREE.Vector3(-0.3179, -0.1772, 0.4510) },
            uLionMouth: { value: new THREE.Vector3(0.3145, 0.0820, 0.2630) },
            uCollapse: { value: 0 },
            uWrite: { value: 1 },
            uWriteFade: { value: 0 },
            uShapeScale: { value: morphTestMode ? 4.3 : (journeyStops[0]?.scale || 4.05) },
            uShapePos: { value: morphTestMode ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(journeyStops[0]?.x || 3.25, journeyStops[0]?.y || -0.05, 0) },
            uShapeRot: { value: new THREE.Vector2(0, 0) },
            uBurst: { value: 0 },
            uTime: { value: 0 },
            uIntro: { value: reduceMotion ? 0 : 1 },
            uOpacity: { value: 1 },
            uLightMode: { value: 0 },
            uAnimRate: { value: reduceMotion ? 0 : (lowEnd ? 0.5 : 1) },
            uCurlAmp: { value: lowEnd ? 0 : 1 },
            uMobileAlpha: { value: isMobileViewport() ? 0.35 : 1 },
            uJourneyMix: { value: 0 },
            uTextCol: { value: textColBounds },
            uSize: { value: (small ? 1.62 : 1.46) * dpr },
            uC0: { value: new THREE.Color() },
            uC1: { value: new THREE.Color() },
            uC2: { value: new THREE.Color() },
            uMouse: { value: new THREE.Vector3(99, 99, 0) },
            uPush: { value: 0 },
            uShock: { value: new THREE.Vector3(0, 0, 0) },
            uShockT: { value: -100 },
        };

        const material = new THREE.ShaderMaterial({
            uniforms,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexShader: /* glsl */`
                attribute vec2 aIndex;
                attribute float aRand;
                attribute vec3 aName;
                attribute float aNameU;
                uniform sampler2D uPosTex;
                uniform sampler2D uActTex;
                uniform sampler2D uNormTex;
                uniform float uTexW;
                uniform float uRowsPer;
                uniform float uTotalRows;
                uniform float uTexReady;
                uniform float uFrom;
                uniform float uTo;
                uniform float uMorph;
                uniform float uActFrom;
                uniform float uActTo;
                uniform float uRoarWave;
                uniform float uImpact;
                uniform vec3 uDragonMouth;
                uniform vec3 uLionMouth;
                uniform float uCollapse;
                uniform float uWrite;
                uniform float uWriteFade;
                uniform float uShapeScale;
                uniform vec3 uShapePos;
                uniform vec2 uShapeRot;
                uniform float uBurst;
                uniform float uTime;
                uniform float uIntro;
                uniform float uLightMode;
                uniform float uAnimRate;
                uniform float uCurlAmp;
                uniform float uMobileAlpha;
                uniform float uJourneyMix;
                uniform vec2 uTextCol;
                uniform float uSize;
                uniform vec3 uC0;
                uniform vec3 uC1;
                uniform vec3 uC2;
                uniform vec3 uMouse;
                uniform float uPush;
                uniform vec3 uShock;
                uniform float uShockT;
                varying vec3 vColor;
                varying float vAlpha;

                vec3 hash3(float n) {
                    vec3 p = fract(vec3(n) * vec3(0.1031, 0.1030, 0.0973));
                    p += dot(p, p.yzx + 33.33);
                    return fract((p.xxy + p.yzz) * p.zyx);
                }

                vec2 rot2(vec2 v, float a) {
                    float c = cos(a);
                    float s = sin(a);
                    return mat2(c, -s, s, c) * v;
                }

                vec3 rotAxis(vec3 v, vec3 axis, float a) {
                    float c = cos(a);
                    float s = sin(a);
                    return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
                }

                vec3 psiPot(vec3 p) {
                    vec3 q = p * 2.2 + vec3(uTime * 0.25, -uTime * 0.21, uTime * 0.18);
                    return vec3(
                        sin(q.y * 1.7 + cos(q.z * 1.9)) + 0.5 * cos(q.z * 3.1 - q.x * 2.3),
                        sin(q.z * 1.6 + cos(q.x * 1.8)) + 0.5 * cos(q.x * 3.3 - q.y * 2.1),
                        sin(q.x * 1.8 + cos(q.y * 1.7)) + 0.5 * cos(q.y * 2.9 - q.z * 2.4)
                    );
                }

                vec3 curlNoise(vec3 p) {
                    float e = 0.04;
                    vec3 dx = (psiPot(p + vec3(e, 0.0, 0.0)) - psiPot(p - vec3(e, 0.0, 0.0))) / (2.0 * e);
                    vec3 dy = (psiPot(p + vec3(0.0, e, 0.0)) - psiPot(p - vec3(0.0, e, 0.0))) / (2.0 * e);
                    vec3 dz = (psiPot(p + vec3(0.0, 0.0, e)) - psiPot(p - vec3(0.0, 0.0, e))) / (2.0 * e);
                    return vec3(dy.z - dz.y, dz.x - dx.z, dx.y - dy.x) * 0.22;
                }

                vec2 shapeUV(float shapeId) {
                    float row = aIndex.y + floor(shapeId + 0.5) * uRowsPer;
                    return vec2((aIndex.x + 0.5) / uTexW, (row + 0.5) / uTotalRows);
                }

                void applyIdle(float sId, float actW, inout vec3 p, inout vec3 n, inout float tone, inout float aMul, float orbInfo, float partId) {
                    int sid = int(sId + 0.5);
                    if (sid == 0) {
                        // Dragon: organic wingbeats (part 3), head poise, mouth embers (2.5%)
                        if (aRand > 0.975) {
                            float cyc = fract(uTime * 0.55 + aRand * 41.0);
                            float seedA = aRand * 628.0;
                            p = uDragonMouth + vec3(
                                -(0.16 + 0.22 * abs(sin(seedA + uTime * 3.0))) * cyc,
                                (0.24 + 0.14 * cos(seedA * 1.3)) * cyc,
                                (0.10 * cos(seedA * 1.7)) * cyc
                            ) * max(0.3, uAnimRate);
                            n = vec3(-0.3, 0.4, 0.85);
                            tone = 0.0;
                            aMul *= (1.0 - smoothstep(0.55, 1.0, cyc)) * 1.35;
                            return;
                        }
                        if (abs(partId - 3.0) < 0.25) {
                            float wingA = sin(uTime * 2.4) * 0.18 * (1.0 - actW * 0.4) * uAnimRate;
                            float side = p.z < 0.0 ? -1.0 : 1.0;
                            p.y += wingA * (0.2 + abs(p.x)) * 0.65;
                            p.xz = rot2(p.xz, wingA * 0.25 * side);
                            n.xy = rot2(n.xy, wingA * 0.5);
                        }
                        if (abs(partId - 1.0) < 0.25 || abs(partId - 4.0) < 0.25) {
                            p.y += sin(uTime * 2.2) * 0.012 * uAnimRate;
                        }
                    } else if (sid == 1) {
                        // Lion: roaring mane locks wave + radial acoustic shockwave torus!
                        float roarAmp = 1.0 + actW * 2.6;
                        if (abs(partId - 3.0) < 0.25) {
                            vec3 dir = normalize(p - uLionMouth + vec3(0.001));
                            float rip = sin(uTime * (3.2 + actW * 5.0) + p.y * 14.0 + aRand * 9.0) * 0.022 * roarAmp * uAnimRate;
                            p += dir * rip;
                        }
                        p *= 1.0 + 0.018 * sin(uTime * 1.6) * uAnimRate + actW * 0.04;
                        if (uRoarWave > 0.01 && uRoarWave < 0.99 && aRand > 0.78) {
                            float th = fract(aRand * 113.7) * 6.2831853;
                            float ringR = 0.08 + uRoarWave * 1.35;
                            vec3 ringPt = uLionMouth + vec3(cos(th) * ringR * 0.85, sin(th) * ringR * 0.9, ringR * 0.35 + sin(th * 2.0) * 0.06);
                            float waveMix = sin(3.14159265 * uRoarWave);
                            p = mix(p, ringPt, waveMix * 0.92);
                            tone = 0.0;
                            aMul *= 1.25 * (1.0 - smoothstep(0.65, 1.0, uRoarWave));
                        }
                    } else if (sid == 2) {
                        // Elephant: flared ears sway + trunk charge slam + impact dust burst
                        if (abs(partId - 3.0) < 0.25) {
                            float earSway = (sin(uTime * 1.5) * 0.14 + actW * 0.22) * uAnimRate;
                            p.xz = rot2(p.xz, earSway * (p.x > 0.0 ? -1.0 : 1.0) * 0.4);
                        }
                        if (abs(partId - 2.0) < 0.25) {
                            p.x -= sin(uTime * 2.1) * 0.028 * uAnimRate;
                        }
                        if (uImpact > 0.02 && aRand > 0.92) {
                            vec3 bDir = normalize(vec3(0.95, (fract(aRand * 53.0) - 0.35) * 0.8, 0.3));
                            p += bDir * uImpact * (0.14 + fract(aRand * 37.0) * 0.28);
                            tone = 0.0;
                            aMul *= 1.15 + uImpact * 0.35;
                        }
                    } else if (sid == 3) {
                        // Asteroids: 14 rocky clusters tumbling on slanted orbits around #experience
                        float rockAng = uTime * (0.18 + fract(partId * 0.37) * 0.22) * uAnimRate;
                        p = rotAxis(p, normalize(vec3(0.25, 0.92, 0.31)), rockAng);
                        n = rotAxis(n, normalize(vec3(0.25, 0.92, 0.31)), rockAng);
                        p.y += sin(uTime * 0.9 + partId * 1.3) * 0.03 * uAnimRate;
                    } else if (sid == 4) {
                        // Solar system + deep universe parallax starfield & nebula
                        float orbId = floor(orbInfo);
                        vec3 orbAxis = vec3(0.0, 0.978148, 0.207912);
                        if (orbId > 7.5) {
                            // Outer deep-space universe stars & spiral nebula clouds
                            float uAng = uTime * 0.045 * uAnimRate + uCollapse * 0.8;
                            p = rotAxis(p, vec3(0.18, 0.96, 0.2), uAng);
                            p *= 1.0 + uBurst * 0.45 - uCollapse * 0.88;
                            aMul *= 0.65 + 0.35 * sin(uTime * 2.2 + aRand * 47.0);
                        } else if (orbId < 0.5) {
                            p *= 1.0 + 0.045 * sin(uTime * 2.6) * uAnimRate + 0.35 * uCollapse;
                        } else {
                            float spd = (orbId > 6.5 ? 0.22 : (1.55 / (0.35 + orbId * 0.42))) * uAnimRate;
                            float ang = uTime * spd + uCollapse * (1.8 + orbId * 0.55);
                            p = rotAxis(p, orbAxis, ang);
                            n = rotAxis(n, orbAxis, ang);
                            p *= 1.0 - uCollapse * 0.92;
                            if (abs(orbId - 5.0) < 0.25 && tone < 0.5) {
                                aMul *= 0.92 + 0.08 * sin(uTime * 4.0 + aRand * 18.0);
                            }
                        }
                        if (uCollapse > 0.001) {
                            tone = mix(tone, 0.0, uCollapse);
                            aMul *= 1.0 + uCollapse * 0.7;
                        }
                    } else {
                        // BP monogram: gentle alpha shimmer
                        aMul *= 0.78 + 0.22 * sin(uTime * 2.4 + aRand * 28.0 * max(0.2, uAnimRate));
                    }
                }

                void main() {
                    float delay = aRand * 0.35;
                    float lt = clamp((uMorph - delay) / 0.65, 0.0, 1.0);
                    float et = lt * lt * (3.0 - 2.0 * lt);

                    vec2 uvF = shapeUV(uFrom);
                    vec4 pfRaw = texture2D(uPosTex, uvF);
                    vec4 afRaw = texture2D(uActTex, uvF);
                    vec4 nfRaw = texture2D(uNormTex, uvF);
                    vec3 pF = mix(pfRaw.xyz, afRaw.xyz, uActFrom);
                    vec3 nF = nfRaw.xyz;
                    float tF = pfRaw.w;
                    float aF = 1.0;
                    if (et < 0.999) applyIdle(uFrom, uActFrom, pF, nF, tF, aF, nfRaw.w, afRaw.w);

                    vec3 pT = pF;
                    vec3 nT = nF;
                    float tT = tF;
                    float aT = aF;
                    if (uMorph > 0.001) {
                        vec2 uvT = shapeUV(uTo);
                        vec4 ptRaw = texture2D(uPosTex, uvT);
                        vec4 atRaw = texture2D(uActTex, uvT);
                        vec4 ntRaw = texture2D(uNormTex, uvT);
                        pT = mix(ptRaw.xyz, atRaw.xyz, uActTo);
                        nT = ntRaw.xyz;
                        tT = ptRaw.w;
                        aT = 1.0;
                        applyIdle(uTo, uActTo, pT, nT, tT, aT, ntRaw.w, atRaw.w);
                    }

                    vec3 baseP = mix(pF, pT, et);
                    vec3 baseN = normalize(mix(nF, nT, et) + vec3(0.0, 0.0, 0.0001));
                    float tone = mix(tF, tT, et);
                    float aMul = mix(aF, aT, et);

                    float swirl = sin(3.14159265 * et);
                    if (swirl > 0.002 && uCurlAmp > 0.001) {
                        baseP += curlNoise(baseP * 2.1) * swirl * 0.9 * uCurlAmp;
                        baseP += normalize(baseP + vec3(0.001, 0.002, 0.001)) * swirl * (0.28 + 0.35 * uBurst) * uCurlAmp;
                    }

                    // Shape yaw / pitch (+/- 35 deg 3D parallax)
                    baseP.xz = rot2(baseP.xz, uShapeRot.x);
                    baseP.yz = rot2(baseP.yz, uShapeRot.y);
                    baseN.xz = rot2(baseN.xz, uShapeRot.x);
                    baseN.yz = rot2(baseN.yz, uShapeRot.y);

                    vec3 p = uShapePos + baseP * uShapeScale;

                    // Scatter entry fade while loader / idle texture pack settles
                    vec3 scatterP = (hash3(aRand * 97.31) - 0.5) * vec3(22.0, 13.0, 9.0);
                    float gather = clamp(uTexReady * (1.0 - uIntro * (0.65 + 0.35 * aRand)), 0.0, 1.0);
                    p = mix(scatterP, p, gather);

                    // Phase 29: Dragon jaw opens & breathes volumetric fire jet to forge "Bharath Parthipan"
                    float breathFlame = 0.0;
                    float writeGlow = 0.0;
                    if (aNameU >= 0.0 && uWriteFade > 0.001) {
                        float rel = clamp((uWrite - aNameU) / 0.14, 0.0, 1.0);
                        if (rel > 0.0) {
                            float travel = smoothstep(0.0, 0.58, rel);
                            vec3 dMouthRot = uDragonMouth;
                            dMouthRot.xz = rot2(dMouthRot.xz, uShapeRot.x);
                            dMouthRot.yz = rot2(dMouthRot.yz, uShapeRot.y);
                            vec3 mouthP = uShapePos + dMouthRot * uShapeScale;
                            vec3 targetName = aName + vec3(0.0, 0.0, sin(uTime * 1.8 + aRand * 18.0) * 0.03);
                            float jetArc = sin(3.14159265 * travel);
                            vec3 plume = curlNoise(mix(mouthP, targetName, travel) * 1.45) * jetArc * 0.72;
                            vec3 arcPt = mix(mouthP, targetName, travel) + vec3(0.0, jetArc * 0.55, jetArc * 0.95) + plume;
                            float wMix = smoothstep(0.0, 0.07, rel) * uWriteFade;
                            p = mix(p, arcPt, wMix);
                            breathFlame = (1.0 - travel) * uWriteFade;
                            writeGlow = wMix;
                        }
                    }

                    // Cursor repel scaled to shape size
                    vec3 away = p - uMouse;
                    float repelR = 1.35 + uShapeScale * 0.18;
                    float near = smoothstep(repelR, 0.0, length(away.xy));
                    p += normalize(away + vec3(0.0001)) * near * uPush * (0.75 + uShapeScale * 0.08);

                    // Click shockwave
                    float age = uTime - uShockT;
                    vec2 fromShock = p.xy - uShock.xy;
                    float sDist = length(fromShock);
                    float wave = age > 0.0 ? exp(-pow((sDist - age * 5.5) * 1.5, 2.0)) * exp(-age * 1.4) : 0.0;
                    p.xy += normalize(fromShock + vec2(0.0001)) * wave * 0.9;
                    p.z += wave * 0.6;

                    vec4 mv = modelViewMatrix * vec4(p, 1.0);
                    gl_Position = projectionMatrix * mv;

                    float camDist = max(0.01, -mv.z);
                    float camFade = smoothstep(0.45, 2.35, camDist);
                    float edgeBoost = tone < 0.5 ? 1.24 : (tone < 1.5 ? 0.90 : 0.72);
                    float starBoost = max(breathFlame * 0.45, 0.0);
                    float ptScale = mix(1.0, 1.32, uLightMode) * (edgeBoost + starBoost);
                    gl_PointSize = clamp(uSize * ptScale * (9.0 / max(2.2, camDist)), 1.0, uSize * 3.1);

                    // Texture normal key light + specular ridge highlight + Fresnel rim
                    vec3 viewDir = normalize(cameraPosition - p);
                    vec3 keyLight = normalize(vec3(-0.6, 0.75, 0.55));
                    float lit = 0.30 + 0.70 * max(dot(baseN, keyLight), 0.0);
                    float rim = pow(1.0 - clamp(abs(dot(baseN, viewDir)), 0.0, 1.0), 2.2) * 0.78;
                    vec3 refl = reflect(-keyLight, baseN);
                    float spec = pow(max(dot(refl, viewDir), 0.0), 16.0) * 0.55;
                    vec3 cEdge = uC0;
                    vec3 cMid = mix(uC1, uC0, 0.38);
                    vec3 cBack = mix(uC2, uC1, 0.35);
                    vec3 baseCol = tone < 0.5 ? cEdge : (tone < 1.5 ? cMid : cBack);
                    float isEdgeF = 1.0 - smoothstep(0.0, 0.75, tone);
                    vColor = mix(baseCol * lit + uC0 * (rim + spec), uC0 * (1.12 + rim * 0.4 + spec * 0.5), isEdgeF * 0.78);
                    vec3 fireCol = mix(uC0, mix(vec3(1.0, 0.92, 0.62), vec3(0.95, 0.42, 0.05), uLightMode), breathFlame * 0.88);
                    vColor = mix(vColor, fireCol * 1.32, max(clamp(wave * 1.6, 0.0, 1.0), max(breathFlame, writeGlow * 0.85)));

                    float baseA = (tone < 0.5 ? 0.98 : (tone < 1.5 ? 0.76 : 0.52)) + wave * 0.65 + breathFlame * 0.25 + writeGlow * 0.3;
                    float backFade = dot(baseN, viewDir) < 0.0 && tone >= 0.5 ? 0.56 : 1.0;
                    vAlpha = baseA * backFade * aMul * uTexReady * camFade * mix(1.0, 1.38, uLightMode) * uMobileAlpha;

                    float screenX = (gl_Position.x / max(gl_Position.w, 0.001)) * 0.5 + 0.5;
                    float inTextCol = step(uTextCol.x, screenX) * step(screenX, uTextCol.y);
                    vAlpha *= mix(1.0, 0.35, inTextCol * uJourneyMix * (1.0 - writeGlow) * step(0.5, uMobileAlpha));
                }
            `,
            fragmentShader: /* glsl */`
                uniform float uOpacity;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    float d = length(gl_PointCoord - 0.5);
                    float a = smoothstep(0.5, 0.34, d);
                    gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
                }
            `,
        });

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        const group = new THREE.Group();
        group.add(points);
        scene.add(group);
        let governorCurlOff = false;
        await yieldFrame();

        // Environment lighting + post-processing (reused by Phase 10 blob)
        let composer = null;
        let bloomPass = null;
        let postPass = null;
        let dropComposer = false;
        let activeDpr = dpr;
        const initEnhancements = async () => {
            if (isCompactMode() || dropComposer || reduceMotion) return;
            try {
                const [
                    { EffectComposer },
                    { RenderPass },
                    { UnrealBloomPass },
                    { ShaderPass },
                ] = await Promise.all([
                    import('three/addons/postprocessing/EffectComposer.js'),
                    import('three/addons/postprocessing/RenderPass.js'),
                    import('three/addons/postprocessing/UnrealBloomPass.js'),
                    import('three/addons/postprocessing/ShaderPass.js'),
                ]);
                composer = new EffectComposer(renderer);
                composer.setPixelRatio(activeDpr);
                composer.setSize(window.innerWidth, window.innerHeight);

                const renderPass = new RenderPass(scene, camera);
                renderPass.clearAlpha = 0;
                composer.addPass(renderPass);

                bloomPass = new UnrealBloomPass(
                    new THREE.Vector2(window.innerWidth, window.innerHeight),
                    0.42,
                    0.28,
                    0.78
                );
                bloomPass.enabled = themePalette().mode !== 'light';
                composer.addPass(bloomPass);
                await yieldFrame();

                postPass = new ShaderPass({
                    uniforms: {
                        tDiffuse: { value: null },
                        uAberration: { value: 0 },
                        uVignette: { value: 0.22 },
                        uAdditive: { value: themePalette().mode !== 'light' ? 1 : 0 },
                    },
                    vertexShader: /* glsl */`
                        varying vec2 vUv;
                        void main() {
                            vUv = uv;
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                        }
                    `,
                    fragmentShader: /* glsl */`
                        uniform sampler2D tDiffuse;
                        uniform float uAberration;
                        uniform float uVignette;
                        uniform float uAdditive;
                        varying vec2 vUv;
                        void main() {
                            vec2 dir = vUv - 0.5;
                            float dist = length(dir);
                            vec2 offset = dir * uAberration * (0.35 + dist);
                            vec4 rSample = texture2D(tDiffuse, clamp(vUv + offset, 0.0, 1.0));
                            vec4 gSample = texture2D(tDiffuse, vUv);
                            vec4 bSample = texture2D(tDiffuse, clamp(vUv - offset, 0.0, 1.0));
                            vec3 col = vec3(rSample.r, gSample.g, bSample.b);
                            float vig = smoothstep(0.42, 1.05, dist) * uVignette;
                            col *= 1.0 - vig;
                            float lumAlpha = clamp(max(col.r, max(col.g, col.b)) * 1.8, 0.0, 1.0);
                            float a = uAdditive > 0.5 ? lumAlpha : max(gSample.a, max(rSample.a, bSample.a));
                            gl_FragColor = vec4(col, a);
                        }
                    `,
                });
                composer.addPass(postPass);
            } catch (err) {
                composer = null;
                bloomPass = null;
                postPass = null;
            }
        };

        let sceneReady = false;
        function setSceneTheme(t) {
            uniforms.uC0.value.set(t.accent);
            uniforms.uC1.value.set(t.p1);
            uniforms.uC2.value.set(t.p2);
            const light = t.mode === 'light';
            uniforms.uLightMode.value = light ? 1 : 0;
            if (bloomPass) bloomPass.enabled = !light;
            if (postPass) postPass.uniforms.uAdditive.value = light ? 0 : 1;
            material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
            material.needsUpdate = true;
            if (reduceMotion && sceneReady) render(0);
        }
        setSceneTheme(themePalette());
        window.addEventListener('bp:theme', (e) => setSceneTheme(e.detail));

        const raycaster = new THREE.Raycaster();
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
        const hit = new THREE.Vector3();
        const ndc = new THREE.Vector2();
        let lastMove = 0;
        const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        window.addEventListener('pointermove', () => { lastMove = performance.now(); }, { passive: true });

        const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
        window.addEventListener('pointermove', (e) => {
            pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
            pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
        }, { passive: true });

        // Touch: a finger on the screen pushes the particles, even while scrolling
        let touchActive = false;
        const onTouch = (e) => {
            const p = e.touches[0];
            if (!p) return;
            touchActive = true;
            lastMove = performance.now();
            pointer.tx = (p.clientX / window.innerWidth) * 2 - 1;
            pointer.ty = (p.clientY / window.innerHeight) * 2 - 1;
        };
        window.addEventListener('touchstart', onTouch, { passive: true });
        window.addEventListener('touchmove', onTouch, { passive: true });
        window.addEventListener('touchend', () => { lastMove = performance.now() - 1200; }, { passive: true });

        // Phone tilt nudges the scene (no permission prompt: works where the browser allows it)
        const tilt = { x: 0, y: 0, tx: 0, ty: 0, base: null };
        if (!finePointer && 'DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
            window.addEventListener('deviceorientation', (e) => {
                if (e.gamma == null || e.beta == null) return;
                if (tilt.base === null) tilt.base = e.beta;
                tilt.tx = Math.max(-1, Math.min(1, e.gamma / 30));
                tilt.ty = Math.max(-1, Math.min(1, (e.beta - tilt.base) / 30));
            }, { passive: true });
        }

        function resize() {
            if (sceneDestroyed) return;
            const w = window.innerWidth;
            const h = window.innerHeight;
            activeDpr = root.classList.contains('perf-low') ? 1 : Math.min(window.devicePixelRatio, w < 768 ? 1.5 : 2);
            renderer.setPixelRatio(activeDpr);
            renderer.setSize(w, h, false);
            if (composer) {
                composer.setPixelRatio(activeDpr);
                composer.setSize(w, h);
            }
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            measureJourney();
            uniforms.uMobileAlpha.value = isMobileViewport() ? 0.35 : 1;
            fillNamePoints();
            namePosAttr.needsUpdate = true;
            nameUAttr.needsUpdate = true;
            if (!morphTestMode && journeyStops[0]) {
                uniforms.uShapeScale.value = journeyStops[0].scale;
                uniforms.uShapePos.value.set(journeyStops[0].x, journeyStops[0].y, journeyStops[0].z);
            }
            if (reduceMotion) render(0);
        }
        window.addEventListener('resize', resize);

        let lastT = 0;
        let animTime = 0;
        let sceneDestroyed = false;
        function render(time) {
            if (sceneDestroyed) return;
            const rawT = time * 0.001;
            const dt = lastT === 0 ? 0 : Math.min(1 / 30, Math.max(0, rawT - lastT));
            lastT = rawT;
            animTime += dt;
            const t = animTime;

            pointer.x += (pointer.tx - pointer.x) * 0.05;
            pointer.y += (pointer.ty - pointer.y) * 0.05;
            tilt.x += (tilt.tx - tilt.x) * 0.06;
            tilt.y += (tilt.ty - tilt.y) * 0.06;

            if (scene3d.shapeLib && uniforms.uTexReady.value < 1) {
                uniforms.uTexReady.value = Math.min(1, uniforms.uTexReady.value + (reduceMotion ? 1 : Math.max(dt * 3.0, 0.08)));
            }
            uniforms.uTime.value = t;
            uniforms.uIntro.value = scene3d.intro;
            uniforms.uWrite.value = scene3d.write;
            uniforms.uWriteFade.value = reduceMotion || morphTestMode ? 0 : scene3d.writeFade;
            uniforms.uMobileAlpha.value = isMobileViewport() ? 0.35 : 1;
            uniforms.uAnimRate.value = reduceMotion ? 0 : (root.classList.contains('perf-low') ? 0.5 : 1);
            uniforms.uCurlAmp.value = (reduceMotion || governorCurlOff || root.classList.contains('perf-low')) ? 0 : 1;

            const sy = window.scrollY;
            const heroEnd = Math.max(200, heroEndY);
            uniforms.uJourneyMix.value = Math.max(0, Math.min(1, (sy - 40) / Math.max(160, heroEnd * 0.5)));
            scene3d.velocity *= 0.92;
            uniforms.uOpacity.value = 1;

            if (morphTestMode) {
                uniforms.uIntro.value = 0;
                uniforms.uCollapse.value = 0;
                const cycle = t / 3.0;
                const cur = Math.floor(cycle) % 6;
                const next = (cur + 1) % 6;
                const frac = cycle - Math.floor(cycle);
                const m = Math.max(0, Math.min(1, (frac - 0.53) / 0.47));
                uniforms.uFrom.value = cur;
                uniforms.uTo.value = next;
                uniforms.uMorph.value = m;
                uniforms.uBurst.value = Math.sin(Math.PI * m);
                uniforms.uShapePos.value.set(0, 0, 0);
                uniforms.uShapeScale.value = 4.3;
                uniforms.uShapeRot.value.set(Math.sin(t * 0.65) * 0.22, Math.cos(t * 0.5) * 0.08);
                window.__morphTestState = { from: cur, to: next, morph: +m.toFixed(3), texReady: +uniforms.uTexReady.value.toFixed(2), shapeLibReady: !!scene3d.shapeLib };
            } else if (reduceMotion) {
                const targetT = evalJourneyTarget(sy);
                const nearest = Math.max(0, Math.min(6, Math.round(targetT)));
                const stop = journeyStops[nearest] || { x: 3.3, y: 0, z: 0, scale: 4 };
                const dMid = Math.abs(targetT - nearest);
                uniforms.uFrom.value = nearest === 5 ? 4 : (nearest === 6 ? 5 : nearest);
                uniforms.uTo.value = uniforms.uFrom.value;
                uniforms.uMorph.value = 0;
                uniforms.uCollapse.value = nearest === 5 ? 1 : 0;
                uniforms.uBurst.value = 0;
                uniforms.uShapePos.value.set(stop.x, stop.y, 0);
                uniforms.uShapeScale.value = stop.scale;
                uniforms.uShapeRot.value.set(0, 0);
                uniforms.uOpacity.value = Math.max(0, Math.min(1, 1.0 - Math.max(0, dMid - 0.15) / 0.35));
            } else {
                const targetT = evalJourneyTarget(sy);
                curJourneyT = (dt > 0 && !reduceMotion)
                    ? smoothDampScalar(curJourneyT, targetT, journeyVel, 0.25, Math.min(dt, 1 / 42))
                    : targetT;

                const seg = Math.min(5, Math.max(0, Math.floor(curJourneyT)));
                const m = Math.max(0, Math.min(1, curJourneyT - seg));
                const stopA = journeyStops[seg] || { x: 3.3, y: 0, z: 0, scale: 4 };
                const stopB = journeyStops[Math.min(6, seg + 1)] || stopA;
                const mobileView = isMobileViewport();

                if (seg <= 3) {
                    const mEff = mobileView ? Math.max(0, Math.min(1, (m - 0.25) / 0.5)) : m;
                    const bell = Math.sin(Math.PI * mEff);
                    const rushZ = bell * (mobileView ? 2.4 : 4.8);
                    const centerKeep = 1.0 - bell * 0.88;
                    const coverScale = bell * (mobileView ? 3.8 : Math.max(10.5, worldDiag * 0.72));
                    uniforms.uFrom.value = seg;
                    uniforms.uTo.value = seg + 1;
                    uniforms.uMorph.value = m;
                    uniforms.uCollapse.value = 0;
                    uniforms.uBurst.value = bell;
                    uniforms.uShapePos.value.set(
                        (stopA.x + (stopB.x - stopA.x) * m) * centerKeep,
                        (stopA.y + (stopB.y - stopA.y) * m) * (1.0 - bell * 0.85),
                        rushZ
                    );
                    uniforms.uShapeScale.value = stopA.scale + (stopB.scale - stopA.scale) * m + coverScale;
                } else if (seg === 4) {
                    const pProg = scene3d.projectProg || 0;
                    const projMix = m < 0.05 ? (Math.min(1, pProg * 6) * Math.min(1, (1 - pProg) * 6)) : 0;
                    uniforms.uFrom.value = 4;
                    uniforms.uTo.value = 4;
                    uniforms.uMorph.value = 0;
                    uniforms.uCollapse.value = m;
                    uniforms.uBurst.value = 0;
                    const baseX = stopA.x + (stopB.x - stopA.x) * m;
                    const baseY = stopA.y + (stopB.y - stopA.y) * m;
                    const baseS = stopA.scale + (stopB.scale - stopA.scale) * m;
                    uniforms.uShapePos.value.set(
                        baseX + (0.0 - baseX) * projMix,
                        baseY + ((mobileView ? 0.12 : 2.05) - baseY) * projMix,
                        0
                    );
                    uniforms.uShapeScale.value = baseS + ((mobileView ? 2.5 : 2.95) - baseS) * projMix;
                } else {
                    const mEff = mobileView ? Math.max(0, Math.min(1, (m - 0.25) / 0.5)) : m;
                    const bell = Math.sin(Math.PI * mEff);
                    const rushZ = bell * (mobileView ? 2.4 : 4.8);
                    const centerKeep = 1.0 - bell * 0.88;
                    const coverScale = bell * (mobileView ? 3.8 : Math.max(10.5, worldDiag * 0.72));
                    uniforms.uFrom.value = 4;
                    uniforms.uTo.value = 5;
                    uniforms.uMorph.value = m;
                    uniforms.uCollapse.value = Math.max(0, 1.0 - m * 1.8);
                    uniforms.uBurst.value = bell;
                    uniforms.uShapePos.value.set(
                        (stopA.x + (stopB.x - stopA.x) * m) * centerKeep,
                        (stopA.y + (stopB.y - stopA.y) * m) * (1.0 - bell * 0.85),
                        rushZ
                    );
                    uniforms.uShapeScale.value = stopA.scale + (stopB.scale - stopA.scale) * m + coverScale;
                }

                const projSpin = Math.abs(curJourneyT - 4.0) < 0.75 ? (scene3d.projectProg - 0.5) * 0.42 : 0;
                const yawTarget = (pointer.x * 0.34 + tilt.x * 0.38) + projSpin;
                const pitchTarget = (pointer.y * 0.22 + tilt.y * 0.24);
                const maxAngle = 0.61; // +/- 35 deg 3D view rotation
                uniforms.uShapeRot.value.set(
                    Math.max(-maxAngle, Math.min(maxAngle, yawTarget)),
                    Math.max(-maxAngle, Math.min(maxAngle, pitchTarget))
                );
                const actForId = (id) => id === 0 ? scene3d.dragonAct : (id === 1 ? scene3d.lionRoar : (id === 2 ? scene3d.eleAct : (id === 3 ? scene3d.impact : 0)));
                uniforms.uActFrom.value = actForId(Math.round(uniforms.uFrom.value));
                uniforms.uActTo.value = actForId(Math.round(uniforms.uTo.value));
                uniforms.uRoarWave.value = scene3d.roarWave || 0;
                uniforms.uImpact.value = scene3d.impact || 0;
            }

            group.position.set(0, 0, 0);
            group.scale.setScalar(1);
            camera.position.z = scene3d.camZ;

            // Unproject cursor onto z=0 plane in the cloud's local space (desktop only)
            const desktopRepel = finePointer && window.innerWidth >= 768 && !reduceMotion;
            const active = desktopRepel && time - lastMove < 1800;
            uniforms.uPush.value += ((active ? 1 : 0) - uniforms.uPush.value) * 0.06;
            if (uniforms.uPush.value > 0.01) {
                hit.set(pointer.tx, -pointer.ty, 0.5).unproject(camera);
                hit.sub(camera.position).normalize();
                const distZ = -camera.position.z / (hit.z || -1);
                hit.multiplyScalar(distZ).add(camera.position);
                group.updateMatrixWorld();
                uniforms.uMouse.value.copy(group.worldToLocal(hit));
            }

            if (postPass) {
                const splitTarget = Math.min(0.018, Math.abs(scene3d.velocity) * 0.0012);
                postPass.uniforms.uAberration.value += (splitTarget - postPass.uniforms.uAberration.value) * 0.14;
                if (postPass.uniforms.uAberration.value < 0.0001 && splitTarget === 0) {
                    postPass.uniforms.uAberration.value = 0;
                }
            }

            if (composer && !dropComposer && !(window.innerWidth < 768 || root.classList.contains('perf-low'))) {
                composer.render();
            } else {
                renderer.render(scene, camera);
            }
        }

        // Click or tap on empty space sends a shockwave through the particles
        const NOT_SCENE = 'a, button, input, textarea, select, label, form, .project-card, .chat-dock, .theme-dock, .palette, .mobile-menu, .nav, .rail';
        window.addEventListener('click', (e) => {
            if (reduceMotion || e.target.closest(NOT_SCENE) || window.getSelection()?.toString()) return;
            ndc.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
            raycaster.setFromCamera(ndc, camera);
            if (!raycaster.ray.intersectPlane(plane, hit)) return;
            group.updateMatrixWorld();
            uniforms.uShock.value.copy(group.worldToLocal(hit));
            uniforms.uShockT.value = uniforms.uTime.value;
            track('particle_shock');
            sfx('shock');
        });

        await yieldFrame();
        sceneReady = true;
        render(reduceMotion ? 0 : performance.now());
        scene3d.ready = true;
        if (scene3d.onReady) scene3d.onReady();
        let loopActive = false;
        let rafId = 0;
        let tickRef = null;
        const syncReduceScroll = () => {
            if (!sceneDestroyed) render(0);
        };
        const tearDownCanvas = () => {
            if (sceneDestroyed) return;
            sceneDestroyed = true;
            loopActive = false;
            cancelAnimationFrame(rafId);
            if (hasGsap && tickRef) gsap.ticker.remove(tickRef);
            window.removeEventListener('resize', resize);
            window.removeEventListener('scroll', syncReduceScroll);
            composer?.dispose?.();
            geometry.dispose();
            material.dispose();
            placeholderTex.dispose();
            renderer.dispose();
            canvas.remove();
            scene3d.onReady?.();
        };

        if (reduceMotion) {
            window.addEventListener('scroll', syncReduceScroll, { passive: true });
        } else {
            // FPS governor: curl swirl off -> drawRange -35% -> drop composer -> halve DPR + perf-low
            let frames = 0;
            let slowTime = 0;
            let level = 0;
            let prev = performance.now();
            let canvasVisible = true;

            const tick = () => {
                if (sceneDestroyed || document.hidden || !canvasVisible) return;
                const now = performance.now();
                const ft = now - prev;
                if (root.classList.contains('perf-low') && ft < 30) return;
                prev = now;
                render(now);
                frames++;
                slowTime += Math.min(ft, 150);
                const avg = slowTime / frames;
                const severe = frames >= 6 && avg > 55;
                if (severe || (slowTime >= 2000 && frames >= 10)) {
                    if ((severe || avg > 22) && level < 4) {
                        level++;
                        if (level === 1) {
                            governorCurlOff = true;
                            uniforms.uCurlAmp.value = 0;
                        } else if (level === 2) {
                            geometry.setDrawRange(0, Math.floor(COUNT * 0.65));
                        } else if (level === 3) {
                            dropComposer = true;
                        } else if (level >= 4) {
                            activeDpr = Math.max(1, activeDpr * 0.5);
                            renderer.setPixelRatio(activeDpr);
                            renderer.setSize(window.innerWidth, window.innerHeight, false);
                            uniforms.uSize.value = (small ? 1.62 : 1.46) * activeDpr;
                            root.classList.add('perf-low');
                        }
                    }
                    frames = 0;
                    slowTime = 0;
                }
            };
            tickRef = tick;

            const loop = () => {
                tick();
                if (loopActive) rafId = requestAnimationFrame(loop);
            };
            const syncLoop = () => {
                if (sceneDestroyed) return;
                const shouldRun = !document.hidden && canvasVisible;
                if (shouldRun === loopActive) return;
                loopActive = shouldRun;
                if (shouldRun) {
                    const now = performance.now();
                    prev = now;
                    lastT = now * 0.001;
                    if (hasGsap) gsap.ticker.add(tick);
                    else rafId = requestAnimationFrame(loop);
                } else {
                    if (hasGsap) gsap.ticker.remove(tick);
                    else cancelAnimationFrame(rafId);
                }
            };
            document.addEventListener('visibilitychange', syncLoop);
            whenVisible(canvas, (on) => {
                canvasVisible = on;
                syncLoop();
            });
            syncLoop();
            setTimeout(() => { if (!sceneDestroyed) initEnhancements(); }, 250);
        }
        // Phase 28: Pre-baked 3D creature/asteroid binary library + Solar System & Deep Universe + BP -> RGBA32F DataTextures
        const SHAPE_TEX_W = TEX_W;
        const SHAPE_COUNT = COUNT;
        const SHAPE_ROWS_PER = Math.ceil(SHAPE_COUNT / SHAPE_TEX_W);
        const BIN_URLS = [
            '/public/shapes/dragon.bin',
            '/public/shapes/lion.bin',
            '/public/shapes/elephant.bin',
            '/public/shapes/asteroids.bin',
        ];

        const DT_MAX_PX = monoW * monoH;
        const dtDist = new Int32Array(DT_MAX_PX);
        const dtEdgeIdx = new Int32Array(DT_MAX_PX);
        const dtIntIdx = new Int32Array(DT_MAX_PX);
        const dtChosenInt = new Int32Array(SHAPE_COUNT);
        const dtSlotOrder = new Uint32Array(SHAPE_COUNT);
        for (let i = 0; i < SHAPE_COUNT; i++) dtSlotOrder[i] = i;
        for (let k = SHAPE_COUNT - 1; k > 0; k--) {
            const j = Math.floor(rng() * (k + 1));
            const tmp = dtSlotOrder[k];
            dtSlotOrder[k] = dtSlotOrder[j];
            dtSlotOrder[j] = tmp;
        }

        const sampleAndInflateMask = (mask, w, h, count, shapeRng, kDepth = 0.30) => {
            const totalPx = w * h;
            const INF = 1000000;
            let minX = w, maxX = -1, minY = h, maxY = -1;
            let edgeCount = 0;
            let intCount = 0;

            for (let y = 0; y < h; y++) {
                const row = y * w;
                for (let x = 0; x < w; x++) {
                    const idx = row + x;
                    if (!mask[idx]) {
                        dtDist[idx] = 0;
                        continue;
                    }
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                    const border = x === 0 || y === 0 || x === w - 1 || y === h - 1;
                    dtDist[idx] = border ? 3 : INF;
                    const isEdge = border || !mask[idx - 1] || !mask[idx + 1] || !mask[idx - w] || !mask[idx + w];
                    if (isEdge) dtEdgeIdx[edgeCount++] = idx;
                    else dtIntIdx[intCount++] = idx;
                }
            }

            // 2-pass Chamfer 3-4 distance transform
            for (let y = 1; y < h - 1; y++) {
                const row = y * w;
                for (let x = 1; x < w - 1; x++) {
                    const i = row + x;
                    let d = dtDist[i];
                    if (!d) continue;
                    const d1 = dtDist[i - 1] + 3;
                    const d2 = dtDist[i - w] + 3;
                    const d3 = dtDist[i - w - 1] + 4;
                    const d4 = dtDist[i - w + 1] + 4;
                    if (d1 < d) d = d1;
                    if (d2 < d) d = d2;
                    if (d3 < d) d = d3;
                    if (d4 < d) d = d4;
                    dtDist[i] = d;
                }
            }
            let dMax = 1;
            for (let y = h - 2; y >= 1; y--) {
                const row = y * w;
                for (let x = w - 2; x >= 1; x--) {
                    const i = row + x;
                    let d = dtDist[i];
                    if (!d) continue;
                    const d1 = dtDist[i + 1] + 3;
                    const d2 = dtDist[i + w] + 3;
                    const d3 = dtDist[i + w + 1] + 4;
                    const d4 = dtDist[i + w - 1] + 4;
                    if (d1 < d) d = d1;
                    if (d2 < d) d = d2;
                    if (d3 < d) d = d3;
                    if (d4 < d) d = d4;
                    dtDist[i] = d;
                    if (d > dMax) dMax = d;
                }
            }

            const pos = new Float32Array(count * 4);
            const norm = new Float32Array(count * 4);
            if (maxX < minX || (!edgeCount && !intCount)) return { pos, norm };

            const cx = (minX + maxX) * 0.5;
            const cy = (minY + maxY) * 0.5;
            const spanH = Math.max(1, maxY - minY);
            const invSpan = 1 / spanH;
            const invDMax = 1 / Math.max(1, dMax);

            // Shuffle boundary indices deterministically for 28% silhouette outline
            for (let k = edgeCount - 1; k > 0; k--) {
                const j = Math.floor(shapeRng() * (k + 1));
                const tmp = dtEdgeIdx[k];
                dtEdgeIdx[k] = dtEdgeIdx[j];
                dtEdgeIdx[j] = tmp;
            }
            const nEdge = edgeCount ? Math.round(count * 0.36) : 0;
            const nInt = count - nEdge;

            // Stratified scanline sampling over interior pixels (64%, O(nInt), zero GC)
            if (nInt > 0 && intCount > 0) {
                const strideInt = intCount / nInt;
                for (let k = 0; k < nInt; k++) {
                    const pick = Math.min(intCount - 1, Math.floor((k + shapeRng() * 0.9) * strideInt));
                    dtChosenInt[k] = dtIntIdx[pick];
                }
            }

            // Deterministic seeded slot offset + stride so every shape mixes edge & interior cleanly without re-shuffling 20k
            const slotStart = Math.floor(shapeRng() * count);
            for (let s = 0; s < count; s++) {
                const idx = dtSlotOrder[(s + slotStart) % count];
                const i4 = idx * 4;
                const isEdge = s < nEdge;
                const rawP = isEdge
                    ? dtEdgeIdx[s % edgeCount]
                    : (intCount > 0 ? dtChosenInt[s - nEdge] : dtEdgeIdx[s % edgeCount]);
                const pxInt = rawP % w;
                const pyInt = (rawP - pxInt) / w;
                const ix = Math.max(1, Math.min(w - 2, pxInt));
                const iy = Math.max(1, Math.min(h - 2, pyInt));
                const px = pxInt + (shapeRng() - 0.5) * (isEdge ? 0.28 : 0.68);
                const py = pyInt + (shapeRng() - 0.5) * (isEdge ? 0.28 : 0.68);

                const sign = s % 2 === 0 ? 1 : -1;
                const cIdx = iy * w + ix;
                const dNorm = dtDist[cIdx] * invDMax;
                const sqrtD = Math.sqrt(Math.max(1e-5, dNorm));
                const hDepth = isEdge ? 0.015 : kDepth * sqrtD;

                const gradScale = isEdge ? (kDepth * spanH * 0.25 * invDMax) : (kDepth * spanH * 0.25 * invDMax) / sqrtD;
                let nx = -(dtDist[cIdx + 1] - dtDist[cIdx - 1]) * gradScale;
                let ny = (dtDist[cIdx + w] - dtDist[cIdx - w]) * gradScale;
                let nz = sign;
                const nLen = Math.hypot(nx, ny, nz) || 1;
                nx /= nLen;
                ny /= nLen;
                nz /= nLen;

                const slopeCrest = !isEdge && sign > 0 && Math.hypot(nx, ny) > 0.56;
                pos[i4] = (px - cx) * invSpan;
                pos[i4 + 1] = -(py - cy) * invSpan;
                pos[i4 + 2] = sign * hDepth;
                pos[i4 + 3] = isEdge ? 0 : (slopeCrest ? 0.42 : (sign < 0 || dNorm > 0.65 ? 2 : 1));

                norm[i4] = nx;
                norm[i4 + 1] = ny;
                norm[i4 + 2] = nz;
                norm[i4 + 3] = 0;
            }
            return { pos, norm };
        };

        const unpackCreatureBin = (buf, count) => {
            const dv = new DataView(buf);
            const maxPts = Math.floor(buf.byteLength / 16);
            const pos = new Float32Array(count * 4);
            const act = new Float32Array(count * 4);
            const norm = new Float32Array(count * 4);
            const invPos = 1 / 8000;
            const invNorm = 1 / 127;
            for (let i = 0; i < count; i++) {
                const src = (i % maxPts) * 16;
                const i4 = i * 4;
                pos[i4] = dv.getInt16(src, true) * invPos;
                pos[i4 + 1] = dv.getInt16(src + 2, true) * invPos;
                pos[i4 + 2] = dv.getInt16(src + 4, true) * invPos;
                act[i4] = dv.getInt16(src + 6, true) * invPos;
                act[i4 + 1] = dv.getInt16(src + 8, true) * invPos;
                act[i4 + 2] = dv.getInt16(src + 10, true) * invPos;
                norm[i4] = dv.getInt8(src + 12) * invNorm;
                norm[i4 + 1] = dv.getInt8(src + 13) * invNorm;
                norm[i4 + 2] = dv.getInt8(src + 14) * invNorm;
                const meta = dv.getUint8(src + 15);
                const partId = meta & 15;
                const tone = (meta >> 4) / 5;
                pos[i4 + 3] = tone;
                act[i4 + 3] = partId;
                norm[i4 + 3] = 0;
            }
            return { pos, act, norm };
        };

        const buildSolarSystem = (count, shapeRng) => {
            const pos = new Float32Array(count * 4);
            const norm = new Float32Array(count * 4);
            const tilt = (12 * Math.PI) / 180;
            const cTilt = Math.cos(tilt);
            const sTilt = Math.sin(tilt);
            const SYS_SCALE = 0.60; // normalized so orbital disk fits cleanly in height ~1 framing
            const toTilted = (x, y, z) => [x * SYS_SCALE, (y * cTilt - z * sTilt) * SYS_SCALE, (y * sTilt + z * cTilt) * SYS_SCALE];

            const planetRadii = [0.032, 0.044, 0.052, 0.042, 0.080, 0.066];
            const orbitRadii = [0.35, 0.47, 0.59, 0.72, 0.93, 1.09];
            const planetPhases = [0.55, 2.05, 3.65, 5.10, 1.15, 4.15];

            const nSun = Math.round(count * 0.16);
            const nPlanetsTotal = Math.round(count * 0.25);
            const nRing = Math.round(count * 0.08);
            const nOrbitDust = Math.round(count * 0.12);
            const nBelt = Math.round(count * 0.09);
            const nUniverse = count - nSun - nPlanetsTotal - nRing - nOrbitDust - nBelt;

            const slotOrder = new Uint32Array(count);
            for (let i = 0; i < count; i++) slotOrder[i] = i;
            for (let k = count - 1; k > 0; k--) {
                const j = Math.floor(shapeRng() * (k + 1));
                const tmp = slotOrder[k];
                slotOrder[k] = slotOrder[j];
                slotOrder[j] = tmp;
            }

            const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
            const planetWeights = planetRadii.map((r) => r * r);
            const weightSum = planetWeights.reduce((a, b) => a + b, 0);
            const planetCounts = planetWeights.map((w) => Math.max(12, Math.floor((w / weightSum) * nPlanetsTotal)));
            planetCounts[4] += nPlanetsTotal - planetCounts.reduce((a, b) => a + b, 0);

            const writePt = (slotIdx, x, y, z, nx, ny, nz, tone, orbitId, phaseRad) => {
                const idx = slotOrder[slotIdx];
                const i4 = idx * 4;
                pos[i4] = x; pos[i4 + 1] = y; pos[i4 + 2] = z; pos[i4 + 3] = tone;
                norm[i4] = nx; norm[i4 + 1] = ny; norm[i4 + 2] = nz;
                const phase01 = (((phaseRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
                norm[i4 + 3] = orbitId + 0.005 + phase01 * 0.98;
            };

            let cursor = 0;
            // 1) Sun Fibonacci sphere (r 0.22, tone 0) + corona halo
            const nSunCore = Math.round(nSun * 0.78);
            for (let i = 0; i < nSun; i++) {
                const isCorona = i >= nSunCore;
                const u = isCorona ? shapeRng() * 2 - 1 : 1 - (2 * (i + 0.5)) / nSunCore;
                const rXY = Math.sqrt(Math.max(0, 1 - u * u));
                const th = isCorona ? shapeRng() * Math.PI * 2 : i * GOLDEN_ANGLE;
                const rad = isCorona ? 0.22 + shapeRng() * 0.11 : 0.22;
                const sx = Math.cos(th) * rXY;
                const sy = u;
                const sz = Math.sin(th) * rXY;
                const tp = toTilted(sx * rad, sy * rad, sz * rad);
                const tn = toTilted(sx, sy, sz);
                const nl = Math.hypot(tn[0], tn[1], tn[2]) || 1;
                writePt(cursor++, tp[0], tp[1], tp[2], tn[0] / nl, tn[1] / nl, tn[2] / nl, isCorona ? 1 : 0, 0, 0);
            }

            // 2) 6 planets (Fibonacci spheres)
            for (let p = 0; p < 6; p++) {
                const pCount = planetCounts[p];
                const pRad = planetRadii[p];
                const orbR = orbitRadii[p];
                const ph = planetPhases[p];
                const ox = Math.cos(ph) * orbR;
                const oz = Math.sin(ph) * orbR;
                for (let i = 0; i < pCount && cursor < count; i++) {
                    const u = 1 - (2 * (i + 0.5)) / pCount;
                    const rXY = Math.sqrt(Math.max(0, 1 - u * u));
                    const th = i * GOLDEN_ANGLE;
                    const sx = Math.cos(th) * rXY;
                    const sy = u;
                    const sz = Math.sin(th) * rXY;
                    const tp = toTilted(ox + sx * pRad, sy * pRad, oz + sz * pRad);
                    const tn = toTilted(sx, sy, sz);
                    const nl = Math.hypot(tn[0], tn[1], tn[2]) || 1;
                    writePt(cursor++, tp[0], tp[1], tp[2], tn[0] / nl, tn[1] / nl, tn[2] / nl, p === 4 ? 0 : 1, p + 1, ph);
                }
            }

            // 3) Planetary ring around Planet 5 (large ringed planet)
            const ringOrbR = orbitRadii[4];
            const ringPh = planetPhases[4];
            const rox = Math.cos(ringOrbR ? ringPh : 0) * ringOrbR;
            const roz = Math.sin(ringPh) * ringOrbR;
            const ringTilt = 0.42;
            const crT = Math.cos(ringTilt);
            const srT = Math.sin(ringTilt);
            for (let i = 0; i < nRing && cursor < count; i++) {
                const a = (i / nRing) * Math.PI * 2 + (shapeRng() - 0.5) * 0.05;
                // Crisp Cassini division gap in Saturn's ring
                const rr = shapeRng() < 0.56 ? 0.102 + shapeRng() * 0.042 : 0.156 + shapeRng() * 0.036;
                const lx = Math.cos(a) * rr;
                const lz0 = Math.sin(a) * rr;
                const ly = -lz0 * srT;
                const lz = lz0 * crT;
                const tp = toTilted(rox + lx, ly, roz + lz);
                writePt(cursor++, tp[0], tp[1], tp[2], 0, 1, 0, 0, 5, ringPh);
            }

            // 4) Orbit-path dust ellipses (crisp thin lines, 12 deg tilt)
            for (let i = 0; i < nOrbitDust && cursor < count; i++) {
                const p = i % 6;
                const orbR = orbitRadii[p] + (shapeRng() - 0.5) * 0.003;
                const a = (Math.floor(i / 6) / Math.max(1, Math.floor(nOrbitDust / 6))) * Math.PI * 2 + (shapeRng() - 0.5) * 0.02;
                const tp = toTilted(Math.cos(a) * orbR, (shapeRng() - 0.5) * 0.003, Math.sin(a) * orbR);
                writePt(cursor++, tp[0], tp[1], tp[2], 0, 0.85, 0.5, 1.4, p + 1, a);
            }

            // 5) Asteroid belt between planets 4 (0.72) and 5 (0.93)
            for (let i = 0; i < nBelt && cursor < count; i++) {
                const a = shapeRng() * Math.PI * 2;
                const r = 0.785 + shapeRng() * 0.075;
                const y = (shapeRng() - 0.5) * 0.035;
                const tp = toTilted(Math.cos(a) * r, y, Math.sin(a) * r);
                writePt(cursor++, tp[0], tp[1], tp[2], Math.cos(a), 0.4, Math.sin(a), i % 3 === 0 ? 1 : 2, 7, a);
            }

            // 6) Deep Universe: outer 3-layer parallax starfield + spiral nebula arms (orbitId 8..9)
            for (let i = 0; cursor < count; i++) {
                const isNebula = i % 3 === 0;
                let ux, uy, uz;
                if (isNebula) {
                    const arm = i % 2;
                    const u = Math.pow(shapeRng(), 0.75);
                    const rad = 0.85 + u * 1.45;
                    const theta = arm * Math.PI + u * 4.4 + (shapeRng() - 0.5) * (0.45 + 0.55 * u);
                    ux = Math.cos(theta) * rad;
                    uy = (shapeRng() - 0.5) * (0.28 + 0.35 * (1 - u));
                    uz = Math.sin(theta) * rad;
                } else {
                    const u = shapeRng() * 2 - 1;
                    const phi = shapeRng() * Math.PI * 2;
                    const r = 1.25 + shapeRng() * 1.65;
                    const rr = Math.sqrt(Math.max(0, 1 - u * u)) * r;
                    ux = Math.cos(phi) * rr;
                    uy = u * r * 0.82;
                    uz = Math.sin(phi) * rr;
                }
                const tp = toTilted(ux, uy, uz);
                const nl = Math.hypot(tp[0], tp[1], tp[2]) || 1;
                writePt(cursor++, tp[0], tp[1], tp[2], tp[0] / nl, tp[1] / nl, tp[2] / nl, isNebula ? 1 : 0, isNebula ? 8 : 9, shapeRng() * 6.28);
            }
            return { pos, act: pos, norm };
        };

        const buildBP = (count, shapeRng) => {
            if (!monoMask || !monoHits.length) fillMono();
            const bp = sampleAndInflateMask(monoMask, monoW, monoH, count, shapeRng, 0.24);
            return { pos: bp.pos, act: bp.pos, norm: bp.norm };
        };

        const packShapeLibrary = (shapes, count) => {
            const rowsPer = Math.ceil(count / SHAPE_TEX_W);
            const totalRows = rowsPer * shapes.length;
            const stride = SHAPE_TEX_W * rowsPer * 4;
            const posData = new Float32Array(SHAPE_TEX_W * totalRows * 4);
            const actData = new Float32Array(SHAPE_TEX_W * totalRows * 4);
            const normData = new Float32Array(SHAPE_TEX_W * totalRows * 4);
            for (let s = 0; s < shapes.length; s++) {
                const dst = s * stride;
                posData.set(shapes[s].pos, dst);
                actData.set(shapes[s].act || shapes[s].pos, dst);
                normData.set(shapes[s].norm, dst);
            }
            const makeTex = (buf) => {
                const tex = new THREE.DataTexture(buf, SHAPE_TEX_W, totalRows, THREE.RGBAFormat, THREE.FloatType);
                tex.minFilter = THREE.NearestFilter;
                tex.magFilter = THREE.NearestFilter;
                tex.generateMipmaps = false;
                tex.needsUpdate = true;
                return tex;
            };
            return {
                count,
                texW: SHAPE_TEX_W,
                rowsPerShape: rowsPer,
                totalRows,
                posData,
                actData,
                normData,
                posTex: makeTex(posData),
                actTex: makeTex(actData),
                normTex: makeTex(normData),
            };
        };

        const buildShapeLibrary = async () => {
            const tFetch = performance.now();
            const nextTick = () => new Promise((r) => setTimeout(r, 0));
            try {
                const binBuffers = await Promise.all(BIN_URLS.map(async (url) => {
                    const res = await fetch(url);
                    if (!res.ok) throw new Error(`Mesh fetch failed (${res.status}): ${url}`);
                    return res.arrayBuffer();
                }));
                const tBuild = performance.now();
                const binShapes = [];
                for (let idx = 0; idx < binBuffers.length; idx++) {
                    binShapes.push(unpackCreatureBin(binBuffers[idx], SHAPE_COUNT));
                    await nextTick();
                }
                const solarShape = buildSolarSystem(SHAPE_COUNT, mulberry32(20261222 + 404));
                await nextTick();
                const bpShape = buildBP(SHAPE_COUNT, mulberry32(20261222 + 505));
                await nextTick();
                const packed = packShapeLibrary([...binShapes, solarShape, bpShape], SHAPE_COUNT);
                packed.buildMs = +(performance.now() - tBuild).toFixed(1);
                packed.totalMs = +(performance.now() - tFetch).toFixed(1);
                scene3d.shapeLib = packed;
                uniforms.uPosTex.value = packed.posTex;
                uniforms.uActTex.value = packed.actTex;
                uniforms.uNormTex.value = packed.normTex;
                uniforms.uRowsPer.value = packed.rowsPerShape;
                uniforms.uTotalRows.value = packed.totalRows;
                if (reduceMotion) {
                    uniforms.uTexReady.value = 1;
                    measureJourney();
                    render(0);
                }
            } catch (err) {
                scene3d.shapeLibError = String(err);
                tearDownCanvas();
            }
        };
        let shapeBuildStarted = false;
        const kickShapeBuild = () => {
            if (shapeBuildStarted) return;
            shapeBuildStarted = true;
            window.removeEventListener('scroll', kickShapeBuild);
            window.removeEventListener('wheel', kickShapeBuild);
            window.removeEventListener('touchstart', kickShapeBuild);
            buildShapeLibrary();
        };
        const scheduleShapeBuild = () => {
            if (morphTestMode) {
                kickShapeBuild();
                return;
            }
            window.addEventListener('scroll', kickShapeBuild, { passive: true, once: true });
            window.addEventListener('wheel', kickShapeBuild, { passive: true, once: true });
            window.addEventListener('touchstart', kickShapeBuild, { passive: true, once: true });
            setTimeout(() => {
                if (shapeBuildStarted) return;
                if ('requestIdleCallback' in window) {
                    requestIdleCallback(kickShapeBuild, { timeout: 1400 });
                } else {
                    kickShapeBuild();
                }
            }, 950);
        };
        scheduleShapeBuild();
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
