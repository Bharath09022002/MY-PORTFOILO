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
        stage: 0,
        x: 0,
        y: 0,
        rotX: 0,
        scale: 1,
        camZ: 9,
        velocity: 0,
        write: 1,
        writeFade: 0,
        writeFly: 0,
        writeShort: 0,
        dash: 0,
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
    function scrollToTarget(target) {
        ensureBelowFold();
        if (lenis) {
            lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        } else {
            const top = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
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
                .to(scene3d, { write: 1, duration: 2.35, ease: 'none' }, 0)
                .add(() => {
                    root.classList.remove('hero-writing');
                }, 2.35)
                .to(scene3d, { writeFly: 0, duration: 0.8, ease: 'power2.inOut' }, 2.35)
                .to(scene3d, { writeFade: 0, duration: 1.1, ease: 'power2.inOut' }, 2.45)
                .set('.mask', { overflow: 'visible' }, 2.4);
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
                v: 100, duration: seen ? 0.1 : 0.14, ease: 'power2.inOut',
                onUpdate: () => {
                    countEl.textContent = Math.round(count.v);
                    barEl.style.transform = `scaleX(${count.v / 100})`;
                },
            })
            .to('.loader-inner, .loader-bar', { opacity: 0, y: -16, duration: 0.08, ease: 'power2.in' })
            .addLabel('split')
            .to('.loader-panel-top', { yPercent: -100, duration: 0.28, ease: 'expo.inOut' }, 'split')
            .to('.loader-panel-bottom', { yPercent: 100, duration: 0.28, ease: 'expo.inOut' }, 'split')
            .add(() => {
                if (!introDone) {
                    gsap.timeline()
                        .fromTo('.hero-status', { opacity: 0.05, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out' }, 0)
                        .fromTo('.hero-foot', { opacity: 0.05, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, 0.05)
                        .fromTo('.hero-facts > div', { opacity: 0.05, y: 10 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.03, ease: 'power3.out' }, 0.08)
                        .set('.hero-facts', { opacity: 1 }, 0.08);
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

        // 4. Hero exit: dragon dashes forward with flared mane leading toward About
        ScrollTrigger.create({
            trigger: '#home',
            start: 'top top',
            end: 'bottom 55%',
            onLeave: () => { scene3d.dash = 1; },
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

        // 6c. Services: cards slide up and stack, older ones sink back
        const services = gsap.utils.toArray('.service');
        services.forEach((card, i) => {
            card.style.setProperty('--i', i);
            gsap.fromTo(card, { y: 140, rotationX: -22, opacity: 0, transformPerspective: 1100 }, {
                y: 0, rotationX: 0, opacity: 1, ease: 'power2.out',
                scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 60%', scrub: 1 },
            });
            const next = services[i + 1];
            if (next) {
                gsap.fromTo(card, { scale: 1, opacity: 1 }, {
                    scale: 0.9, opacity: 0.35, ease: 'none', immediateRender: false,
                    scrollTrigger: { trigger: next, start: 'top 85%', end: 'top 25%', scrub: true },
                });
            }
        });

        // 8. Timeline line draws and each dot lights as it's reached
        gsap.fromTo(progress, { scaleY: 0 }, {
            scaleY: 1, ease: 'none',
            scrollTrigger: { trigger: timeline, start: 'top 65%', end: 'bottom 60%', scrub: true },
        });
        gsap.utils.toArray('.timeline-item').forEach((item) => {
            ScrollTrigger.create({ trigger: item, start: 'top 62%', toggleClass: 'is-lit' });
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
                        const n = Math.min(items.length, Math.round(self.progress * (items.length - 1)) + 1);
                        counter.textContent = String(n).padStart(2, '0');
                    },
                },
            });

            projectsST = slide.scrollTrigger;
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

        // 13. Scene: dragon dives in and dissolves into the "BP" monogram beside the contact form
        gsap.fromTo(scene3d, { stage: 0, x: 0, scale: 1 }, {
            stage: 1, x: 2.3, scale: 0.88, ease: 'none', immediateRender: false,
            scrollTrigger: { trigger: '#contact', start: 'top 65%', end: 'top 18%', scrub: 1.2 },
        });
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
            return;
        }
        if (!renderer.capabilities.isWebGL2) {
            renderer.dispose();
            canvas.remove();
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
        const COUNT = lowEnd ? 2500 : (isMobile ? 4000 : 9000);
        const basePos = new Float32Array(COUNT * 3);
        const mono = new Float32Array(COUNT * 3);
        const dragonAttr = new Float32Array(COUNT * 4);
        const localAttr = new Float32Array(COUNT * 3);
        const normalAttr = new Float32Array(COUNT * 3);
        const sizeAttr = new Float32Array(COUNT);
        const namePos = new Float32Array(COUNT * 3);
        const nameU = new Float32Array(COUNT);
        const scatter = new Float32Array(COUNT * 3);
        const rand = new Float32Array(COUNT);
        const tones = new Float32Array(COUNT);

        const mulberry32 = (seed) => () => {
            let t = (seed += 0x6D2B79F5);
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };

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
                            monoHits.push([
                                (pxx / mc.width - 0.5) * 5.2,
                                -(py / mc.height - 0.5) * 2.85,
                            ]);
                        }
                    }
                }
                for (let k = monoHits.length - 1; k > 0; k--) {
                    const j = Math.floor(Math.random() * (k + 1));
                    const tmp = monoHits[k];
                    monoHits[k] = monoHits[j];
                    monoHits[j] = tmp;
                }
            }
            const monoLimit = Math.min(monoHits.length, Math.floor(COUNT * 0.78));
            for (let i = 0; i < COUNT; i++) {
                const i3 = i * 3;
                if (i < monoLimit) {
                    mono[i3] = monoHits[i][0] + (Math.random() - 0.5) * 0.03;
                    mono[i3 + 1] = monoHits[i][1] + (Math.random() - 0.5) * 0.03;
                    mono[i3 + 2] = (Math.random() - 0.5) * 0.22;
                } else {
                    const da = Math.random() * Math.PI * 2;
                    const dr = 2.4 + Math.random() * 2.8;
                    mono[i3] = Math.cos(da) * dr * 1.25;
                    mono[i3 + 1] = Math.sin(da) * dr * 0.75;
                    mono[i3 + 2] = (Math.random() - 0.5) * 1.8;
                }
            }
        };

        for (let i = 0; i < COUNT; i++) {
            const i3 = i * 3;
            // Intro scatter
            scatter[i3] = (Math.random() - 0.5) * 26;
            scatter[i3 + 1] = (Math.random() - 0.5) * 16;
            scatter[i3 + 2] = (Math.random() - 0.5) * 14;

            mono[i3] = scatter[i3] * 0.15;
            mono[i3 + 1] = scatter[i3 + 1] * 0.15;
            mono[i3 + 2] = 0;

            rand[i] = Math.random();
            const p = Math.random();
            tones[i] = p < 0.22 ? 0 : p < 0.8 ? 1 : 2;
        }

        // Phase 18: Deterministic PRNG hoisted above fillMono
        const rng = mulberry32(20261214);

        // Phase 10/18: Procedural Eastern serpent dragon attribute assignment (interleaved so drawRange thinning keeps all parts)
        const order = new Uint16Array(COUNT);
        for (let i = 0; i < COUNT; i++) order[i] = i;
        for (let k = COUNT - 1; k > 0; k--) {
            const j = Math.floor(rng() * (k + 1));
            const tmp = order[k];
            order[k] = order[j];
            order[j] = tmp;
        }
        // Phase 20/21 budget: keep Phase 20 ratios across desktop (9000), mobile (4000, no elbow flames/beard), and perf-low (2500)
        const nBody = Math.round(COUNT * (isMobile ? 0.48 : 0.46));
        const nDorsalFin = Math.round(COUNT * 0.08);
        const nTailFin = Math.round(COUNT * 0.04);
        const nHeadCore = Math.round(COUNT * 0.16);
        const nHairHead = Math.round(COUNT * (isMobile ? 0.06 : 0.07));
        const nLegsCore = Math.round(COUNT * (isMobile ? 0.13 : 0.12));
        const nElbowFlames = isMobile ? 0 : Math.round(COUNT * 0.02);
        const nWhiskers = Math.max(0, COUNT - nBody - nDorsalFin - nTailFin - nHeadCore - nHairHead - nLegsCore - nElbowFlames);
        const nHead = nHeadCore + nHairHead;
        const nLegs = nLegsCore + nElbowFlames;

        // Phase 19: SDF primitives & head anatomy sampler (skull, snout, nose, jaw, fangs, horns, frills, tongue)
        const smin = (a, b, k) => {
            const h = Math.max(k - Math.abs(a - b), 0) / k;
            return Math.min(a, b) - h * h * k * 0.25;
        };
        const smax = (a, b, k) => -smin(-a, -b, k);
        const sdEllipsoid = (px, py, pz, cx, cy, cz, rx, ry, rz) => {
            const dx = (px - cx) / rx, dy = (py - cy) / ry, dz = (pz - cz) / rz;
            const k0 = Math.hypot(dx, dy, dz);
            const k1 = Math.hypot(dx / rx, dy / ry, dz / rz);
            return k0 * (k0 - 1) / Math.max(1e-6, k1);
        };
        const sdCapsule = (px, py, pz, ax, ay, az, bx, by, bz, ra, rb) => {
            const abx = bx - ax, aby = by - ay, abz = bz - az;
            const apx = px - ax, apy = py - ay, apz = pz - az;
            const abLen2 = abx * abx + aby * aby + abz * abz;
            const h = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / Math.max(1e-6, abLen2)));
            const dx = apx - abx * h, dy = apy - aby * h, dz = apz - abz * h;
            return Math.hypot(dx, dy, dz) - (ra + (rb - ra) * h);
        };
        const headSDFDetail = (px, py, pz) => {
            const ay = Math.abs(py);
            // Cranium + cheekbones + long snout + nose bulb + nostrils + eye sockets
            let d = sdEllipsoid(px, ay, pz, -0.04, 0, 0.07, 0.25, 0.21, 0.18);
            const snout = sdCapsule(px, ay, pz, 0.04, 0, 0.05, 0.60, 0, 0.03, 0.165, 0.092);
            d = smin(d, snout, 0.10);
            const noseBulb = sdEllipsoid(px, ay, pz, 0.59, 0, 0.06, 0.105, 0.11, 0.088);
            d = smin(d, noseBulb, 0.06);
            const cheek = sdEllipsoid(px, ay, pz, 0.08, 0.165, 0.01, 0.13, 0.075, 0.075);
            d = smin(d, cheek, 0.07);
            const brow = sdCapsule(px, ay, pz, 0.08, 0.145, 0.175, 0.28, 0.125, 0.155, 0.045, 0.028);
            d = smin(d, brow, 0.05);
            // Ear/cheek flared frills
            const frill = sdEllipsoid(px, ay, pz, -0.14, 0.24, 0.06, 0.16, 0.035, 0.11);
            d = smin(d, frill, 0.045);
            // Lower jaw hinged open ~18 deg + chin curve
            const jaw = sdCapsule(px, ay, pz, 0.0, 0, -0.05, 0.49, 0, -0.22, 0.125, 0.062);
            d = smin(d, jaw, 0.06);
            // Carve eye sockets + 2 nostril dimples
            const sock = Math.hypot(px - 0.175, ay - 0.148, pz - 0.132) - 0.055;
            d = smax(d, -sock, 0.025);
            const nostril = Math.hypot(px - 0.625, ay - 0.055, pz - 0.105) - 0.036;
            d = smax(d, -nostril, 0.02);

            // Antler horns (3 tapered segments + 1 side branch)
            const h1 = sdCapsule(px, ay, pz, 0.02, 0.105, 0.18, -0.16, 0.17, 0.30, 0.048, 0.036);
            const h2 = sdCapsule(px, ay, pz, -0.16, 0.17, 0.30, -0.34, 0.21, 0.40, 0.036, 0.026);
            const h3 = sdCapsule(px, ay, pz, -0.34, 0.21, 0.40, -0.50, 0.24, 0.50, 0.026, 0.012);
            const tine = sdCapsule(px, ay, pz, -0.17, 0.17, 0.30, -0.08, 0.245, 0.46, 0.028, 0.011);
            const horns = smin(smin(smin(h1, h2, 0.02), h3, 0.015), tine, 0.02);

            // 4 Fangs + Tongue
            const fangU = sdCapsule(px, ay, pz, 0.44, 0.065, -0.01, 0.43, 0.062, -0.095, 0.022, 0.004);
            const fangL = sdCapsule(px, ay, pz, 0.38, 0.052, -0.17, 0.39, 0.050, -0.085, 0.019, 0.004);
            const tongue = sdCapsule(px, 0, pz, 0.14, 0, -0.075, 0.40, 0, -0.145, 0.036, 0.016);
            const accentMin = Math.min(horns, tongue);
            const ivoryMin = Math.min(fangU, fangL);
            const allD = smin(d, Math.min(accentMin, ivoryMin), 0.015);
            return { d: allD, isAccent: accentMin < d && accentMin < ivoryMin };
        };
        const headSDF = (px, py, pz) => headSDFDetail(px, py, pz).d;
        const headGrad = (px, py, pz) => {
            const e = 0.004;
            const gx = headSDF(px + e, py, pz) - headSDF(px - e, py, pz);
            const gy = headSDF(px, py + e, pz) - headSDF(px, py - e, pz);
            const gz = headSDF(px, py, pz + e) - headSDF(px, py, pz - e);
            const l = Math.hypot(gx, gy, gz) || 1;
            return [gx / l, gy / l, gz / l];
        };

        const headSdfPts = [];
        const nEyePts = Math.floor(nHeadCore * 0.12);
        const nSdfTarget = Math.max(1, nHeadCore - nEyePts);
        const regions = [
            [-0.28, 0.68, -0.32, 0.32, -0.26, 0.28], // skull / snout / jaw / frills
            [-0.54, 0.08, -0.28, 0.28, 0.14, 0.54],  // antler horns
        ];
        for (let tries = 0; tries < nSdfTarget * 10 && headSdfPts.length < nSdfTarget; tries++) {
            const reg = tries % 3 === 0 ? regions[1] : regions[0];
            let px = reg[0] + rng() * (reg[1] - reg[0]);
            let py = reg[2] + rng() * (reg[3] - reg[2]);
            let pz = reg[4] + rng() * (reg[5] - reg[4]);
            for (let step = 0; step < 2; step++) {
                const dist = headSDF(px, py, pz);
                const g = headGrad(px, py, pz);
                px -= dist * g[0];
                py -= dist * g[1];
                pz -= dist * g[2];
            }
            const info = headSDFDetail(px, py, pz);
            if (Math.abs(info.d) < 0.008) {
                const n = headGrad(px, py, pz);
                headSdfPts.push({ x: px, y: py, z: pz, nx: n[0], ny: n[1], nz: n[2], tone: info.isAccent ? 0 : 1 });
            }
        }
        const nManeStrands = 24;
        const nBeardStrands = 8;

        // Phase 20: SDF leg + forearm + foot pad + 4 curved claws sampler (right side, mirrored by side)
        const legSDFDetail = (px, py, pz) => {
            const upper = sdCapsule(px, py, pz, 0, 0.02, 0, -0.10, 0.18, -0.22, 0.082, 0.058);
            const forearm = sdCapsule(px, py, pz, -0.10, 0.18, -0.22, 0.09, 0.28, -0.43, 0.058, 0.042);
            const pad = sdEllipsoid(px, py, pz, 0.11, 0.29, -0.45, 0.062, 0.052, 0.028);
            let d = smin(smin(upper, forearm, 0.03), pad, 0.025);
            // 3 forward curved claws + 1 rear dewclaw
            const c1 = smin(
                sdCapsule(px, py, pz, 0.15, 0.24, -0.45, 0.24, 0.21, -0.47, 0.020, 0.012),
                sdCapsule(px, py, pz, 0.24, 0.21, -0.47, 0.30, 0.20, -0.52, 0.012, 0.004), 0.008);
            const c2 = smin(
                sdCapsule(px, py, pz, 0.16, 0.29, -0.45, 0.26, 0.29, -0.47, 0.022, 0.013),
                sdCapsule(px, py, pz, 0.26, 0.29, -0.47, 0.33, 0.29, -0.53, 0.013, 0.004), 0.008);
            const c3 = smin(
                sdCapsule(px, py, pz, 0.15, 0.34, -0.45, 0.24, 0.37, -0.47, 0.020, 0.012),
                sdCapsule(px, py, pz, 0.24, 0.37, -0.47, 0.30, 0.39, -0.52, 0.012, 0.004), 0.008);
            const cBack = sdCapsule(px, py, pz, 0.07, 0.27, -0.43, -0.02, 0.24, -0.47, 0.018, 0.005);
            const claws = Math.min(Math.min(c1, c2), Math.min(c3, cBack));
            return { d: smin(d, claws, 0.01), isClaw: claws < d };
        };
        const legSDF = (px, py, pz) => legSDFDetail(px, py, pz).d;
        const legGrad = (px, py, pz) => {
            const e = 0.004;
            const gx = legSDF(px + e, py, pz) - legSDF(px - e, py, pz);
            const gy = legSDF(px, py + e, pz) - legSDF(px, py - e, pz);
            const gz = legSDF(px, py, pz + e) - legSDF(px, py, pz - e);
            const l = Math.hypot(gx, gy, gz) || 1;
            return [gx / l, gy / l, gz / l];
        };
        const legSdfPts = [];
        const legSampleTarget = Math.max(60, Math.ceil(nLegsCore / 4));
        for (let tries = 0; tries < legSampleTarget * 12 && legSdfPts.length < legSampleTarget; tries++) {
            const isClawZone = tries % 3 === 0;
            let px = isClawZone ? (-0.04 + rng() * 0.39) : (-0.18 + rng() * 0.36);
            let py = isClawZone ? (0.18 + rng() * 0.24) : (-0.06 + rng() * 0.42);
            let pz = isClawZone ? (-0.54 + rng() * 0.14) : (-0.50 + rng() * 0.54);
            for (let step = 0; step < 2; step++) {
                const dist = legSDF(px, py, pz);
                const g = legGrad(px, py, pz);
                px -= dist * g[0];
                py -= dist * g[1];
                pz -= dist * g[2];
            }
            const info = legSDFDetail(px, py, pz);
            if (Math.abs(info.d) < 0.008) {
                const n = legGrad(px, py, pz);
                legSdfPts.push({ x: px, y: py, z: pz, nx: n[0], ny: n[1], nz: n[2], claw: info.isClaw });
            }
        }

        const cSpikes = nBody + nDorsalFin;
        const cHead = cSpikes + nHead;
        const cLegs = cHead + nLegs;
        const cWhiskers = cLegs + nWhiskers;
        const legAnchors = [
            { u: 0.22, side: 1 },
            { u: 0.26, side: -1 },
            { u: 0.58, side: 1 },
            { u: 0.62, side: -1 },
        ];
        const bodyCols = 14;
        const bodyRings = Math.max(1, Math.ceil(nBody / bodyCols));
        const duCell = 0.94 / bodyRings;
        const daCell = (Math.PI * 2) / bodyCols;

        for (let slot = 0; slot < COUNT; slot++) {
            const idx = order[slot];
            const i3 = idx * 3;
            const i4 = idx * 4;
            sizeAttr[idx] = 1.0;
            if (slot < nBody) {
                // Stratified grid along u x angle with up to 35% half-cell jitter
                const ringIdx = Math.floor(slot / bodyCols);
                const colIdx = slot % bodyCols;
                const u = Math.min(0.98, Math.max(0.02, 0.03 + (ringIdx + 0.5 + (rng() - 0.5) * 0.7) * duCell));
                const ang = ((colIdx + (ringIdx % 2) * 0.5 + (rng() - 0.5) * 0.7) * daCell) % (Math.PI * 2);
                const rf = 0.96 + (rng() - 0.5) * 0.08;
                dragonAttr[i4] = u;
                dragonAttr[i4 + 1] = ang < 0 ? ang + Math.PI * 2 : ang;
                dragonAttr[i4 + 2] = rf;
                dragonAttr[i4 + 3] = 0;
                localAttr[i3] = 0;
                localAttr[i3 + 1] = 0;
                localAttr[i3 + 2] = 0;
                sizeAttr[idx] = (colIdx + ringIdx) % 3 === 0 ? 1.1 : 1.0;
                tones[idx] = 1;
            } else if (slot < cSpikes) {
                // Continuous sawtooth dorsal fin membrane (~34 points along u 0.10..0.92)
                const fSub = slot - nBody;
                const u = 0.10 + rng() * 0.82;
                const toothPhase = ((u - 0.10) / 0.82) * 34.0;
                const frac = toothPhase - Math.floor(toothPhase);
                const hEnv = 1.0 - Math.abs(frac - 0.22) / 0.78;
                const vFrac = fSub % 3 === 0 ? 1.0 : Math.pow(rng(), 0.55);
                const edgeHighlight = vFrac > 0.88;
                dragonAttr[i4] = u;
                dragonAttr[i4 + 1] = edgeHighlight ? 1.0 : 0.0;
                dragonAttr[i4 + 2] = Math.max(0.04, hEnv * vFrac);
                dragonAttr[i4 + 3] = 1;
                localAttr[i3] = vFrac;
                localAttr[i3 + 1] = (rng() - 0.5) * 0.015;
                localAttr[i3 + 2] = 0;
                normalAttr[i3] = 0; normalAttr[i3 + 1] = 0; normalAttr[i3 + 2] = 1;
                sizeAttr[idx] = edgeHighlight ? 0.8 : 0.68;
                tones[idx] = 0;
            } else if (slot < cHead) {
                const sub = slot - cSpikes;
                let fx = 0, ry = 0, uz = 0, nx = 0, ny = 0, nz = 1, rf = -1, uHead = 0, angH = 0, tone = 1, sz = 0.95;
                if (sub < headSdfPts.length) {
                    const pt = headSdfPts[sub];
                    fx = pt.x; ry = pt.y; uz = pt.z;
                    nx = pt.nx; ny = pt.ny; nz = pt.nz;
                    rf = -1.0;
                    tone = pt.tone;
                    sz = pt.tone === 0 ? 0.88 : 1.0;
                } else if (sub < headSdfPts.length + nEyePts) {
                    // Glowing eye spheres set inside carved eye sockets
                    const eSub = sub - headSdfPts.length;
                    const side = eSub % 2 === 0 ? 1 : -1;
                    const th = rng() * Math.PI * 2;
                    const ph = Math.acos(2 * rng() - 1);
                    const ex = Math.sin(ph) * Math.cos(th);
                    const ey = Math.sin(ph) * Math.sin(th);
                    const ez = Math.cos(ph);
                    fx = 0.175 + ex * 0.036;
                    ry = side * 0.148 + ey * 0.036;
                    uz = 0.132 + ez * 0.036;
                    nx = ex; ny = ey; nz = ez;
                    rf = 2.0;
                    tone = 0;
                    sz = 1.4;
                } else {
                    // 24 mane strands along u = 0..0.12 + 8 tapered beard strands under jaw (omit beard on <1024px mobile)
                    const hSub = sub - headSdfPts.length - nEyePts;
                    const isBeard = !isMobile && (hSub % 4 === 0);
                    const s = rng();
                    sz = 0.85 - s * 0.45;
                    if (isBeard) {
                        const strandIdx = hSub % nBeardStrands;
                        const sideAngle = ((strandIdx / (nBeardStrands - 1)) - 0.5) * 1.1;
                        fx = 0.34 - s * 0.32;
                        ry = Math.sin(sideAngle) * (0.04 + s * 0.08);
                        uz = -0.18 - s * 0.24 - (1 - s) * 0.02;
                        uHead = 0.0;
                        angH = strandIdx;
                        rf = s;
                        nx = -0.3; ny = Math.sin(sideAngle); nz = -0.8;
                        tone = s > 0.45 ? 0 : 2;
                    } else {
                        const strandIdx = hSub % nManeStrands;
                        const ca = ((strandIdx / nManeStrands) - 0.5) * Math.PI * 1.4;
                        const uOff = (strandIdx % 4) * 0.035;
                        const rSweep = 0.18 + s * 0.30;
                        uHead = uOff;
                        fx = -0.02 - s * 0.38;
                        ry = Math.sin(ca) * rSweep;
                        uz = 0.06 + Math.cos(ca) * rSweep * 0.85;
                        angH = ca;
                        rf = s;
                        nx = -0.5; ny = Math.sin(ca) * 0.7; nz = Math.cos(ca) * 0.7;
                        tone = s > 0.5 ? 0 : 2;
                    }
                }
                dragonAttr[i4] = uHead;
                dragonAttr[i4 + 1] = angH;
                dragonAttr[i4 + 2] = rf;
                dragonAttr[i4 + 3] = 2;
                localAttr[i3] = fx;
                localAttr[i3 + 1] = ry;
                localAttr[i3 + 2] = uz;
                normalAttr[i3] = nx;
                normalAttr[i3 + 1] = ny;
                normalAttr[i3 + 2] = nz;
                sizeAttr[idx] = sz;
                tones[idx] = tone;
            } else if (slot < cLegs) {
                const sub = slot - cHead;
                const leg = legAnchors[sub % 4];
                if (sub < nLegsCore && legSdfPts.length) {
                    const pt = legSdfPts[Math.floor(sub / 4) % legSdfPts.length];
                    dragonAttr[i4] = leg.u;
                    dragonAttr[i4 + 1] = leg.side;
                    dragonAttr[i4 + 2] = -1.0; // SDF rigid/hinged leg point
                    dragonAttr[i4 + 3] = 3;
                    localAttr[i3] = pt.x;
                    localAttr[i3 + 1] = leg.side * pt.y;
                    localAttr[i3 + 2] = pt.z;
                    normalAttr[i3] = pt.nx;
                    normalAttr[i3 + 1] = leg.side * pt.ny;
                    normalAttr[i3 + 2] = pt.nz;
                    sizeAttr[idx] = pt.claw ? 0.78 : 0.92;
                    tones[idx] = pt.claw ? 0 : 1;
                } else {
                    // 5 elbow flame strands per leg
                    const fIdx = Math.floor(sub / 4) % 5;
                    const s = rng();
                    dragonAttr[i4] = leg.u;
                    dragonAttr[i4 + 1] = leg.side;
                    dragonAttr[i4 + 2] = s;
                    dragonAttr[i4 + 3] = 3;
                    localAttr[i3] = -0.11 - s * 0.28;
                    localAttr[i3 + 1] = leg.side * (0.19 + s * 0.14 + (fIdx - 2) * 0.025);
                    localAttr[i3 + 2] = -0.22 + (fIdx - 2) * 0.03 + s * 0.14;
                    normalAttr[i3] = -0.4; normalAttr[i3 + 1] = leg.side * 0.8; normalAttr[i3 + 2] = 0.4;
                    sizeAttr[idx] = 0.8 - s * 0.45;
                    tones[idx] = 0;
                }
            } else if (slot < cWhiskers) {
                const sub = slot - cLegs;
                const side = sub % 2 === 0 ? 1 : -1;
                const s = Math.floor(sub / 2) / Math.max(1, Math.floor(nWhiskers / 2) - 1);
                dragonAttr[i4] = 0;
                dragonAttr[i4 + 1] = side;
                dragonAttr[i4 + 2] = s;
                dragonAttr[i4 + 3] = 4;
                localAttr[i3] = 0.52;
                localAttr[i3 + 1] = side * 0.11;
                localAttr[i3 + 2] = 0.05;
                sizeAttr[idx] = 1.0 - s * 0.65;
                tones[idx] = s > 0.25 ? 0 : 2;
            } else {
                // Tail flame fin (~14 curved strands from u = 0.94..1.0) + matching ventral tail fin (u = 0.88..0.98)
                const sub = slot - cWhiskers;
                const isVentral = sub % 5 === 0;
                const s = rng();
                if (isVentral) {
                    const u = 0.88 + s * 0.10;
                    const edge = Math.sin(s * Math.PI);
                    const depth = edge * 0.16 * Math.pow(rng(), 0.5);
                    dragonAttr[i4] = u;
                    dragonAttr[i4 + 1] = 1.0; // ventral marker
                    dragonAttr[i4 + 2] = s;
                    dragonAttr[i4 + 3] = 5;
                    localAttr[i3] = 0;
                    localAttr[i3 + 1] = (rng() - 0.5) * 0.02;
                    localAttr[i3 + 2] = -depth;
                    sizeAttr[idx] = 0.72;
                    tones[idx] = 0;
                } else {
                    const strandIdx = sub % 14;
                    const fan = ((strandIdx / 13) - 0.5) * Math.PI * 0.75;
                    const flare = Math.sin(s * Math.PI * 0.85) * 0.32;
                    dragonAttr[i4] = 0.96 + s * 0.04;
                    dragonAttr[i4 + 1] = fan;
                    dragonAttr[i4 + 2] = s;
                    dragonAttr[i4 + 3] = 5;
                    localAttr[i3] = s * 0.82;
                    localAttr[i3 + 1] = Math.sin(fan) * flare;
                    localAttr[i3 + 2] = Math.cos(fan) * flare * 0.55;
                    sizeAttr[idx] = 0.85 - s * 0.50;
                    tones[idx] = 0;
                }
            }
        }
        const NAME_COUNT = Math.floor(COUNT * 0.35);
        const nameSlots = [];
        for (let slot = Math.max(0, nBody - NAME_COUNT); slot < nBody; slot++) {
            nameSlots.push({ idx: order[slot], u: dragonAttr[order[slot] * 4] });
        }
        // Reverse by body u so particles peel off from the tail forward as letters appear
        nameSlots.sort((a, b) => b.u - a.u);

        let writeWaypoints = [];
        const fillNamePoints = () => {
            const titleEl = document.querySelector('.hero-title');
            const masks = titleEl ? titleEl.querySelectorAll('.mask') : [];
            const lines = titleEl ? titleEl.querySelectorAll('.hero-line') : [];
            const nameSamples = [];
            writeWaypoints = [];
            nameU.fill(-1);

            if (titleEl && masks.length >= 2 && lines.length >= 2) {
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const fovRad = (45 * Math.PI) / 180;
                const worldH = 2 * Math.tan(fovRad * 0.5) * 9;
                const worldW = worldH * (vw / vh);
                const toWorldX = (px) => (px / vw - 0.5) * worldW;
                const toWorldY = (py) => (0.5 - py / vh) * worldH;
                const titleCs = getComputedStyle(titleEl);
                const nc = document.createElement('canvas');
                const nctx = nc.getContext('2d');

                if (nctx) {
                    const lineData = [];
                    for (let li = 0; li < 2; li++) {
                        const mr = masks[li].getBoundingClientRect();
                        const lCs = getComputedStyle(lines[li]);
                        const padLeft = parseFloat(lCs.paddingLeft) || 0;
                        const text = lines[li].textContent.trim();
                        const r = document.createRange();
                        r.selectNodeContents(lines[li]);
                        const domW = Math.max(40, r.getBoundingClientRect().width);
                        const domH = Math.max(20, mr.height);

                        const ch = 96;
                        const cw = Math.max(120, Math.round((domW / domH) * ch));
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
                        const charBins = Array.from({ length: text.length }, () => []);
                        const charBounds = [];
                        for (let ci = 0; ci < text.length; ci++) {
                            const xEnd = (nctx.measureText(text.slice(0, ci + 1)).width / measW) * cw;
                            charBounds.push(xEnd);
                        }
                        for (let py = 0; py < ch; py += 2) {
                            for (let pxx = 0; pxx < cw; pxx += 2) {
                                if (data[(py * cw + pxx) * 4 + 3] > 95) {
                                    let ci = charBounds.findIndex((bx) => pxx <= bx);
                                    if (ci < 0) ci = text.length - 1;
                                    charBins[ci].push({
                                        x: toWorldX(baseLeft + (pxx / cw) * domW),
                                        y: toWorldY(baseTop + (py / ch) * domH),
                                    });
                                }
                            }
                        }
                        lineData.push(charBins);
                    }

                    // Order points letter-by-letter left-to-right with nearest-neighbour stroke walk
                    const orderedPts = [];
                    lineData.forEach((charBins) => {
                        charBins.forEach((bin) => {
                            if (!bin.length) return;
                            const stride = Math.max(1, Math.floor(bin.length / 22));
                            const anchors = [];
                            for (let bi = 0; bi < bin.length; bi += stride) anchors.push(bin[bi]);
                            anchors.sort((a, b) => a.x - b.x || b.y - a.y);
                            const visited = new Uint8Array(anchors.length);
                            const walk = [];
                            let curIdx = 0;
                            for (let step = 0; step < anchors.length; step++) {
                                visited[curIdx] = 1;
                                const pt = anchors[curIdx];
                                walk.push(pt);
                                let bestD = 1e9;
                                let bestJ = -1;
                                for (let j = 0; j < anchors.length; j++) {
                                    if (visited[j]) continue;
                                    const dx = anchors[j].x - pt.x;
                                    const dy = anchors[j].y - pt.y;
                                    const d = dx * dx + dy * dy;
                                    if (d < bestD) { bestD = d; bestJ = j; }
                                }
                                if (bestJ < 0) break;
                                curIdx = bestJ;
                            }
                            const wpStep = Math.max(1, Math.floor(walk.length / 5));
                            for (let wi = 0; wi < walk.length; wi += wpStep) {
                                writeWaypoints.push(new THREE.Vector3(walk[wi].x, walk[wi].y, 0.28));
                            }
                            // Map every pixel in letter to its nearest stroke step so particles appear strictly behind the head
                            for (let bi = 0; bi < bin.length; bi++) {
                                const bp = bin[bi];
                                let bestW = 0;
                                let bestD = 1e9;
                                for (let wi = 0; wi < walk.length; wi++) {
                                    const dx = bp.x - walk[wi].x;
                                    const dy = bp.y - walk[wi].y;
                                    const d = dx * dx + dy * dy;
                                    if (d < bestD) { bestD = d; bestW = wi; }
                                }
                                orderedPts.push({ x: bp.x, y: bp.y, wOrder: orderedPts.length + bestW / Math.max(1, walk.length) });
                            }
                        });
                    });

                    const totalPts = orderedPts.length;
                    for (let i = 0; i < totalPts; i++) {
                        nameSamples.push({ x: orderedPts[i].x, y: orderedPts[i].y, u: i / Math.max(1, totalPts - 1) });
                    }
                }
            }

            if (!nameSamples.length) return;
            for (let k = 0; k < nameSlots.length; k++) {
                const idx = nameSlots[k].idx;
                const i3 = idx * 3;
                const sIdx = Math.min(nameSamples.length - 1, Math.floor((k / Math.max(1, nameSlots.length)) * nameSamples.length));
                const s = nameSamples[sIdx];
                namePos[i3] = s.x + (Math.random() - 0.5) * 0.025;
                namePos[i3 + 1] = s.y + (Math.random() - 0.5) * 0.025;
                namePos[i3 + 2] = (Math.random() - 0.5) * 0.05;
                nameU[idx] = 0.08 + s.u * 0.80;
            }
        };

        await yieldFrame();

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(basePos, 3));
        const monoAttr = new THREE.BufferAttribute(mono, 3);
        geometry.setAttribute('aMono', monoAttr);
        geometry.setAttribute('aDragon', new THREE.BufferAttribute(dragonAttr, 4));
        geometry.setAttribute('aLocal', new THREE.BufferAttribute(localAttr, 3));
        geometry.setAttribute('aNormal', new THREE.BufferAttribute(normalAttr, 3));
        geometry.setAttribute('aSize', new THREE.BufferAttribute(sizeAttr, 1));
        const namePosAttr = new THREE.BufferAttribute(namePos, 3);
        const nameUAttr = new THREE.BufferAttribute(nameU, 1);
        geometry.setAttribute('aName', namePosAttr);
        geometry.setAttribute('aNameU', nameUAttr);
        geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
        geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
        geometry.setAttribute('aTone', new THREE.BufferAttribute(tones, 1));
        if (document.fonts?.status === 'loaded' || !document.fonts?.ready) {
            fillMono();
            monoAttr.needsUpdate = true;
            fillNamePoints();
            namePosAttr.needsUpdate = true;
            nameUAttr.needsUpdate = true;
        } else {
            fillNamePoints();
            namePosAttr.needsUpdate = true;
            nameUAttr.needsUpdate = true;
            document.fonts.ready.then(() => {
                fillMono();
                monoAttr.needsUpdate = true;
                fillNamePoints();
                namePosAttr.needsUpdate = true;
                nameUAttr.needsUpdate = true;
            });
        }

        const DRAGON_SPINE_N = 16;
        const DRAGON_HIST_MAX = 400;
        let activeSpineCount = isCompactMode() ? 12 : DRAGON_SPINE_N;
        let governorLegsOff = false;
        const baseDragonLen = () => (isCompactMode() ? 4.5 : 7.5);
        const dragonSpine = Array.from({ length: DRAGON_SPINE_N }, () => new THREE.Vector3());
        const dragonSpineN = Array.from({ length: DRAGON_SPINE_N }, () => new THREE.Vector3(0, 1, 0));
        const spineSmoothScratch = Array.from({ length: DRAGON_SPINE_N }, () => new THREE.Vector3());
        const ptTanPrev = new THREE.Vector3();
        const ptTanCur = new THREE.Vector3();
        const ptAxis = new THREE.Vector3();
        const idlePtOut = new THREE.Vector3();
        let desktopIdleCurve = null;
        let mobileIdleCurve = null;
        const buildIdleCurves = () => {
            const xScale = Math.min(1.05, camera.aspect / 1.7);
            const cx = 3.15 * xScale;
            // Closed centripetal Catmull-Rom figure-eight path on the right side (even speed via getPointAt)
            desktopIdleCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(cx, 0.05, 0.75),
                new THREE.Vector3(cx + 0.98 * xScale, 1.05, 0.42),
                new THREE.Vector3(cx + 1.28 * xScale, 1.48, -0.08),
                new THREE.Vector3(cx + 0.85 * xScale, 1.02, -0.58),
                new THREE.Vector3(cx, -0.05, -0.82),
                new THREE.Vector3(cx - 0.92 * xScale, -1.08, -0.45),
                new THREE.Vector3(cx - 1.28 * xScale, -1.46, 0.12),
                new THREE.Vector3(cx - 0.88 * xScale, -0.96, 0.62),
            ], true, 'centripetal');
            mobileIdleCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.72, 1.55, 0.42),
                new THREE.Vector3(1.38, 1.92, 0.18),
                new THREE.Vector3(1.18, 2.02, -0.35),
                new THREE.Vector3(0.72, 1.55, -0.44),
                new THREE.Vector3(0.06, 1.15, -0.20),
                new THREE.Vector3(0.24, 1.08, 0.34),
            ], true, 'centripetal');
        };
        buildIdleCurves();
        const dragon = {
            head: new THREE.Vector3(),
            prevHead: new THREE.Vector3(),
            target: new THREE.Vector3(),
            filtTarget: new THREE.Vector3(),
            filtVel: new THREE.Vector3(),
            lookYaw: 0,
            lookPitch: 0,
            nextBlinkAt: 4.5,
            blinkStart: -10,
            blinkVal: 0,
            history: Array.from({ length: DRAGON_HIST_MAX }, () => new THREE.Vector3()),
            histLen: 0,
            writeIdx: 0,
            spine: dragonSpine,
            spineN: dragonSpineN,
        };
        const smoothDampVec3 = (cur, target, vel, smoothTime, dt) => {
            const omega = 2 / Math.max(0.001, smoothTime);
            const x = omega * dt;
            const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
            const chX = cur.x - target.x;
            const chY = cur.y - target.y;
            const chZ = cur.z - target.z;
            const tx = (vel.x + omega * chX) * dt;
            const ty = (vel.y + omega * chY) * dt;
            const tz = (vel.z + omega * chZ) * dt;
            vel.set((vel.x - omega * tx) * exp, (vel.y - omega * ty) * exp, (vel.z - omega * tz) * exp);
            cur.set(target.x + (chX + tx) * exp, target.y + (chY + ty) * exp, target.z + (chZ + tz) * exp);
        };
        const figureEightAt = (t) => {
            const curve = camera.aspect < 1 ? mobileIdleCurve : desktopIdleCurve;
            if (!curve) return idlePtOut.set(3.15, 0, 0);
            const u = (((t * 0.085) % 1) + 1) % 1;
            return curve.getPointAt(u, idlePtOut);
        };
        const computeParallelTransport = (nPts) => {
            if (nPts < 2) return;
            ptTanPrev.subVectors(dragonSpine[1], dragonSpine[0]);
            if (ptTanPrev.lengthSq() < 1e-8) ptTanPrev.set(1, 0, 0);
            else ptTanPrev.normalize();

            // Project previous frame's N[0] orthogonal to T[0] so orientation persists smoothly
            const n0 = dragonSpineN[0];
            n0.addScaledVector(ptTanPrev, -n0.dot(ptTanPrev));
            if (n0.lengthSq() < 1e-6) {
                n0.set(0, 1, 0);
                n0.addScaledVector(ptTanPrev, -n0.dot(ptTanPrev));
                if (n0.lengthSq() < 1e-6) {
                    n0.set(0, 0, 1);
                    n0.addScaledVector(ptTanPrev, -n0.dot(ptTanPrev));
                }
            }
            n0.normalize();

            for (let i = 1; i < nPts; i++) {
                if (i < nPts - 1) ptTanCur.subVectors(dragonSpine[i + 1], dragonSpine[i - 1]);
                else ptTanCur.subVectors(dragonSpine[i], dragonSpine[i - 1]);
                if (ptTanCur.lengthSq() < 1e-8) ptTanCur.copy(ptTanPrev);
                else ptTanCur.normalize();

                dragonSpineN[i].copy(dragonSpineN[i - 1]);
                ptAxis.crossVectors(ptTanPrev, ptTanCur);
                const axLen = ptAxis.length();
                if (axLen > 1e-6) {
                    ptAxis.divideScalar(axLen);
                    const dot = Math.max(-1, Math.min(1, ptTanPrev.dot(ptTanCur)));
                    dragonSpineN[i].applyAxisAngle(ptAxis, Math.acos(dot));
                }
                dragonSpineN[i].addScaledVector(ptTanCur, -dragonSpineN[i].dot(ptTanCur));
                if (dragonSpineN[i].lengthSq() < 1e-6) dragonSpineN[i].copy(dragonSpineN[i - 1]);
                else dragonSpineN[i].normalize();
                ptTanPrev.copy(ptTanCur);
            }
            for (let extra = nPts; extra < DRAGON_SPINE_N; extra++) {
                dragonSpineN[extra].copy(dragonSpineN[nPts - 1]);
            }
        };
        const resampleDragonSpine = (len = baseDragonLen()) => {
            const count = dragon.histLen;
            if (count < 2) return;
            const nPts = activeSpineCount;
            dragonSpine[0].copy(dragon.head);
            const stepLen = len / (nPts - 1);
            let k = 1;
            let acc = 0;
            let prevP = dragon.head;
            for (let step = 1; step < count && k < nPts; step++) {
                const idx = (dragon.writeIdx - step + DRAGON_HIST_MAX) % DRAGON_HIST_MAX;
                const curP = dragon.history[idx];
                const seg = prevP.distanceTo(curP);
                while (k < nPts && acc + seg >= k * stepLen && seg > 0.0001) {
                    const f = (k * stepLen - acc) / seg;
                    dragonSpine[k].copy(prevP).lerp(curP, f);
                    k++;
                }
                acc += seg;
                prevP = curP;
            }
            while (k < nPts) {
                dragonSpine[k].copy(prevP);
                k++;
            }
            // Two Laplacian smoothing passes (endpoints fixed) for kink-free curves
            for (let pass = 0; pass < 2; pass++) {
                spineSmoothScratch[0].copy(dragonSpine[0]);
                spineSmoothScratch[nPts - 1].copy(dragonSpine[nPts - 1]);
                for (let i = 1; i < nPts - 1; i++) {
                    spineSmoothScratch[i]
                        .copy(dragonSpine[i - 1]).multiplyScalar(0.25)
                        .addScaledVector(dragonSpine[i], 0.5)
                        .addScaledVector(dragonSpine[i + 1], 0.25);
                }
                for (let i = 1; i < nPts - 1; i++) {
                    dragonSpine[i].copy(spineSmoothScratch[i]);
                }
            }
            for (let extra = nPts; extra < DRAGON_SPINE_N; extra++) {
                dragonSpine[extra].copy(dragonSpine[nPts - 1]);
            }
            computeParallelTransport(nPts);
        };
        const dragonWriteAt = (w, idlePt) => {
            if (scene3d.writeShort > 0.5) {
                const xScale = Math.min(1.05, camera.aspect / 1.7);
                const sweep = Math.min(1, Math.max(0, w));
                return {
                    x: (1 - sweep) * (7.5 * xScale) + Math.sin(sweep * Math.PI * 1.6) * (-3.2 * xScale) + sweep * idlePt.x,
                    y: idlePt.y + Math.sin(sweep * Math.PI * 2.0) * 1.4,
                    z: 0.6 * Math.sin(sweep * Math.PI),
                };
            }
            const enterPt = { x: 7.2, y: 2.2, z: 1.0 };
            const wp = writeWaypoints;
            if (!wp.length) return idlePt;
            if (w < 0.08) {
                const f = Math.min(1, Math.max(0, w / 0.08));
                const e = f * f * (3 - 2 * f);
                return {
                    x: enterPt.x + (wp[0].x - enterPt.x) * e,
                    y: enterPt.y + (wp[0].y - enterPt.y) * e,
                    z: enterPt.z + (wp[0].z - enterPt.z) * e,
                };
            }
            if (w <= 0.90) {
                const f = Math.min(0.9999, Math.max(0, (w - 0.08) / 0.82)) * (wp.length - 1);
                const i0 = Math.floor(f);
                const i1 = Math.min(wp.length - 1, i0 + 1);
                const frac = f - i0;
                return {
                    x: wp[i0].x + (wp[i1].x - wp[i0].x) * frac,
                    y: wp[i0].y + (wp[i1].y - wp[i0].y) * frac,
                    z: wp[i0].z + (wp[i1].z - wp[i0].z) * frac,
                };
            }
            const last = wp[wp.length - 1];
            const f = Math.min(1, Math.max(0, (w - 0.90) / 0.10));
            const e = f * f * (3 - 2 * f);
            return {
                x: last.x + (idlePt.x - last.x) * e,
                y: last.y + (idlePt.y - last.y) * e,
                z: last.z + (idlePt.z - last.z) * e,
            };
        };

        // Pre-fill ring buffer backwards along entry or idle curve
        if (scene3d.writeFly > 0.01 && !reduceMotion) {
            for (let i = DRAGON_HIST_MAX - 1; i >= 0; i--) {
                const d = i * 0.04;
                const slot = (DRAGON_HIST_MAX - 1 - i) % DRAGON_HIST_MAX;
                dragon.history[slot].set(7.2 + d * 0.65, 2.2 + Math.sin(d) * 0.4, 1.0);
                dragon.writeIdx = slot;
            }
        } else {
            for (let i = DRAGON_HIST_MAX - 1; i >= 0; i--) {
                const pt = figureEightAt(-i * 0.035);
                const slot = (DRAGON_HIST_MAX - 1 - i) % DRAGON_HIST_MAX;
                dragon.history[slot].set(pt.x, pt.y, pt.z);
                dragon.writeIdx = slot;
            }
        }
        dragon.histLen = DRAGON_HIST_MAX;
        dragon.head.copy(dragon.history[dragon.writeIdx]);
        dragon.prevHead.copy(dragon.head);
        dragon.target.copy(dragon.head);
        dragon.filtTarget.copy(dragon.head);
        resampleDragonSpine(baseDragonLen());

        // Phase 12: Section-based waypoint journey + scroll-up turn-around + velocity stretch
        let journeyWaypoints = [];
        let projectsRange = null;
        let processRange = null;
        let heroEndY = window.innerHeight * 0.7;
        const textColBounds = new THREE.Vector2(0.32, 0.78);

        const buildWaypoints = () => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const sy = window.scrollY;
            const fovRad = (45 * Math.PI) / 180;
            const wH = 2 * Math.tan(fovRad * 0.5) * 9;
            const wW = wH * (vw / vh);
            const xScale = Math.min(1.05, camera.aspect / 1.7);
            const pxToX = (px) => (px / vw - 0.5) * wW;
            const docTopOf = (el) => (el ? el.getBoundingClientRect().top + sy : 0);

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

            const homeEl = document.getElementById('home');
            heroEndY = homeEl ? homeEl.offsetHeight * 0.65 : vh * 0.65;
            const aboutEl = document.getElementById('about');
            const aboutTitle = aboutEl?.querySelector('.section-title');
            const servicesEl = document.getElementById('services');
            const expEl = document.getElementById('experience');
            const timelineEl = document.getElementById('timeline');
            const skillsEl = document.getElementById('skills');
            const sphereWrap = document.getElementById('skillSphereWrap');
            const projectsEl = document.getElementById('projects');
            const processEl = document.getElementById('process');
            const contactEl = document.getElementById('contact');

            const wps = [];
            const pushWp = (y, x, vy, z) => wps.push({ y: Math.max(0, y), x, vy, z });

            pushWp(0, 3.15 * xScale, -0.15, 0);
            pushWp(heroEndY * 0.7, 3.2 * xScale, 0.35, 0.4);

            if (aboutEl) {
                const ay = docTopOf(aboutEl) - vh * 0.35;
                const ah = Math.max(vh * 0.7, aboutEl.offsetHeight);
                const tr = aboutTitle?.getBoundingClientRect();
                const tx = tr ? pxToX(tr.left + tr.width * 0.5) : -3.2 * xScale;
                pushWp(ay, tx + 1.5, 0.9, 0.6);
                pushWp(ay + ah * 0.35, tx - 1.3, 0.2, -0.8);
                pushWp(ay + ah * 0.7, tx + 1.4, -0.7, 0.5);
            }

            if (servicesEl) {
                const syTop = docTopOf(servicesEl) - vh * 0.3;
                const sh = Math.max(vh * 0.9, servicesEl.offsetHeight);
                pushWp(syTop + sh * 0.15, 3.8 * xScale, 0.8, 0.3);
                pushWp(syTop + sh * 0.50, -3.7 * xScale, 0.0, -0.4);
                pushWp(syTop + sh * 0.85, 3.8 * xScale, -0.8, 0.3);
            }

            if (expEl) {
                const eyTop = docTopOf(expEl) - vh * 0.3;
                const eh = Math.max(vh * 0.8, expEl.offsetHeight);
                const tlr = timelineEl?.getBoundingClientRect();
                const lx = tlr ? pxToX(tlr.left + 8) : -1.5 * xScale;
                pushWp(eyTop + eh * 0.15, lx, 1.3, 0.2);
                pushWp(eyTop + eh * 0.55, lx + 0.35, 0.0, 0.4);
                pushWp(eyTop + eh * 0.90, lx, -1.2, 0.1);
            }

            if (skillsEl) {
                const sky = docTopOf(skillsEl) - vh * 0.3;
                const skh = Math.max(vh * 0.8, skillsEl.offsetHeight);
                const sr = sphereWrap?.getBoundingClientRect();
                const sx = sr && sr.width > 40 ? pxToX(sr.left + sr.width * 0.5) : -2.6 * xScale;
                pushWp(sky + skh * 0.15, sx + 2.1, 1.0, 0.9);
                pushWp(sky + skh * 0.48, sx - 2.1, -0.1, -0.9);
                pushWp(sky + skh * 0.82, sx + 1.9, -1.0, 0.8);
            }

            projectsRange = null;
            if (projectsEl) {
                const stP = ScrollTrigger.getAll().find((s) => s.trigger === projectsEl && s.pin);
                const pStart = stP ? stP.start : docTopOf(projectsEl);
                const pEnd = stP ? stP.end : pStart + vh * 1.4;
                projectsRange = { start: pStart, end: pEnd };
                pushWp(pStart, 4.0 * xScale, 1.9, 0.3);
                pushWp((pStart + pEnd) * 0.5, 0, -2.0, -0.4);
                pushWp(pEnd, -4.0 * xScale, 1.7, 0.3);
            }

            processRange = null;
            if (processEl) {
                const stProc = ScrollTrigger.getAll().find((s) => s.trigger === processEl && s.pin);
                const prStart = stProc ? stProc.start : docTopOf(processEl);
                const prEnd = stProc ? stProc.end : prStart + vh * 1.5;
                processRange = { start: prStart, end: prEnd };
                pushWp(prStart, 3.6 * xScale, 0.4, 0.9);
                pushWp((prStart + prEnd) * 0.5, -3.6 * xScale, -0.6, -0.9);
                pushWp(prEnd, 3.2 * xScale, 0.5, 0.6);
            }

            if (contactEl) {
                const cy = docTopOf(contactEl) - vh * 0.35;
                const xFactor = Math.min(1, camera.aspect / 1.6);
                pushWp(cy, 2.3 * xFactor, 0.2, 0.3);
                pushWp(cy + vh * 0.7, 2.3 * xFactor, 0.0, 0.0);
            }

            wps.sort((a, b) => a.y - b.y);
            journeyWaypoints = wps;
        };
        scene3d.buildWaypoints = buildWaypoints;
        if (window.scrollY > 20) buildWaypoints();

        const evalJourneyAt = (sy, t) => {
            const xScale = Math.min(1.05, camera.aspect / 1.7);
            // Mobile (< 1024px) / perf-low: right-edge lane only (no waypoint weaving)
            if (isCompactMode()) {
                const laneX = camera.aspect < 1 ? 1.05 : 3.65 * xScale;
                return {
                    x: laneX + Math.sin(t * 0.75) * 0.22,
                    y: (camera.aspect < 1 ? 0.5 : 0) + Math.sin(t * 1.05) * 1.15,
                    z: Math.cos(t * 0.65) * 0.45,
                };
            }
            if (projectsRange && sy >= projectsRange.start && sy <= projectsRange.end) {
                const p = (sy - projectsRange.start) / Math.max(1, projectsRange.end - projectsRange.start);
                return {
                    x: (1 - 2 * p) * 4.1 * xScale + Math.sin(t * 0.8) * 0.2,
                    y: (p < 0.5 ? 1.85 : -1.85) * Math.cos(p * Math.PI * 2) * 0.7 + Math.sin(p * Math.PI * 3) * 0.9,
                    z: Math.sin(p * Math.PI * 2) * 0.6,
                };
            }
            if (processRange && sy >= processRange.start && sy <= processRange.end) {
                const p = (sy - processRange.start) / Math.max(1, processRange.end - processRange.start);
                const ang = p * Math.PI * 2;
                return {
                    x: Math.cos(ang) * 3.7 * xScale,
                    y: Math.sin(ang) * 1.75,
                    z: Math.sin(ang) * 1.1,
                };
            }
            const wps = journeyWaypoints;
            if (wps.length < 2) return figureEightAt(t);
            let i = 0;
            while (i < wps.length - 2 && sy > wps[i + 1].y) i++;
            const p0 = wps[Math.max(0, i - 1)];
            const p1 = wps[i];
            const p2 = wps[Math.min(wps.length - 1, i + 1)];
            const p3 = wps[Math.min(wps.length - 1, i + 2)];
            const span = Math.max(1, p2.y - p1.y);
            const u = Math.max(0, Math.min(1, (sy - p1.y) / span));
            const u2 = u * u;
            const u3 = u2 * u;
            const cr = (a, b, c, d) => 0.5 * (
                (2 * b) +
                (-a + c) * u +
                (2 * a - 5 * b + 4 * c - d) * u2 +
                (-a + 3 * b - 3 * c + d) * u3
            );
            return {
                x: cr(p0.x, p1.x, p2.x, p3.x) + Math.sin(t * 0.9) * 0.22,
                y: cr(p0.vy, p1.vy, p2.vy, p3.vy) + Math.cos(t * 1.1) * 0.22,
                z: cr(p0.z, p1.z, p2.z, p3.z),
            };
        };

        let ripplePhase = 0;
        const updateDragon = (t, dt) => {
            const sy = window.scrollY;
            const idleAim = figureEightAt(t);
            const flyMix = scene3d.writeFly;
            const heroEnd = Math.max(200, heroEndY);
            const scrollMix = Math.max(0, Math.min(1, (sy - 40) / Math.max(160, heroEnd * 0.5)));
            const velNorm = Math.min(1, Math.abs(scene3d.velocity) / 45);
            if (scene3d.dash > 0) scene3d.dash = Math.max(0, scene3d.dash - dt * 2.5);
            ripplePhase += dt * (3.0 + velNorm * 5.0 + scene3d.dash * 4.0);

            if (flyMix > 0.01) {
                const flyAim = dragonWriteAt(scene3d.write, idleAim);
                dragon.target.set(
                    idleAim.x + (flyAim.x - idleAim.x) * flyMix,
                    idleAim.y + (flyAim.y - idleAim.y) * flyMix,
                    idleAim.z + (flyAim.z - idleAim.z) * flyMix
                );
            } else if (scrollMix > 0.01) {
                const jAim = evalJourneyAt(sy, t);
                dragon.target.set(
                    idleAim.x + (jAim.x - idleAim.x) * scrollMix,
                    idleAim.y + (jAim.y - idleAim.y) * scrollMix,
                    idleAim.z + (jAim.z - idleAim.z) * scrollMix
                );
            } else {
                dragon.target.set(idleAim.x, idleAim.y, idleAim.z);
            }

            smoothDampVec3(dragon.filtTarget, dragon.target, dragon.filtVel, 0.18, dt);
            dragon.prevHead.copy(dragon.head);
            const baseRate = flyMix > 0.25 && scene3d.writeShort < 0.5 ? 18.0 : (5.5 + velNorm * 8.0 + scene3d.dash * 8.0);
            const chase = 1 - Math.exp(-dt * baseRate);
            dragon.head.lerp(dragon.filtTarget, chase);
            const last = dragon.history[dragon.writeIdx];
            if (dragon.head.distanceToSquared(last) >= 0.0004) {
                dragon.writeIdx = (dragon.writeIdx + 1) % DRAGON_HIST_MAX;
                dragon.history[dragon.writeIdx].copy(dragon.head);
                if (dragon.histLen < DRAGON_HIST_MAX) dragon.histLen++;
            } else {
                last.copy(dragon.head);
            }
            const curLen = baseDragonLen() * (1 + 0.4 * velNorm + 0.15 * scene3d.dash);
            resampleDragonSpine(curLen);

            // Smooth look offset toward travel direction + near cursor (max 20 deg = 0.349 rad)
            const dxMove = (dragon.filtTarget.x - dragon.head.x);
            const dyMove = (dragon.filtTarget.y - dragon.head.y);
            const cursorWeight = performance.now() - lastMove < 2200 ? 0.22 : 0.0;
            const rawYaw = Math.atan2(dxMove, 1.4) * 0.28 + pointer.x * cursorWeight;
            const rawPitch = Math.atan2(dyMove, 1.4) * 0.25 - pointer.ty * cursorWeight;
            const maxLook = 0.349;
            const tgtYaw = Math.max(-maxLook, Math.min(maxLook, rawYaw));
            const tgtPitch = Math.max(-maxLook, Math.min(maxLook, rawPitch));
            const lookRate = 1 - Math.exp(-dt * 5.0);
            dragon.lookYaw += (tgtYaw - dragon.lookYaw) * lookRate;
            dragon.lookPitch += (tgtPitch - dragon.lookPitch) * lookRate;

            // Occasional eye blink (every 4-7 s for 120 ms)
            if (t >= dragon.nextBlinkAt) {
                dragon.blinkStart = t;
                dragon.nextBlinkAt = t + 4.0 + rng() * 3.0;
            }
            const blinkElapsed = t - dragon.blinkStart;
            dragon.blinkVal = (blinkElapsed >= 0 && blinkElapsed <= 0.12)
                ? Math.sin((blinkElapsed / 0.12) * Math.PI)
                : 0;
        };

        const uniforms = {
            uTime: { value: 0 },
            uRippleTime: { value: 0 },
            uStage: { value: 0 },
            uIntro: { value: 1 },
            uWrite: { value: 0 },
            uWriteFade: { value: 0 },
            uJourneyMix: { value: 0 },
            uManeFlare: { value: 0 },
            uTextCol: { value: textColBounds },
            uTwist: { value: 0 },
            uSpin: { value: 0 },
            uOpacity: { value: 1 },
            uLightMode: { value: 0 },
            uLegAnim: { value: reduceMotion || root.classList.contains('perf-low') ? 0 : 1 },
            uBlink: { value: 0 },
            uHeadYaw: { value: 0 },
            uHeadPitch: { value: 0 },
            uSpineMax: { value: activeSpineCount - 1 },
            uSpine: { value: dragonSpine },
            uSpineN: { value: dragonSpineN },
            uSize: { value: (small ? 3.4 : 3.0) * dpr },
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
                attribute vec3 aMono;
                attribute vec4 aDragon;
                attribute vec3 aLocal;
                attribute vec3 aNormal;
                attribute float aSize;
                attribute vec3 aName;
                attribute float aNameU;
                attribute vec3 aScatter;
                attribute float aRand;
                attribute float aTone;
                uniform vec3 uC0;
                uniform vec3 uC1;
                uniform vec3 uC2;
                uniform vec3 uMouse;
                uniform float uPush;
                uniform vec3 uShock;
                uniform float uShockT;
                uniform float uTime;
                uniform float uRippleTime;
                uniform float uStage;
                uniform float uIntro;
                uniform float uWrite;
                uniform float uWriteFade;
                uniform float uJourneyMix;
                uniform float uManeFlare;
                uniform vec2 uTextCol;
                uniform float uTwist;
                uniform float uSpin;
                uniform float uSize;
                uniform float uLightMode;
                uniform float uLegAnim;
                uniform float uBlink;
                uniform float uHeadYaw;
                uniform float uHeadPitch;
                uniform float uSpineMax;
                uniform vec3 uSpine[16];
                uniform vec3 uSpineN[16];
                varying vec3 vColor;
                varying float vAlpha;
                varying float vShock;

                vec2 rot(vec2 v, float a) {
                    float c = cos(a);
                    float s = sin(a);
                    return mat2(c, -s, s, c) * v;
                }

                // Constant-index lookup so uSpine/uSpineN work in both WebGL1 & WebGL2 shaders
                vec3 getSpine(int idx) {
                    if (idx <= 0) return uSpine[0];
                    if (idx == 1) return uSpine[1];
                    if (idx == 2) return uSpine[2];
                    if (idx == 3) return uSpine[3];
                    if (idx == 4) return uSpine[4];
                    if (idx == 5) return uSpine[5];
                    if (idx == 6) return uSpine[6];
                    if (idx == 7) return uSpine[7];
                    if (idx == 8) return uSpine[8];
                    if (idx == 9) return uSpine[9];
                    if (idx == 10) return uSpine[10];
                    if (idx == 11) return uSpine[11];
                    if (idx == 12) return uSpine[12];
                    if (idx == 13) return uSpine[13];
                    if (idx == 14) return uSpine[14];
                    return uSpine[15];
                }

                vec3 getSpineN(int idx) {
                    if (idx <= 0) return uSpineN[0];
                    if (idx == 1) return uSpineN[1];
                    if (idx == 2) return uSpineN[2];
                    if (idx == 3) return uSpineN[3];
                    if (idx == 4) return uSpineN[4];
                    if (idx == 5) return uSpineN[5];
                    if (idx == 6) return uSpineN[6];
                    if (idx == 7) return uSpineN[7];
                    if (idx == 8) return uSpineN[8];
                    if (idx == 9) return uSpineN[9];
                    if (idx == 10) return uSpineN[10];
                    if (idx == 11) return uSpineN[11];
                    if (idx == 12) return uSpineN[12];
                    if (idx == 13) return uSpineN[13];
                    if (idx == 14) return uSpineN[14];
                    return uSpineN[15];
                }

                vec3 evalSpineCR(float u, out vec3 outN) {
                    float s = clamp(u, 0.0, 0.9999) * uSpineMax;
                    int maxIdx = int(uSpineMax + 0.5);
                    int i = int(floor(s));
                    float f = fract(s);
                    int i0 = i - 1 < 0 ? 0 : i - 1;
                    int i1 = i;
                    int i2 = i + 1 > maxIdx ? maxIdx : i + 1;
                    int i3 = i + 2 > maxIdx ? maxIdx : i + 2;
                    vec3 p0 = getSpine(i0);
                    vec3 p1 = getSpine(i1);
                    vec3 p2 = getSpine(i2);
                    vec3 p3 = getSpine(i3);
                    float t0 = 0.0;
                    float t1 = max(sqrt(length(p1 - p0)), 0.001);
                    float t2 = t1 + max(sqrt(length(p2 - p1)), 0.001);
                    float t3 = t2 + max(sqrt(length(p3 - p2)), 0.001);
                    float t = mix(t1, t2, f);
                    float d10 = max(t1 - t0, 0.001);
                    float d21 = max(t2 - t1, 0.001);
                    float d32 = max(t3 - t2, 0.001);
                    float d20 = max(t2 - t0, 0.001);
                    float d31 = max(t3 - t1, 0.001);

                    vec3 A1 = (t1 - t) / d10 * p0 + (t - t0) / d10 * p1;
                    vec3 A2 = (t2 - t) / d21 * p1 + (t - t1) / d21 * p2;
                    vec3 A3 = (t3 - t) / d32 * p2 + (t - t2) / d32 * p3;
                    vec3 B1 = (t2 - t) / d20 * A1 + (t - t0) / d20 * A2;
                    vec3 B2 = (t3 - t) / d31 * A2 + (t - t1) / d31 * A3;

                    vec3 n0 = getSpineN(i0);
                    vec3 n1 = getSpineN(i1);
                    vec3 n2 = getSpineN(i2);
                    vec3 n3 = getSpineN(i3);
                    vec3 NA1 = (t1 - t) / d10 * n0 + (t - t0) / d10 * n1;
                    vec3 NA2 = (t2 - t) / d21 * n1 + (t - t1) / d21 * n2;
                    vec3 NA3 = (t3 - t) / d32 * n2 + (t - t2) / d32 * n3;
                    vec3 NB1 = (t2 - t) / d20 * NA1 + (t - t0) / d20 * NA2;
                    vec3 NB2 = (t3 - t) / d31 * NA2 + (t - t1) / d31 * NA3;
                    outN = (t2 - t) / d21 * NB1 + (t - t1) / d21 * NB2;
                    return (t2 - t) / d21 * B1 + (t - t1) / d21 * B2;
                }

                float dragonRadius(float u) {
                    float bell = 0.20 + 0.17 * sin(clamp((u - 0.04) / 0.96, 0.0, 1.0) * 3.14159);
                    float taper = 1.0 - 0.88 * pow(smoothstep(0.35, 1.0, u), 1.45);
                    float neck = mix(0.28, 0.21, smoothstep(0.0, 0.07, u));
                    float baseR = u < 0.07 ? neck : mix(0.21, bell * taper + 0.04, smoothstep(0.07, 0.22, u));
                    float shoulder = 0.045 * exp(-pow((u - 0.22) / 0.055, 2.0));
                    float hip = 0.035 * exp(-pow((u - 0.60) / 0.055, 2.0));
                    return max(0.025, baseR + shoulder + hip);
                }

                vec3 dragonPos(out vec3 outNormal, out float outAng) {
                    float u = aDragon.x;
                    float ang = aDragon.y + sin(u * 18.0 - uRippleTime) * 0.04;
                    outAng = ang;
                    float rf = aDragon.z;
                    float part = aDragon.w;

                    vec3 rawN;
                    vec3 dummyN;
                    vec3 center = evalSpineCR(u, rawN);
                    vec3 pFwd = evalSpineCR(min(u + 0.006, 1.0), dummyN);
                    vec3 pBck = evalSpineCR(max(u - 0.006, 0.0), dummyN);
                    vec3 T = normalize(pFwd - pBck + vec3(0.0001, 0.0, 0.0));
                    vec3 N = normalize(rawN - T * dot(rawN, T) + vec3(0.0, 0.0001, 0.0));
                    vec3 B = normalize(cross(T, N));
                    // Travelling mid-body wave undulation (amplitude 0.12 mid-body, 0 at head)
                    float waveEnv = sin(clamp((u - 0.06) / 0.94, 0.0, 1.0) * 3.14159);
                    float bodyWave = sin(u * 16.0 - uTime * 3.2) * 0.12 * waveEnv * uLegAnim;
                    if (part < 1.5 || part > 2.5) center += B * bodyWave;
                    float r = dragonRadius(u);
                    // Chest breathing (+/- 1.5% scale)
                    r *= 1.0 + 0.015 * sin(uTime * 1.45) * exp(-pow((u - 0.24) / 0.16, 2.0)) * uLegAnim;

                    if (part < 0.5) {
                        float yEll = cos(ang) < 0.0 ? 0.80 : 1.15;
                        outNormal = normalize(N * cos(ang) * 1.15 + B * sin(ang));
                        return center + (B * sin(ang) + N * (cos(ang) * yEll)) * (r * rf);
                    }
                    if (part < 1.5) {
                        // Continuous dorsal fin membrane w/ tailward ripple
                        outNormal = N;
                        float h = r * (0.95 + 0.55 * rf);
                        float finWave = sin(u * 22.0 - uRippleTime * 1.4) * 0.075 * aLocal.x * uLegAnim;
                        return center + N * h + B * (aLocal.y + finWave);
                    }
                    if (part < 2.5) {
                        // Smooth head look offset (<= 20 deg toward travel + cursor) + eye blink to 0.1 height
                        float cy = cos(uHeadYaw);
                        float sy = sin(uHeadYaw);
                        vec3 fwdY = normalize((-T) * cy + B * sy);
                        vec3 rightY = normalize(-(-T) * sy + B * cy);
                        float cp = cos(uHeadPitch);
                        float sp = sin(uHeadPitch);
                        vec3 fwdP = normalize(fwdY * cp + N * sp);
                        vec3 upP = normalize(-fwdY * sp + N * cp);

                        vec3 hLoc = aLocal;
                        if (rf > 1.5) hLoc.z = 0.132 + (hLoc.z - 0.132) * mix(1.0, 0.1, uBlink);
                        outNormal = normalize(fwdP * aNormal.x + rightY * aNormal.y + upP * aNormal.z);
                        bool isHair = rf >= 0.0 && rf <= 1.2;
                        float flare = isHair ? uManeFlare * 0.24 : 0.0;
                        float sway = isHair ? sin(uTime * 3.4 - rf * 4.5 + ang) * 0.06 * rf * uLegAnim * (1.0 + uManeFlare * 0.9) : 0.0;
                        return center + fwdP * hLoc.x + rightY * (hLoc.y * (1.0 + flare) + sway) + upP * (hLoc.z * (1.0 + flare));
                    }
                    if (part < 3.5) {
                        // SDF leg attached to shoulder with diagonal gait rotation + elbow flex & elbow flame tuft
                        vec3 hip = center + B * (ang * r * 0.85) - N * (r * 0.15);
                        if (rf >= 0.0) {
                            outNormal = normalize((-T) * aNormal.x + B * aNormal.y + N * aNormal.z);
                            float fSway = sin(uTime * 4.2 - rf * 4.5 + ang) * 0.05 * rf * uLegAnim;
                            return hip + (-T) * aLocal.x + B * (aLocal.y + fSway) + N * aLocal.z;
                        }
                        float phase = (u > 0.4 ? 3.14159 : 0.0) + (ang < 0.0 ? 3.14159 : 0.0);
                        float swing = sin(uTime * 2.8 + phase) * 0.34 * uLegAnim;
                        float cS = cos(swing);
                        float sS = sin(swing);
                        float lx = aLocal.x * cS - aLocal.z * sS;
                        float lz = aLocal.x * sS + aLocal.z * cS;
                        if (aLocal.z < -0.22) {
                            float bend = cos(uTime * 2.8 + phase) * 0.18 * uLegAnim;
                            lx += (aLocal.z + 0.22) * bend;
                        }
                        float nxRot = aNormal.x * cS - aNormal.z * sS;
                        float nzRot = aNormal.x * sS + aNormal.z * cS;
                        outNormal = normalize((-T) * nxRot + B * aNormal.y + N * nzRot);
                        return hip + (-T) * lx + B * aLocal.y + N * lz;
                    }
                    if (part < 4.5) {
                        outNormal = N;
                        float cy = cos(uHeadYaw);
                        float sy = sin(uHeadYaw);
                        vec3 fwdY = normalize((-T) * cy + B * sy);
                        vec3 rightY = normalize(-(-T) * sy + B * cy);
                        float cp = cos(uHeadPitch);
                        float sp = sin(uHeadPitch);
                        vec3 fwdP = normalize(fwdY * cp + N * sp);
                        vec3 upP = normalize(-fwdY * sp + N * cp);
                        vec3 rootPt = center + fwdP * aLocal.x + rightY * aLocal.y + upP * aLocal.z;
                        float s = rf;
                        float side = ang;
                        float lagLat = sin(s * 5.2 - uTime * 3.5) * 0.22 * s * uLegAnim;
                        float lagUp = cos(s * 4.2 - uTime * 3.0) * 0.14 * s * uLegAnim;
                        return rootPt + T * (s * 1.6) + B * (side * 0.42 * pow(s, 0.75) + lagLat) + N * (0.11 * sin(s * 3.14159) + lagUp);
                    }
                    // Tail flame + ventral fin
                    outNormal = N;
                    if (abs(ang - 1.0) < 0.01 && u < 0.985) {
                        float vWave = sin(u * 24.0 - uRippleTime * 1.4) * 0.05 * uLegAnim;
                        return center + N * (-r * 0.9 + aLocal.z) + B * (aLocal.y + vWave);
                    }
                    float flutter = sin(uTime * 4.2 - rf * 5.0 + ang * 2.0) * 0.08 * rf * uLegAnim;
                    return center + T * aLocal.x + B * (aLocal.y + flutter) + N * aLocal.z;
                }

                void main() {
                    // Stage 0: procedural Eastern serpent dragon (+ intro writing targets)
                    vec3 dNorm;
                    float dAng;
                    vec3 dp = dragonPos(dNorm, dAng);
                    if (aNameU >= 0.0 && uWriteFade > 0.001) {
                        float rel = clamp((uWrite - aNameU) / 0.11, 0.0, 1.0);
                        float tM = rel - 1.0;
                        float sBack = 1.70158;
                        float easeRel = rel <= 0.0 ? 0.0 : 1.0 + (sBack + 1.0) * (tM * tM * tM) + sBack * (tM * tM);
                        vec3 np = aName;
                        np.z += sin(uTime * 1.6 + aRand * 18.0) * 0.03;
                        dp = mix(dp, np, clamp(easeRel, 0.0, 1.2) * uWriteFade);
                    }

                    // Stage 1: Contact "BP" monogram
                    vec3 mp = aMono;
                    mp.z += sin(uTime * 1.4 + aRand * 20.0) * 0.06;

                    float monoW = smoothstep(0.0, 1.0, clamp(uStage * 1.35 - aRand * 0.35, 0.0, 1.0));
                    vec3 p = mix(dp, mp, monoW);

                    p = mix(p, aScatter, uIntro * (0.6 + aRand * 0.4));

                    // Cursor pushes particles away
                    vec3 away = p - uMouse;
                    float near = smoothstep(1.9, 0.0, length(away.xy));
                    p += normalize(away + vec3(0.0001)) * near * uPush * 1.1;

                    // Click shockwave
                    float age = uTime - uShockT;
                    vec2 fromShock = p.xy - uShock.xy;
                    float dist = length(fromShock);
                    float wave = age > 0.0 ? exp(-pow((dist - age * 5.5) * 1.5, 2.0)) * exp(-age * 1.4) : 0.0;
                    p.xy += normalize(fromShock + vec2(0.0001)) * wave * 0.9;
                    p.z += wave * 0.6;
                    vShock = wave;

                    p.xz = rot(p.xz, uTwist * (p.y * 0.15) * monoW);

                    vec4 mv = modelViewMatrix * vec4(p, 1.0);
                    gl_Position = projectionMatrix * mv;
                    bool isEye = (abs(aDragon.w - 2.0) < 0.25) && (aDragon.z > 1.5) && (uStage < 0.5);
                    bool isManeFlare = (abs(aDragon.w - 2.0) < 0.25) && (aDragon.z >= 0.0 && aDragon.z <= 1.2);
                    bool isFin = (abs(aDragon.w - 1.0) < 0.25);
                    float flareBoost = isManeFlare ? (1.0 + uManeFlare * 0.55) : 1.0;
                    float ptScale = mix(1.0, 1.18, uLightMode) * flareBoost;
                    float randSz = 0.55 + aRand * 0.9;
                    float writeBlend = (aNameU >= 0.0) ? clamp(uWriteFade, 0.0, 1.0) : 0.0;
                    float szFactor = mix(aSize, randSz, max(monoW, writeBlend));
                    gl_PointSize = min(uSize * ptScale * szFactor * (9.0 / -mv.z), uSize * 5.0);

                    vColor = aTone < 0.5 ? uC0 : (aTone < 1.5 ? uC1 : uC2);
                    float backFade = 1.0;
                    if (monoW < 0.99) {
                        vec3 viewDir = normalize(cameraPosition - p);
                        vec3 keyLight = normalize(vec3(-0.6, 0.75, 0.55));
                        float lit = isEye ? 1.35 : (0.35 + 0.65 * max(dot(dNorm, keyLight), 0.0));
                        float rim = pow(1.0 - clamp(abs(dot(dNorm, viewDir)), 0.0, 1.0), 2.2) * 0.6;
                        vec3 shadeCol = vColor;
                        if (aDragon.w < 0.5) {
                            // Scale diamond pattern + smooth belly plates (70 deg arc, 15 deg blend)
                            float sRow = floor(aDragon.x * 140.0);
                            float sCol = aDragon.y * (9.0 / 6.2831853) + 0.5 * mod(sRow, 2.0);
                            vec2 sc = vec2(fract(aDragon.x * 140.0) - 0.5, fract(sCol) - 0.5);
                            float scaleBr = 0.75 + 0.25 * smoothstep(0.65, 0.12, length(sc));
                            float bellyArc = smoothstep(0.643, 0.819, -cos(dAng));
                            float plateBand = smoothstep(0.0, 0.14, fract(aDragon.x * 60.0)) * smoothstep(1.0, 0.86, fract(aDragon.x * 60.0));
                            vec3 bellyCol = mix(uC0, uC1, 0.35) * mix(0.62, 1.0, plateBand);
                            vec3 bodyBase = mix(uC1, uC2, 0.24) * scaleBr;
                            shadeCol = mix(bodyBase, bellyCol, bellyArc);
                        }
                        shadeCol = isEye ? uC0 * 1.25 : (shadeCol * lit + uC0 * rim);
                        vColor = mix(shadeCol, vColor, monoW);
                        if (dot(dNorm, viewDir) < 0.0 && !isEye) {
                            backFade = mix(0.55, 1.0, monoW);
                        }
                    }
                    if (isManeFlare && uManeFlare > 0.01) vColor = mix(vColor, uC0, uManeFlare * 0.7);
                    vColor = mix(vColor, uC0, clamp(vShock * 1.6, 0.0, 1.0));
                    float baseA = isEye ? 1.0 : (isFin ? 0.8 : (0.55 + 0.45 * (0.5 + 0.5 * sin(uTime * 1.5 + aRand * 40.0)))) + vShock * 0.8;
                    vAlpha = baseA * backFade * (isManeFlare ? 1.0 + uManeFlare * 0.45 : 1.0) * mix(1.0, 1.2, uLightMode);

                    // Readability: dim particles over main text column during scroll journey
                    float screenX = (gl_Position.x / max(gl_Position.w, 0.001)) * 0.5 + 0.5;
                    float inTextCol = step(uTextCol.x, screenX) * step(screenX, uTextCol.y);
                    float dimFactor = mix(1.0, 0.35, inTextCol * uJourneyMix * (1.0 - smoothstep(0.35, 0.85, uStage)));
                    vAlpha *= dimFactor;
                }
            `,
            fragmentShader: /* glsl */`
                uniform float uOpacity;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    float d = length(gl_PointCoord - 0.5);
                    float a = smoothstep(0.5, 0.0, d);
                    gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
                }
            `,
        });

        const points = new THREE.Points(geometry, material);
        const group = new THREE.Group();
        group.add(points);
        scene.add(group);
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
                    0.58,
                    0.42,
                    0.22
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
            buildIdleCurves();
            buildWaypoints();
            if (reduceMotion) render(0);
        }
        window.addEventListener('resize', resize);

        let spin = 0;
        let lastT = 0;
        let animTime = 0;
        function render(time) {
            const rawT = time * 0.001;
            const dt = lastT === 0 ? 0 : Math.min(1 / 30, Math.max(0, rawT - lastT));
            lastT = rawT;
            animTime += dt;
            const t = animTime;

            pointer.x += (pointer.tx - pointer.x) * 0.05;
            pointer.y += (pointer.ty - pointer.y) * 0.05;
            tilt.x += (tilt.tx - tilt.x) * 0.06;
            tilt.y += (tilt.ty - tilt.y) * 0.06;

            const stage = scene3d.stage;
            uniforms.uLegAnim.value = (!reduceMotion && !root.classList.contains('perf-low') && !governorLegsOff) ? 1 : 0;
            if (!reduceMotion && dt > 0) updateDragon(t, dt);
            uniforms.uBlink.value = reduceMotion ? 0 : dragon.blinkVal;
            uniforms.uHeadYaw.value = reduceMotion ? 0 : dragon.lookYaw;
            uniforms.uHeadPitch.value = reduceMotion ? 0 : dragon.lookPitch;
            uniforms.uTime.value = t;
            uniforms.uRippleTime.value = ripplePhase;
            uniforms.uStage.value = stage;
            uniforms.uIntro.value = scene3d.intro;
            uniforms.uWrite.value = scene3d.write;
            uniforms.uWriteFade.value = scene3d.writeFade;
            uniforms.uManeFlare.value = scene3d.dash;
            const sy = window.scrollY;
            const heroEnd = Math.max(200, heroEndY);
            uniforms.uJourneyMix.value = Math.max(0, Math.min(1, (sy - 40) / Math.max(160, heroEnd * 0.5)));
            const twistTarget = Math.max(-1.5, Math.min(1.5, scene3d.velocity * 0.04));
            uniforms.uTwist.value += (twistTarget - uniforms.uTwist.value) * 0.08;
            scene3d.velocity *= 0.92;

            uniforms.uOpacity.value = 1;

            const aspect = camera.aspect;
            const narrow = aspect < 1;
            const stageMix = Math.min(1, stage);
            const xFactor = Math.min(1, aspect / 1.6);
            group.position.x = scene3d.x * xFactor * stageMix;
            group.position.y = scene3d.y * stageMix + (narrow ? 2.8 * stageMix : 0);
            group.scale.setScalar((1 - stageMix) + stageMix * scene3d.scale * (narrow ? 0.72 : 1));

            spin += dt * 0.12;
            uniforms.uSpin.value = spin;
            group.rotation.x = scene3d.rotX + (pointer.y * 0.12 + tilt.y * 0.25) * stageMix;
            group.rotation.y = (pointer.x * 0.3 + tilt.x * 0.45) * stageMix;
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
        if (reduceMotion) {
            const syncReduceFade = () => {
                const hh = document.getElementById('home')?.offsetHeight || window.innerHeight;
                const a = Math.max(0, Math.min(1, 1 - window.scrollY / (hh * 0.75)));
                canvas.style.opacity = a.toFixed(3);
                canvas.style.visibility = a <= 0.01 ? 'hidden' : 'visible';
            };
            window.addEventListener('scroll', syncReduceFade, { passive: true });
            syncReduceFade();
            return;
        }
        // FPS governor: (1) hair/fin/leg anim off -> (2) 12 spine pts -> (3) drawRange -30% -> (4) drop composer -> (5) halve DPR + perf-low
        let frames = 0;
        let slowTime = 0;
        let level = 0;
        let prev = performance.now();
        let canvasVisible = true;
        let loopActive = false;
        let rafId = 0;

        const tick = () => {
            if (document.hidden || !canvasVisible) return;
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
                if ((severe || avg > 22) && level < 5) {
                    level++;
                    if (level === 1) {
                        governorLegsOff = true;
                        uniforms.uLegAnim.value = 0;
                    } else if (level === 2) {
                        activeSpineCount = 12;
                        uniforms.uSpineMax.value = 11;
                        resampleDragonSpine(baseDragonLen());
                    } else if (level === 3) {
                        geometry.setDrawRange(0, Math.floor(COUNT * 0.7));
                    } else if (level === 4) {
                        dropComposer = true;
                    } else if (level >= 5) {
                        activeDpr = Math.max(1, activeDpr * 0.5);
                        renderer.setPixelRatio(activeDpr);
                        renderer.setSize(window.innerWidth, window.innerHeight, false);
                        uniforms.uSize.value = (small ? 3.4 : 3.0) * activeDpr;
                        root.classList.add('perf-low');
                    }
                }
                frames = 0;
                slowTime = 0;
            }
        };

        const loop = () => {
            tick();
            if (loopActive) rafId = requestAnimationFrame(loop);
        };
        const syncLoop = () => {
            const shouldRun = !document.hidden && canvasVisible;
            if (shouldRun === loopActive) return;
            loopActive = shouldRun;
            if (shouldRun) {
                const now = performance.now();
                prev = now;
                lastT = now * 0.001;
                dragon.filtVel.set(0, 0, 0);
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
        // Phase 22: Morphing creature shape library (SVG silhouettes + solar system + BP -> RGBA32F DataTextures)
        const SHAPE_TEX_W = 256;
        const SHAPE_COUNT = lowEnd ? 4000 : (isMobile ? 7000 : 20000);
        const SHAPE_ROWS_PER = Math.ceil(SHAPE_COUNT / SHAPE_TEX_W);
        const SHAPE_URLS = [
            '/public/shapes/dragon.svg',
            '/public/shapes/lion.svg',
            '/public/shapes/eagle.svg',
            '/public/shapes/butterfly.svg',
        ];

        const DT_MAX_PX = 512 * 512;
        const dtDist = new Int32Array(DT_MAX_PX);
        const dtEdgeIdx = new Int32Array(DT_MAX_PX);
        const dtIntIdx = new Int32Array(DT_MAX_PX);
        const dtMask512 = new Uint8Array(DT_MAX_PX);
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
            const nEdge = edgeCount ? Math.round(count * 0.28) : 0;
            const nInt = count - nEdge;

            // Stratified scanline sampling over interior pixels (72%, O(nInt), zero GC)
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
                const px = pxInt + (shapeRng() - 0.5) * (isEdge ? 0.55 : 0.72);
                const py = pyInt + (shapeRng() - 0.5) * (isEdge ? 0.55 : 0.72);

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

                pos[i4] = (px - cx) * invSpan;
                pos[i4 + 1] = -(py - cy) * invSpan;
                pos[i4 + 2] = sign * hDepth;
                pos[i4 + 3] = isEdge ? 0 : (sign < 0 || dNorm > 0.65 ? 2 : 1);

                norm[i4] = nx;
                norm[i4 + 1] = ny;
                norm[i4 + 2] = nz;
                norm[i4 + 3] = 0;
            }
            return { pos, norm };
        };

        const shapeCanvas = document.createElement('canvas');
        shapeCanvas.width = 512;
        shapeCanvas.height = 512;
        const shapeCtx = shapeCanvas.getContext('2d', { willReadFrequently: true });

        const buildShape = (svgText, count, shapeRng) => {
            const pathMatches = svgText.match(/\bd="([^"]+)"/g);
            if (!pathMatches || !shapeCtx) throw new Error('No SVG paths');
            shapeCtx.clearRect(0, 0, 512, 512);
            shapeCtx.fillStyle = '#fff';
            for (let i = 0; i < pathMatches.length; i++) {
                shapeCtx.fill(new Path2D(pathMatches[i].slice(3, -1)));
            }
            const img = shapeCtx.getImageData(0, 0, 512, 512).data;
            for (let i = 0; i < DT_MAX_PX; i++) {
                dtMask512[i] = img[i * 4 + 3] > 96 ? 1 : 0;
            }
            return sampleAndInflateMask(dtMask512, 512, 512, count, shapeRng, 0.30);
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

            const nSun = Math.round(count * 0.24);
            const nPlanetsTotal = Math.round(count * 0.36);
            const nRing = Math.round(count * 0.09);
            const nOrbitDust = Math.round(count * 0.16);
            const nBelt = count - nSun - nPlanetsTotal - nRing - nOrbitDust;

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
                const a = (i / nRing) * Math.PI * 2 + (shapeRng() - 0.5) * 0.08;
                const rr = 0.11 + shapeRng() * 0.075;
                const lx = Math.cos(a) * rr;
                const lz0 = Math.sin(a) * rr;
                const ly = -lz0 * srT;
                const lz = lz0 * crT;
                const tp = toTilted(rox + lx, ly, roz + lz);
                writePt(cursor++, tp[0], tp[1], tp[2], 0, 1, 0, 0, 5, ringPh);
            }

            // 4) Orbit-path dust ellipses (12 deg tilt)
            for (let i = 0; i < nOrbitDust && cursor < count; i++) {
                const p = i % 6;
                const orbR = orbitRadii[p] + (shapeRng() - 0.5) * 0.008;
                const a = (Math.floor(i / 6) / Math.max(1, Math.floor(nOrbitDust / 6))) * Math.PI * 2 + (shapeRng() - 0.5) * 0.03;
                const tp = toTilted(Math.cos(a) * orbR, (shapeRng() - 0.5) * 0.006, Math.sin(a) * orbR);
                writePt(cursor++, tp[0], tp[1], tp[2], 0, 0.85, 0.5, 2, p + 1, a);
            }

            // 5) Asteroid belt between planets 4 (0.72) and 5 (0.93)
            for (let i = 0; cursor < count; i++) {
                const a = shapeRng() * Math.PI * 2;
                const r = 0.785 + shapeRng() * 0.075;
                const y = (shapeRng() - 0.5) * 0.035;
                const tp = toTilted(Math.cos(a) * r, y, Math.sin(a) * r);
                writePt(cursor++, tp[0], tp[1], tp[2], Math.cos(a), 0.4, Math.sin(a), i % 3 === 0 ? 1 : 2, 7, a);
            }
            return { pos, norm };
        };

        const buildBP = (count, shapeRng) => {
            if (!monoMask || !monoHits.length) fillMono();
            return sampleAndInflateMask(monoMask, monoW, monoH, count, shapeRng, 0.24);
        };

        const packShapeLibrary = (shapes, count) => {
            const rowsPer = Math.ceil(count / SHAPE_TEX_W);
            const totalRows = rowsPer * shapes.length;
            const stride = SHAPE_TEX_W * rowsPer * 4;
            const posData = new Float32Array(SHAPE_TEX_W * totalRows * 4);
            const normData = new Float32Array(SHAPE_TEX_W * totalRows * 4);
            for (let s = 0; s < shapes.length; s++) {
                const dst = s * stride;
                posData.set(shapes[s].pos, dst);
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
                normData,
                posTex: makeTex(posData),
                normTex: makeTex(normData),
            };
        };

        const buildShapeLibrary = async () => {
            const tFetch = performance.now();
            try {
                const svgTexts = await Promise.all(SHAPE_URLS.map(async (url) => {
                    const res = await fetch(url);
                    if (!res.ok) throw new Error(`SVG fetch failed (${res.status}): ${url}`);
                    return res.text();
                }));
                const tBuild = performance.now();
                const svgShapes = svgTexts.map((txt, idx) => buildShape(txt, SHAPE_COUNT, mulberry32(20261222 + idx * 101)));
                const solarShape = buildSolarSystem(SHAPE_COUNT, mulberry32(20261222 + 404));
                const bpShape = buildBP(SHAPE_COUNT, mulberry32(20261222 + 505));
                const packed = packShapeLibrary([...svgShapes, solarShape, bpShape], SHAPE_COUNT);
                packed.buildMs = +(performance.now() - tBuild).toFixed(1);
                packed.totalMs = +(performance.now() - tFetch).toFixed(1);
                scene3d.shapeLib = packed;
            } catch (err) {
                scene3d.shapeLibError = String(err);
            }
        };
        const scheduleShapeBuild = () => {
            if ('requestIdleCallback' in window) {
                requestIdleCallback(() => { buildShapeLibrary(); }, { timeout: 600 });
            } else {
                setTimeout(() => { buildShapeLibrary(); }, 80);
            }
        };
        scheduleShapeBuild();

        syncLoop();
        setTimeout(() => initEnhancements(), 120);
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

        // Projects: drag the track sideways (moves the page through the pinned range)
        const viewport = document.querySelector('.projects-viewport');
        const cursor = document.getElementById('cursor');
        const cursorLabel = document.getElementById('cursorLabel');
        if (fine && lenis && viewport && projectsST) {
            viewport.classList.add('is-draggable');
            let drag = null;
            let moved = false;
            viewport.addEventListener('pointerenter', () => { cursorLabel.textContent = 'Drag'; cursor.classList.add('is-label'); });
            viewport.addEventListener('pointerleave', () => cursor.classList.remove('is-label'));
            viewport.addEventListener('pointerdown', (e) => {
                if (e.button !== 0) return;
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
            window.addEventListener('pointerup', () => {
                drag = null;
                viewport.classList.remove('is-dragging');
            });
            viewport.addEventListener('click', (e) => {
                if (moved) {
                    e.preventDefault();
                    e.stopPropagation();
                    moved = false;
                }
            }, true);
        }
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
    setTimeout(() => initScene(), 150);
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
