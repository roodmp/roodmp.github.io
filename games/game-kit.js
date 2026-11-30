/*
 * game-kit.js — small shared helpers for the games in /games.
 *
 *   GameKit.sfx.play(name)      tiny Web Audio synth, no audio files
 *   GameKit.sfx.bindToggle(btn) wires a mute button (state persists)
 *   GameKit.haptic(type)        navigator.vibrate wrapper (no-op on iOS)
 *   GameKit.onViewportChange(cb)
 *        Fires (debounced) when the usable viewport changes size — window
 *        resize, rotation, the iOS URL bar collapsing, or a foldable phone
 *        switching between its outer and inner displays. cb receives
 *        { width, height, landscape, major }. `major` is true when the
 *        change is big enough to be a fold/unfold or rotation, which games
 *        use to auto-pause so nobody loses a life mid-transition.
 *   GameKit.pixelRatio(cap)     devicePixelRatio, clamped (crisp canvases)
 *   GameKit.isPortrait()
 */
(function () {
    'use strict';

    // ---------- Sound ----------
    const MUTE_KEY = 'games_sound_muted';
    let muted = false;
    try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* storage blocked */ }

    let audioCtx = null;
    let master = null;

    function ctx() {
        if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            audioCtx = new AC();
            master = audioCtx.createGain();
            master.gain.value = 0.5;
            master.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }

    // iOS only lets audio start inside a user gesture — warm the context on
    // the first one so the first in-game sound isn't swallowed.
    ['pointerdown', 'touchend', 'keydown'].forEach((type) => {
        window.addEventListener(type, () => { if (!muted) ctx(); }, { once: true, capture: true });
    });

    function tone(o) {
        const ac = ctx();
        if (!ac) return;
        const t = ac.currentTime + (o.delay || 0);
        const dur = o.dur || 0.1;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = o.type || 'square';
        osc.frequency.setValueAtTime(o.freq, t);
        if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
        const vol = o.vol == null ? 0.12 : o.vol;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(vol, t + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + dur + 0.02);
    }

    function noise(o) {
        const ac = ctx();
        if (!ac) return;
        const t = ac.currentTime + (o.delay || 0);
        const dur = o.dur || 0.15;
        const len = Math.max(1, Math.floor(ac.sampleRate * dur));
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = o.cutoff || 1800;
        const gain = ac.createGain();
        gain.gain.value = o.vol == null ? 0.15 : o.vol;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        src.start(t);
    }

    const notes = (base, steps, opts) => steps.forEach((s, i) =>
        tone(Object.assign({ freq: base * Math.pow(2, s / 12), delay: i * (opts.gap || 0.07) }, opts)));

    // Presets. `pitch` lets a caller climb a scale (combos, streaks).
    const PRESETS = {
        click:   () => tone({ freq: 660, dur: 0.04, type: 'triangle', vol: 0.08 }),
        bounce:  () => tone({ freq: 330, dur: 0.05, type: 'triangle', vol: 0.1 }),
        hit:     (p) => tone({ freq: 520 * Math.pow(2, (p || 0) / 12), dur: 0.07, type: 'square', vol: 0.06 }),
        break:   (p) => { tone({ freq: 700 * Math.pow(2, (p || 0) / 12), to: 1100 * Math.pow(2, (p || 0) / 12), dur: 0.08, type: 'square', vol: 0.06 }); noise({ dur: 0.06, vol: 0.05, cutoff: 3000 }); },
        boom:    () => { noise({ dur: 0.35, vol: 0.22, cutoff: 900 }); tone({ freq: 120, to: 40, dur: 0.3, type: 'sine', vol: 0.2 }); },
        powerup: () => notes(523, [0, 4, 7, 12], { dur: 0.09, type: 'triangle', vol: 0.09, gap: 0.06 }),
        coin:    (p) => { const f = 988 * Math.pow(2, (p || 0) / 12); tone({ freq: f, dur: 0.06, type: 'square', vol: 0.05 }); tone({ freq: f * 1.335, dur: 0.12, type: 'square', vol: 0.05, delay: 0.06 }); },
        jump:    () => tone({ freq: 300, to: 620, dur: 0.12, type: 'triangle', vol: 0.08 }),
        land:    () => tone({ freq: 160, to: 90, dur: 0.06, type: 'sine', vol: 0.12 }),
        whoosh:  () => noise({ dur: 0.12, vol: 0.06, cutoff: 2400 }),
        wall:    () => tone({ freq: 220, to: 440, dur: 0.12, type: 'sawtooth', vol: 0.04 }),
        capture: (p) => notes(392 * Math.pow(2, (p || 0) / 12), [0, 7, 12], { dur: 0.1, type: 'triangle', vol: 0.09, gap: 0.05 }),
        lose:    () => { tone({ freq: 330, to: 110, dur: 0.4, type: 'sawtooth', vol: 0.07 }); noise({ dur: 0.2, vol: 0.06, cutoff: 700 }); },
        win:     () => notes(523, [0, 4, 7, 12, 16, 19, 24], { dur: 0.14, type: 'triangle', vol: 0.09, gap: 0.08 }),
        gameover:() => notes(392, [0, -3, -7, -12], { dur: 0.22, type: 'triangle', vol: 0.09, gap: 0.16 }),
        slide:   () => tone({ freq: 240, to: 200, dur: 0.06, type: 'sine', vol: 0.12 }),
        bump:    () => tone({ freq: 110, dur: 0.06, type: 'square', vol: 0.05 }),
        flip:    () => noise({ dur: 0.05, vol: 0.08, cutoff: 5000 }),
    };

    const listeners = new Set();
    const sfx = {
        play(name, pitch) {
            if (muted || !PRESETS[name]) return;
            try { PRESETS[name](pitch); } catch (e) { /* audio is best-effort */ }
        },
        isMuted: () => muted,
        setMuted(value) {
            muted = !!value;
            try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
            if (!muted) ctx();
            listeners.forEach((fn) => fn(muted));
        },
        toggle() { sfx.setMuted(!muted); },
        // Wires a <button> as the mute toggle. The button's icon is swapped
        // between speaker / speaker-off SVGs, and aria-pressed tracks mute.
        bindToggle(btn) {
            if (!btn) return;
            const on = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
            const off = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';
            const render = () => {
                btn.innerHTML = muted ? off : on;
                btn.setAttribute('aria-pressed', String(muted));
                btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
                btn.title = muted ? 'Sound off (M)' : 'Sound on (M)';
            };
            render();
            listeners.add(render);
            btn.addEventListener('click', (e) => { e.stopPropagation(); sfx.toggle(); btn.blur(); });
        },
    };

    // M toggles sound everywhere (ignored while typing in a form field).
    window.addEventListener('keydown', (e) => {
        if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !e.altKey) {
            const tag = (e.target && e.target.tagName) || '';
            if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
            sfx.toggle();
        }
    });

    // ---------- Haptics ----------
    const HAPTICS = { light: 15, medium: 35, heavy: 60, success: [40, 40, 80], error: [80, 50, 80] };
    function haptic(type) {
        if (!('vibrate' in navigator)) return;
        try { navigator.vibrate(HAPTICS[type] || HAPTICS.light); } catch (e) { /* ignore */ }
    }

    // ---------- Viewport / foldables ----------
    function viewportSize() {
        const vv = window.visualViewport;
        // visualViewport shrinks with pinch-zoom; only trust it unzoomed.
        if (vv && Math.abs(vv.scale - 1) < 0.01) {
            return { width: Math.round(vv.width), height: Math.round(vv.height) };
        }
        return { width: window.innerWidth, height: window.innerHeight };
    }

    function isPortrait() {
        const s = viewportSize();
        return s.height > s.width;
    }

    function onViewportChange(cb) {
        let last = viewportSize();
        let timer = null;
        const fire = () => {
            timer = null;
            const now = viewportSize();
            if (now.width === last.width && now.height === last.height) return;
            const areaRatio = (now.width * now.height) / Math.max(1, last.width * last.height);
            const rotated = (now.width > now.height) !== (last.width > last.height);
            // A fold/unfold changes the screen area by roughly 1.7x; a URL bar
            // collapsing changes it by well under 1.2x and shouldn't pause.
            const major = rotated || areaRatio > 1.25 || areaRatio < 0.8 ||
                Math.abs(now.width - last.width) > 80;
            last = now;
            cb({ width: now.width, height: now.height, landscape: now.width > now.height, major });
        };
        const schedule = () => {
            if (timer) clearTimeout(timer);
            // Short debounce: fold animations and rotations emit a burst of
            // resize events; lay out once they settle.
            timer = setTimeout(fire, 120);
        };
        window.addEventListener('resize', schedule);
        window.addEventListener('orientationchange', schedule);
        if (window.visualViewport) window.visualViewport.addEventListener('resize', schedule);
        if (screen.orientation && screen.orientation.addEventListener) {
            screen.orientation.addEventListener('change', schedule);
        }
        return schedule;
    }

    function pixelRatio(cap) {
        return Math.max(1, Math.min(window.devicePixelRatio || 1, cap || 3));
    }

    window.GameKit = { sfx, haptic, onViewportChange, viewportSize, isPortrait, pixelRatio };
})();
