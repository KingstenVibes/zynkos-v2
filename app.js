const island = document.getElementById('dynamic-island');
const diMiniArt = document.getElementById('di-mini-art');
const diTimerPill = document.getElementById('di-timer-pill');
const diLens = document.getElementById('di-lens');
const diMiniEq = document.getElementById('di-mini-eq');

const playSvg = '<svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24"><path d="M8 5v14l11-7z"/></svg>';
const pauseSvg = '<svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';

let isPlaying = false;
let currentTrackIndex = 0;
let notifTimeout = null;
let lastNotifApp = 'messages';
let soundEnabled = localStorage.getItem('zynkos_sound') !== 'false';
let lowPowerMode = false;
let currentBrightness = 100;
let masterVolume = 0.8;
let zynkCloudConnected = true;
let audioCtx = null;
let musicInterval = null;
let trackSeconds = 0;
let systemTimezone = localStorage.getItem('zynkos_tz') || 'auto';
let doNotDisturb = localStorage.getItem('zynkos_dnd') === 'true';
let notifHistory = JSON.parse(localStorage.getItem('zynkos_notifs') || '[]');
let lofiAudioEl = new Audio();
lofiAudioEl.crossOrigin = 'anonymous';
lofiAudioEl.loop = true;
let audioTrackUrl = '';

const tracks = [
    {
        title: 'Chill Lo-Fi ',
        artist: 'ZynkOS Radio • by KingstenVibes',
        bass: 110,
        chords: [[220, 261.63, 329.63, 392], [174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392], [164.81, 196, 246.94, 329.63]],
        lead: [659.25, 587.33, 523.25, 493.88, 523.25, 659.25, 783.99, 659.25]
    },
    {
        title: 'Midnight Rain Ambient',
        artist: 'ZynkOS Radio • by Alex',
        bass: 130.81,
        chords: [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 440], [174.61, 220, 261.63, 349.23], [196, 246.94, 392, 493.88]],
        lead: [783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 880, 783.99]
    },
    {
        title: 'Soft Coffee Beats',
        artist: 'ZynkOS Radio • Synthesized in-browser',
        bass: 146.83,
        chords: [[293.66, 349.23, 440, 523.25], [220, 261.63, 329.63, 392], [246.94, 293.66, 369.99, 440], [196, 246.94, 293.66, 392]],
        lead: [880, 783.99, 659.25, 587.33, 659.25, 783.99, 987.77, 880]
    },
    {
        title: 'Soft Ambient',
        artist: 'Sub_Clair • Pixabay',
        url: 'https://cdn.pixabay.com/download/audio/2026/11/16/audio_3906695995.mp3?filename=sub_clair-soft-ambient-634887.mp3',
        page: 'https://pixabay.com/music/ambient-soft-ambient-634887/',
        dur: 246
    },
    {
        title: 'Ambient Cinematic',
        artist: 'leberch • Pixabay',
        url: 'https://cdn.pixabay.com/download/audio/2026/10/28/audio_b00b8dab00.mp3?filename=leberch-ambient-cinematic-628167.mp3',
        page: 'https://pixabay.com/music/ambient-ambient-cinematic-628167/',
        dur: 168
    },
    {
        title: 'Ambient Deep',
        artist: 'Sub_Clair • Pixabay',
        url: 'https://cdn.pixabay.com/download/audio/2026/11/18/audio_14130b06b3.mp3?filename=sub_clair-ambient-deep-638950.mp3',
        page: 'https://pixabay.com/music/ambient-ambient-deep-638950/',
        dur: 220
    },
    {
        title: 'Calm Ambient Dreamscape',
        artist: 'morgan-ambient • Pixabay',
        url: 'https://cdn.pixabay.com/download/audio/2026/05/05/audio_bedae80d67.mp3?filename=morgan-ambient-calm-ambient-dreamscape-529861.mp3',
        page: 'https://pixabay.com/music/ambient-calm-ambient-dreamscape-529861/',
        dur: 222
    },
    {
        title: 'Nature Ambient',
        artist: 'Sub_Clair • Pixabay',
        url: 'https://cdn.pixabay.com/download/audio/2026/11/01/audio_e9caf821da.mp3?filename=sub_clair-nature-ambient-630127.mp3',
        page: 'https://pixabay.com/music/ambient-nature-ambient-630127/',
        dur: 233
    },
    {
        title: 'Relaxing Ambient',
        artist: 'AtlasAudio • Pixabay',
        url: 'https://cdn.pixabay.com/download/audio/2026/11/04/audio_b31d8e159c.mp3?filename=atlasaudio-relaxing-ambient-631942.mp3',
        page: 'https://pixabay.com/music/ambient-relaxing-ambient-631942/',
        dur: 157
    },
    {
        title: 'Ambient Background',
        artist: 'AtlasAudio • Pixabay',
        url: 'https://cdn.pixabay.com/download/audio/2026/08/31/audio_00cb7f6f10.mp3?filename=atlasaudio-ambient-background-594878.mp3',
        page: 'https://pixabay.com/music/ambient-ambient-background-594878/',
        dur: 320
    }
];

function getAudioContext() {
    if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function setSystemVolume(val) {
    const num = Number(val);
    masterVolume = Math.max(0, Math.min(1, num / 100));
    lofiAudioEl.volume = masterVolume;
    const fill = document.getElementById('cc-vol-fill');
    if (fill) fill.style.height = num + '%';
}

function playUiTap() {
    if (!soundEnabled || masterVolume <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.04);
    gain.gain.setValueAtTime(0.05 * masterVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
}

function playChime() {
    if (!soundEnabled || masterVolume <= 0 || doNotDisturb) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.09 * masterVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
}

function toggleDoNotDisturb() {
    playUiTap();
    doNotDisturb = !doNotDisturb;
    localStorage.setItem('zynkos_dnd', String(doNotDisturb));
    document.getElementById('cc-dnd').classList.toggle('active', doNotDisturb);
}

function toggleSoundEffects() {
    soundEnabled = !soundEnabled;
    localStorage.setItem('zynkos_sound', soundEnabled);
    document.getElementById('sound-status-lbl').textContent = soundEnabled ? 'On' : 'Off';
    document.getElementById('cc-sound').classList.toggle('active', soundEnabled);
    if (soundEnabled) playUiTap();
}

function toggleLowPowerMode() {
    playUiTap();
    lowPowerMode = !lowPowerMode;
    document.getElementById('lpm-status-lbl').textContent = lowPowerMode ? 'On' : 'Off';
    document.getElementById('battery-fill').classList.toggle('lpm', lowPowerMode);
    if (lowPowerMode) {
        if (typeof openAppsStack !== 'undefined') {
            openAppsStack = openAppsStack.filter(id => id === 'settings');
        }
        const halved = Math.max(25, Math.round(currentBrightness * 0.5));
        setScreenBrightness(halved);
        triggerNotification('Low Power Mode', 'Closed background apps & lowered brightness', 'settings');
    }
}

function initNetworkMonitor() {
    const wifiSvg = document.getElementById('sb-wifi-icon');
    const onlineVal = document.getElementById('wifi-online-val');
    const typeVal = document.getElementById('wifi-type-val');
    const speedVal = document.getElementById('wifi-speed-val');

    function syncNet() {
        const online = navigator.onLine && zynkCloudConnected;
        wifiSvg.classList.remove('sig-med', 'sig-low', 'sig-off');
        if (!online) {
            wifiSvg.classList.add('sig-off');
            if (onlineVal) onlineVal.textContent = navigator.onLine ? 'Disconnected (ZynkOS)' : 'Offline / No Internet';
            return;
        }
        if (onlineVal) onlineVal.textContent = 'Online';
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (conn) {
            const eff = (conn.effectiveType || '4g').toUpperCase();
            const dl = typeof conn.downlink === 'number' ? `${conn.downlink} Mbps` : 'Active';
            const rtt = typeof conn.rtt === 'number' ? conn.rtt : 50;
            if (typeVal) typeVal.textContent = eff;
            if (speedVal) speedVal.textContent = dl;
            if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g' || rtt > 600 || (typeof conn.downlink === 'number' && conn.downlink < 1.5)) {
                wifiSvg.classList.add('sig-low');
            } else if (conn.effectiveType === '3g' || rtt > 250 || (typeof conn.downlink === 'number' && conn.downlink < 5)) {
                wifiSvg.classList.add('sig-med');
            }
        }
    }

    window.addEventListener('online', () => { syncNet(); triggerNotification('Network', 'Internet connection restored', 'settings'); });
    window.addEventListener('offline', () => { syncNet(); triggerNotification('No Internet', 'You are currently offline', 'settings'); });
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) conn.addEventListener('change', syncNet);
    syncNet();
    setInterval(syncNet, 5000);
}
initNetworkMonitor();

function toggleZynkCloudNetwork() {
    playUiTap();
    zynkCloudConnected = !zynkCloudConnected;
    const lbl = document.getElementById('wifi-toggle-lbl');
    const setLbl = document.getElementById('set-wifi-status');
    const ccBtn = document.getElementById('cc-wifi');
    if (lbl) {
        lbl.textContent = zynkCloudConnected ? 'Connected' : 'Disconnected';
        lbl.style.color = zynkCloudConnected ? '#34d399' : '#ff453a';
    }
    if (setLbl) setLbl.textContent = zynkCloudConnected ? 'Connected' : 'Off';
    if (ccBtn) ccBtn.classList.toggle('active', zynkCloudConnected);
    document.getElementById('sb-wifi-icon').classList.toggle('sig-off', !zynkCloudConnected);
}
function playChargingDing() {
    if (!soundEnabled || masterVolume <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        const start = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.08 * masterVolume, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.68);
    });
}

let simulatedBattery = null;
let simulatedCharging = false;
function setManualBatteryLevel(val) {
    simulatedBattery = Math.max(1, Math.min(100, Number(val))) / 100;
    const pct = Math.round(simulatedBattery * 100);
    document.getElementById('bat-pct').textContent = pct + '%';
    document.getElementById('battery-fill').style.width = pct + '%';
    document.getElementById('set-bat-pct').textContent = pct + '%';
    document.getElementById('bat-detail-pct').textContent = pct + '%';
}
function toggleManualCharging() {
    playUiTap();
    simulatedCharging = !simulatedCharging;
    document.getElementById('battery-fill').classList.toggle('charging', simulatedCharging);
    document.getElementById('battery-bolt')?.classList.toggle('hidden', !simulatedCharging);
    document.getElementById('bat-detail-state').textContent = simulatedCharging ? 'Charging via Power Adapter' : 'On Battery Power';
}

function initDeviceBattery() {
    const pctEl = document.getElementById('bat-pct');
    const fillEl = document.getElementById('battery-fill');
    const boltEl = document.getElementById('battery-bolt');
    const setEl = document.getElementById('set-bat-pct');
    const detailPct = document.getElementById('bat-detail-pct');
    const detailState = document.getElementById('bat-detail-state');
    let lastChargingState = null;

    function applyBattery(level, charging, playSound = false) {
        const pct = Math.round(level * 100);
        pctEl.textContent = pct + '%';
        fillEl.style.width = pct + '%';
        fillEl.classList.toggle('charging', charging);
        fillEl.classList.toggle('low', !charging && !lowPowerMode && pct <= 20);
        if (boltEl) boltEl.classList.toggle('hidden', !charging);
        if (setEl) setEl.textContent = pct + '%';
        if (detailPct) detailPct.textContent = pct + '%';
        if (detailState) detailState.textContent = charging ? 'Charging via Power Adapter' : 'On Battery Power';
        if (playSound && charging && lastChargingState === false) {
            playChargingDing();
            triggerNotification('Charging', `${pct}% Charged`, 'settings');
        }
        lastChargingState = charging;
    }

    if ('getBattery' in navigator) {
        navigator.getBattery().then((battery) => {
            applyBattery(battery.level, battery.charging, false);
            battery.addEventListener('levelchange', () => applyBattery(battery.level, battery.charging, false));
            battery.addEventListener('chargingchange', () => applyBattery(battery.level, battery.charging, true));
        }).catch(() => {
            pctEl.textContent = '--%';
            if (setEl) setEl.textContent = '--%';
            if (detailPct) detailPct.textContent = 'Unavailable';
        });
    } else {
        pctEl.textContent = '--%';
        if (setEl) setEl.textContent = '--%';
        if (detailPct) detailPct.textContent = 'Unavailable';
    }
}
initDeviceBattery();

function setSystemTimezone(tz) {
    playUiTap();
    systemTimezone = tz;
    localStorage.setItem('zynkos_tz', tz);
    document.getElementById('about-tz-val').textContent = tz === 'auto' ? 'Auto' : tz.split('/')[1].replace('_', ' ');
    updateSystemClock();
}

function updateSystemClock() {
    const now = new Date();
    const opts = { hour: 'numeric', minute: '2-digit' };
    if (systemTimezone !== 'auto') opts.timeZone = systemTimezone;
    const timeStr = now.toLocaleTimeString([], opts);
    document.getElementById('sb-time').textContent = timeStr;
    document.getElementById('ls-time').textContent = timeStr;

    const dateOpts = { weekday: 'long', month: 'long', day: 'numeric' };
    if (systemTimezone !== 'auto') dateOpts.timeZone = systemTimezone;
    document.getElementById('ls-date').textContent = now.toLocaleDateString([], dateOpts);

    const dayOpts = { weekday: 'long' };
    const numOpts = { day: 'numeric' };
    if (systemTimezone !== 'auto') {
        dayOpts.timeZone = systemTimezone;
        numOpts.timeZone = systemTimezone;
    }
    document.getElementById('w-day').textContent = now.toLocaleDateString([], dayOpts).toUpperCase();
    document.getElementById('w-date').textContent = now.toLocaleDateString([], numOpts);
}
updateSystemClock();
setInterval(updateSystemClock, 1000);

function toggleControlCenter(forceState) {
    playUiTap();
    const cc = document.getElementById('cc-backdrop');
    if (typeof forceState === 'boolean') cc.classList.toggle('hidden', !forceState);
    else cc.classList.toggle('hidden');
}

function setScreenBrightness(val) {
    const num = Number(val);
    currentBrightness = num;
    const darkness = ((100 - num) / 100) * 0.72;
    document.getElementById('brightness-overlay').style.opacity = darkness.toFixed(2);
    const range = document.getElementById('set-brightness-range');
    if (range) range.value = num;
    const fill = document.getElementById('cc-bright-fill');
    if (fill) fill.style.height = num + '%';
}

async function openAboutBlankCloak() {
    playUiTap();
    const win = window.open('about:blank', '_blank');
    if (!win) {
        triggerNotification('Privacy', 'Allow pop-ups to open in about:blank', 'settings');
        return;
    }
    try {
        const res = await fetch(window.location.href, { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) throw new Error('Could not read this page');
        let html = await res.text();
        const baseTag = `<base href="${escapeHtml(window.location.href)}">`;
        if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + baseTag);
        else html = baseTag + html;
        win.document.open();
        win.document.write(html);
        win.document.close();
    } catch (err) {
        win.location.replace(window.location.href);
    }
}

function renderNotifHistory() {
    const box = document.getElementById('notif-history-list');
    if (!box) return;
    if (!notifHistory.length) {
        box.innerHTML = '<div class="list-row dim"><span>No Recent Notifications</span></div>';
        return;
    }
    box.innerHTML = '';
    notifHistory.forEach(n => {
        const row = document.createElement('div');
        row.className = 'list-row';
        row.style.cssText = 'flex-direction:column;align-items:flex-start;gap:2px;';
        const t = document.createElement('div');
        t.style.cssText = 'font-weight:700;font-size:14px;';
        t.textContent = n.title || '';
        const b = document.createElement('div');
        b.className = 'dim-text';
        b.textContent = n.body || '';
        row.append(t, b);
        box.appendChild(row);
    });
}
renderNotifHistory();

function clearNotifHistory() {
    playUiTap();
    notifHistory = [];
    localStorage.setItem('zynkos_notifs', '[]');
    renderNotifHistory();
}

function updateIdlePillState() {
    const hasTimer = timerRunning;
    if (isPlaying || hasTimer) {
        island.classList.add('live-pill');
        diLens.classList.add('hidden');
        diMiniArt.classList.toggle('hidden', !isPlaying);
        diMiniEq.classList.toggle('hidden', !isPlaying);
        diTimerPill.classList.toggle('hidden', !hasTimer);
    } else {
        island.classList.remove('live-pill');
        diMiniArt.classList.add('hidden');
        diMiniEq.classList.add('hidden');
        diTimerPill.classList.add('hidden');
        diLens.classList.remove('hidden');
    }
}

function resetIsland() {
    island.classList.remove('notif-open', 'music-open');
    updateIdlePillState();
}

function triggerNotification(title, body, targetApp = 'messages') {
    clearTimeout(notifTimeout);
    lastNotifApp = targetApp;
    playChime();

    notifHistory.unshift({ title, body, time: Date.now() });
    notifHistory = notifHistory.slice(0, 25);
    localStorage.setItem('zynkos_notifs', JSON.stringify(notifHistory));
    renderNotifHistory();

    if (doNotDisturb) return;
    document.getElementById('di-notif-title').textContent = title;
    document.getElementById('di-notif-body').textContent = body;
    document.getElementById('di-notif-kicker').textContent = targetApp === 'mail' ? 'ZYNKMAIL • NOW' : 'ZYNKOS • NOW';

    const badge = document.getElementById('di-notif-badge');
    badge.className = 'di-app-badge ' + (targetApp === 'mail' ? 'mail-grad' : 'msg-grad');

    island.classList.remove('music-open', 'live-pill');
    island.classList.add('notif-open');

    notifTimeout = setTimeout(() => { resetIsland(); }, 5000);
}

function expandMusicIsland() {
    clearTimeout(notifTimeout);
    island.classList.remove('notif-open', 'live-pill');
    island.classList.add('music-open');
}

function minimizeMusicToIsland() {
    closeApp();
    if (!isPlaying) togglePlay();
    expandMusicIsland();
}

island.addEventListener('click', (e) => {
    if (island.classList.contains('music-open')) {
        if (!e.target.closest('button')) resetIsland();
    } else if (island.classList.contains('notif-open')) {
        resetIsland();
        openApp(lastNotifApp);
    } else if (timerRunning && !isPlaying) {
        openApp('clock');
    } else {
        expandMusicIsland();
    }
});

function playLofiChord(chordIdx) {
    if (!soundEnabled || masterVolume <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const tr = tracks[currentTrackIndex];
    const chord = tr.chords[chordIdx % tr.chords.length];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(540, ctx.currentTime);
    filter.connect(ctx.destination);

    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(tr.bass, ctx.currentTime);
    bassGain.gain.setValueAtTime(0.001, ctx.currentTime);
    bassGain.gain.linearRampToValueAtTime(0.06 * masterVolume, ctx.currentTime + 0.6);
    bassGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.9);
    bassOsc.connect(bassGain);
    bassGain.connect(filter);
    bassOsc.start();
    bassOsc.stop(ctx.currentTime + 4.0);

    chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.024 * masterVolume, ctx.currentTime + 0.8);
        gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 3.9);
        osc.connect(gain);
        gain.connect(filter);
        osc.start();
        osc.stop(ctx.currentTime + 4.0);
    });
}

function playLofiNote(secIdx) {
    if (!soundEnabled || masterVolume <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const tr = tracks[currentTrackIndex];
    const note = tr.lead[secIdx % tr.lead.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.02 * masterVolume, ctx.currentTime + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 1.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.35);
}

function syncTrackUI() {
    const track = tracks[currentTrackIndex];
    document.getElementById('di-track-title').textContent = track.title;
    document.getElementById('di-track-artist').textContent = track.artist;
    document.getElementById('player-title').textContent = track.title;
    document.getElementById('player-artist').textContent = track.artist;
    document.getElementById('cc-track-title').textContent = track.title;

    const activeIcon = isPlaying ? pauseSvg : playSvg;
    document.getElementById('di-play-btn').innerHTML = activeIcon;
    document.getElementById('app-play-btn').innerHTML = activeIcon;
    document.getElementById('cc-play-btn').innerHTML = activeIcon;

    if (!island.classList.contains('notif-open') && !island.classList.contains('music-open')) {
        updateIdlePillState();
    }
    if (document.getElementById('pixabay-track-list')) updatePixabayActive();
}

function setMusicProgress(cur, total) {
    const t = Math.max(1, total || 150);
    cur = Math.max(0, Math.min(t, cur || 0));
    const curEl = document.getElementById('di-time-cur');
    const remEl = document.getElementById('di-time-rem');
    const fill = document.getElementById('di-progress-fill');
    if (curEl) curEl.textContent = `${Math.floor(cur / 60)}:${String(Math.floor(cur % 60)).padStart(2, '0')}`;
    if (remEl) remEl.textContent = `-${Math.floor((t - cur) / 60)}:${String(Math.floor((t - cur) % 60)).padStart(2, '0')}`;
    if (fill) fill.style.width = `${(cur / t) * 100}%`;
}

function stopAudioElement() {
    audioTrackUrl = '';
    try { lofiAudioEl.pause(); lofiAudioEl.removeAttribute('src'); lofiAudioEl.load(); } catch (_) {}
}

function stopPlayback() {
    clearInterval(musicInterval);
    musicInterval = null;
    stopAudioElement();
}

function startPlayback() {
    const track = tracks[currentTrackIndex];
    trackSeconds = 0;
    clearInterval(musicInterval);
    if (track.url) {
        if (audioTrackUrl !== track.url) {
            audioTrackUrl = track.url;
            try { lofiAudioEl.pause(); } catch (_) {}
            lofiAudioEl.src = track.url;
            lofiAudioEl.volume = masterVolume;
            setMusicProgress(0, track.dur || 150);
        }
        const started = lofiAudioEl.play();
        if (started && started.catch) started.catch(() => {
            isPlaying = false;
            clearInterval(musicInterval);
            syncTrackUI();
            setAmbientStatus('This Pixabay track could not play. Check your connection, then tap play again.');
        });
        musicInterval = setInterval(() => {
            const d = (isFinite(lofiAudioEl.duration) && lofiAudioEl.duration > 0) ? lofiAudioEl.duration : (track.dur || 150);
            setMusicProgress(lofiAudioEl.currentTime, d);
        }, 500);
        return;
    }
    stopAudioElement();
    playLofiChord(0);
    playLofiNote(0);
    setMusicProgress(0, 150);
    musicInterval = setInterval(() => {
        trackSeconds = (trackSeconds + 1) % 150;
        if (trackSeconds % 4 === 0) playLofiChord(trackSeconds / 4);
        if (trackSeconds % 2 === 0) playLofiNote(trackSeconds / 2);
        setMusicProgress(trackSeconds, 150);
    }, 1000);
}

function togglePlay(e) {
    if (e) e.stopPropagation();
    isPlaying = !isPlaying;
    if (isPlaying) startPlayback();
    else {
        clearInterval(musicInterval);
        if (lofiAudioEl.getAttribute('src')) stopAudioElement();
    }
    syncTrackUI();
}

function changeTrack(delta, e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex + delta + tracks.length) % tracks.length;
    if (isPlaying) startPlayback();
    else { trackSeconds = 0; setMusicProgress(0, tracks[currentTrackIndex].dur || 150); }
    syncTrackUI();
}
function nextTrack(e) { changeTrack(1, e); }
function prevTrack(e) { changeTrack(-1, e); }

function setAmbientStatus(text) {
    const s = document.getElementById('ambient-status');
    if (s) s.textContent = text;
}

function updatePixabayActive() {
    const list = document.getElementById('pixabay-track-list');
    if (!list) return;
    [...list.querySelectorAll('.pix-track')].forEach(b => {
        const playing = isPlaying && Number(b.dataset.track) === currentTrackIndex;
        b.classList.toggle('active', playing);
        const badge = b.querySelector('.pix-play');
        if (badge) badge.innerHTML = playing ? '<i class="fi fi-rr-pause"></i> Playing' : '<i class="fi fi-rr-play"></i> Play';
    });
}

function renderPixabayTrackList() {
    const list = document.getElementById('pixabay-track-list');
    if (!list || list.dataset.ready === '1') return;
    list.dataset.ready = '1';
    list.innerHTML = tracks.map((t, i) => {
        if (!t.url) return '';
        const mm = Math.floor(t.dur / 60), ss = String(t.dur % 60).padStart(2, '0');
        return `<button type="button" class="pix-track" data-track="${i}" onclick="playPixabayTrack(${i})"><span class="pix-info"><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.artist)} • ${mm}:${ss}</small></span><span class="pix-play"><i class="fi fi-rr-play"></i> Play</span></button>`;
    }).join('');
    updatePixabayActive();
}

function playPixabayTrack(index) {
    const t = tracks[index];
    if (!t || !t.url) return;
    currentTrackIndex = index;
    isPlaying = true;
    startPlayback();
    syncTrackUI();
    setAmbientStatus(`Now playing: ${t.title} by ${t.artist.replace(' • Pixabay', '')} (Pixabay).`);
    if (typeof triggerNotification === 'function') triggerNotification('Music', 'Now playing: ' + t.title, 'music');
}

function stopAmbientAudio() {
    isPlaying = false;
    stopPlayback();
    syncTrackUI();
    setAmbientStatus('Music stopped.');
}

function playAmbientFromUrl() {
    const input = document.getElementById('ambient-url-input');
    const url = (input && input.value || '').trim();
    const ok = /^https?:\/\/.+/i.test(url) && /\.(mp3|ogg|wav|m4a|aac)(\?|#|$)/i.test(url);
    if (!ok) { setAmbientStatus('Paste a direct audio link that ends in .mp3 (or .ogg, .wav, .m4a).'); return; }
    isPlaying = false;
    stopPlayback();
    syncTrackUI();
    try {
        lofiAudioEl.src = url;
        lofiAudioEl.volume = masterVolume;
        const started = lofiAudioEl.play();
        if (started && started.then) {
            started.then(() => setAmbientStatus('Playing your ambient link.'))
                .catch(() => setAmbientStatus('That link could not play. The host may block playing from other sites. Pick a Pixabay track above.'));
        } else setAmbientStatus('Playing your ambient link.');
    } catch (_) {
        setAmbientStatus('That link could not play. Pick a Pixabay track above.');
    }
    if (typeof triggerNotification === 'function') triggerNotification('Music', 'Ambient link loaded', 'music');
}
renderPixabayTrackList();

function setWeatherUnavailable(reason) {
    document.getElementById('w-weather-city').textContent = 'WEATHER';
    document.getElementById('w-weather-temp').textContent = '--°';
    document.getElementById('w-weather-desc').textContent = 'Weather Unavailable';
    document.getElementById('weather-loc-name').textContent = 'Location Off';
    document.getElementById('weather-big-temp').textContent = '--°';
    document.getElementById('weather-big-desc').textContent = 'Weather Unavailable';
    document.getElementById('weather-wind-hum').textContent = reason || 'Location permission disabled';
    document.getElementById('weather-enable-btn').classList.remove('hidden');
}

function decodeWmoCode(code) {
    if (code === 0) return 'Clear Sky';
    if (code <= 3) return 'Partly Cloudy';
    if (code <= 48) return 'Foggy';
    if (code <= 67) return 'Rain';
    if (code <= 77) return 'Snow';
    if (code <= 82) return 'Rain Showers';
    return 'Thunderstorm';
}

function requestLiveWeather(userInitiated = false) {
    if (userInitiated) playUiTap();
    if (!('geolocation' in navigator)) {
        setWeatherUnavailable('Geolocation not supported by browser');
        return;
    }
    document.getElementById('weather-big-desc').textContent = 'Locating...';
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            const lat = pos.coords.latitude.toFixed(4);
            const lon = pos.coords.longitude.toFixed(4);
            try {
                const [wRes, gRes] = await Promise.all([
                    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph`),
                    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, { headers: { 'Accept': 'application/json' } })
                ]);
                if (!wRes.ok || !gRes.ok) throw new Error('Weather service error');
                const wData = await wRes.json();
                const gData = await gRes.json();
                const city = gData?.address?.city || gData?.address?.town || gData?.address?.village || 'Local Area';
                const cur = wData.current;
                if (!cur) throw new Error('No current weather data');
                const temp = Math.round(cur.temperature_2m) + '°';
                const desc = decodeWmoCode(cur.weather_code);

                document.getElementById('w-weather-city').textContent = city.toUpperCase();
                document.getElementById('w-weather-temp').textContent = temp;
                document.getElementById('w-weather-desc').textContent = desc;
                document.getElementById('weather-loc-name').textContent = city;
                document.getElementById('weather-big-temp').textContent = temp;
                document.getElementById('weather-big-desc').textContent = desc;
                document.getElementById('weather-wind-hum').textContent = `Wind: ${Math.round(cur.wind_speed_10m)} mph • Humidity: ${cur.relative_humidity_2m}%`;
                document.getElementById('weather-enable-btn').classList.add('hidden');
            } catch (e) {
                setWeatherUnavailable('Weather service unreachable');
            }
        },
        () => {
            setWeatherUnavailable('Weather Unavailable — Enable location in browser settings');
        },
        { enableHighAccuracy: false, timeout: 8000 }
    );
}
let weatherRequested = false;

let openAppsStack = [];

function stopArcadeGame() {
    if (window.ZA && typeof window.ZA.stop === 'function') window.ZA.stop();
}

const appMetaMap = {
    profile: { name: 'ZynkID', grad: 'id-grad', svg: '<path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>' },
    admin: { name: 'Admin Panel', grad: 'admin-grad', svg: '<path d="M12 2L4 5v6c0 5.25 3.4 9.74 8 11 4.6-1.26 8-5.75 8-11V5l-8-3zm-1 14l-3.5-3.5 1.4-1.4L11 13.2l4.6-4.6 1.4 1.4L11 16z"/>' },
    reports: { name: 'Staff Desk', grad: 'report-grad', svg: '<path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z"/>' },
    beta: { name: 'Beta Lab', grad: 'beta-grad', svg: '<path d="M9 2h6v2h-1v4.6l4.7 8.2A3 3 0 0 1 16.1 21H7.9a3 3 0 0 1-2.6-4.2L10 8.6V4H9V2zm2 8.2-3.1 5.4h8.2L13 10.2V4h-2v6.2z"/>' },
    messages: { name: 'zMessages', grad: 'msg-grad', svg: '<path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>' },
    mail: { name: 'ZynkMail', grad: 'mail-grad', svg: '<path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>' },
    phone: { name: 'Phone', grad: 'phone-grad', svg: '<path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>' },
    browser: { name: 'ZynkBrowser', grad: 'safari-grad', svg: '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19z"/>' },
    appstore: { name: 'ZynkStore', grad: 'store-grad', svg: '<path d="M12 3L4 19h3l1.5-3h7l1.5 3h3L12 3zm-2.2 10L12 8.4 14.2 13H9.8z"/>' },
    arcade: { name: 'ZynkArcade', grad: 'arcade-grad', svg: '<path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>' },
    weather: { name: 'Weather', grad: 'weather-grad', svg: '<path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5z"/>' },
    notes: { name: 'Notes', grad: 'notes-grad', svg: '<path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2z"/>' },
    calculator: { name: 'Calculator', grad: 'calc-grad', svg: '<path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-8 14H7v-2h4v2zm6 0h-4v-6h4v6z"/>' },
    calendar: { name: 'Calendar', grad: 'cal-grad', svg: '<path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10z"/>' },
    clock: { name: 'Clock', grad: 'clock-grad', svg: '<path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>' },
    music: { name: 'Music', grad: 'music-grad', svg: '<path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>' },
    camera: { name: 'Camera', grad: 'cam-grad', svg: '<path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/>' },
    photos: { name: 'Photos', grad: 'photos-grad', svg: '<path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>' },
    voicememos: { name: 'Voice Memos', grad: 'voice-grad', svg: '<path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>' },
    terminal: { name: 'Terminal', grad: 'term-grad', svg: '<path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zM7.5 17l-1.4-1.4L9.7 12 6.1 8.4 7.5 7l5 5-5 5z"/>' },
    sketch: { name: 'Sketchpad', grad: 'sketch-grad', svg: '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z"/>' },
    settings: { name: 'Settings', grad: 'settings-grad', svg: '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>' }
};

function initHomePageDots() {
    const pager = document.getElementById('home-pager');
    const dotsBox = document.getElementById('home-page-dots');
    if (!pager || !dotsBox) return;
    const count = pager.querySelectorAll('.home-page').length;
    dotsBox.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const dot = document.createElement('span');
        dot.className = 'page-dot' + (i === 0 ? ' active' : '');
        dotsBox.appendChild(dot);
    }
}

function updateHomePageDots() {
    const pager = document.getElementById('home-pager');
    const dots = document.querySelectorAll('#home-page-dots .page-dot');
    if (!pager || !dots.length) return;
    const idx = Math.round(pager.scrollLeft / pager.clientWidth);
    dots.forEach((d, i) => d.classList.toggle('active', i === idx));
}
initHomePageDots();

function filterAppLibrary(query) {
    const grid = document.getElementById('app-library-grid');
    if (!grid) return;
    const q = (query || '').toLowerCase().trim();
    grid.innerHTML = '';
    Object.keys(appMetaMap).forEach(id => {
        const meta = appMetaMap[id];
        if (id === 'admin' && !(typeof canUseAdminPanel === 'function' && canUseAdminPanel())) return;
        if (id === 'reports' && !(typeof isStaffUser === 'function' && isStaffUser())) return;
        if (id === 'beta' && !(typeof canUseBetaLab === 'function' && canUseBetaLab())) return;
        if (q && !meta.name.toLowerCase().includes(q)) return;
        const btn = document.createElement('button');
        btn.className = 'app-item';
        btn.innerHTML = `<div class="app-squircle ${meta.grad}"><svg viewBox="0 0 24 24" fill="white">${meta.svg}</svg></div><span class="app-label">${meta.name}</span>`;
        btn.onclick = () => openApp(id);
        grid.appendChild(btn);
    });
}
filterAppLibrary('');

const STORE_APP_IDS = ['messages', 'mail', 'phone', 'browser', 'arcade', 'profile', 'weather', 'notes', 'calculator', 'calendar', 'clock', 'music', 'camera', 'photos', 'voicememos', 'terminal', 'sketch', 'beta'];
const STORE_SUBS = { messages: 'Chat, DMs and group rooms', mail: 'Your @zynkos.me inbox', phone: 'Voice and video calls', browser: 'Search with zHorizon', arcade: '22 games, including animalcrossingwildworld', profile: 'Level, quests and shop', weather: 'Live local forecast', notes: 'Quick notes on this device', calculator: 'Fast calculator with history', calendar: 'Events and reminders', clock: 'World clock, timer, stopwatch', music: 'Lo-Fi radio and real Pixabay ambient tracks', camera: 'Photos, video and cinematic', photos: 'Your gallery on this device', voicememos: 'Record voice notes', terminal: 'ZynkOS commands', sketch: 'Draw and save to Photos', beta: 'Beta Tester feedback lab' };
let storeTab = 'today';
let storeQuery = '';

function storeAllowed(id) {
    if (id === 'admin') return typeof canUseAdminPanel === 'function' && canUseAdminPanel();
    if (id === 'reports') return typeof isStaffUser === 'function' && isStaffUser();
    if (id === 'beta') return typeof canUseBetaLab === 'function' && canUseBetaLab();
    return Boolean(appMetaMap[id]);
}
function setStoreTab(tab) {
    storeTab = tab;
    playUiTap();
    renderAppStore();
}
function setStoreQuery(q) {
    storeQuery = q || '';
    const body = document.getElementById('as-body');
    const active = document.activeElement && document.activeElement.id === 'as-search';
    const pos = active ? document.activeElement.selectionStart : null;
    if (body) renderStoreBody();
    if (active) { const el = document.getElementById('as-search'); if (el) { el.focus(); if (pos != null) { try { el.setSelectionRange(pos, pos); } catch (_) {} } } }
}
function storeRowHtml(id) {
    const meta = appMetaMap[id];
    if (!meta) return '';
    return `<button class="as-row" onclick="openApp('${id}')">
        <span class="app-squircle ${meta.grad} as-icon"><svg viewBox="0 0 24 24" fill="white">${meta.svg}</svg></span>
        <span class="as-row-text"><b>${escapeHtml(meta.name)}</b><small>${escapeHtml(STORE_SUBS[id] || 'ZynkOS app')}</small></span>
        <span class="as-get">OPEN</span>
    </button>`;
}
function renderAppStore() {
    const root = document.getElementById('appstore-root');
    if (!root) return;
    root.innerHTML = `
        <div class="as-tabs">
            <button class="as-tab ${storeTab === 'today' ? 'active' : ''}" onclick="setStoreTab('today')">Today</button>
            <button class="as-tab ${storeTab === 'apps' ? 'active' : ''}" onclick="setStoreTab('apps')">Apps</button>
            <button class="as-tab ${storeTab === 'arcade' ? 'active' : ''}" onclick="setStoreTab('arcade')">Arcade</button>
        </div>
        <div id="as-body"></div>`;
    renderStoreBody();
}
function renderStoreBody() {
    const body = document.getElementById('as-body');
    if (!body) return;
    if (storeTab === 'today') {
        const hero = `<div class="as-hero" onclick="openApp('arcade'); if (window.ZA) ZA.play('animalcrossingwildworld')">
            <div class="as-hero-kicker">FEATURED GAME</div>
            <div class="as-hero-title">animalcrossingwildworld</div>
            <div class="as-hero-sub">Animal Crossing - Wild World (USA) for Nintendo DS, now inside ZynkArcade.</div>
            <span class="as-get light">PLAY</span>
        </div>`;
        const card2 = `<div class="as-card" onclick="openApp('arcade')">
            <div class="as-card-emoji"><i class="fi fi-rr-gamepad"></i></div>
            <div class="as-card-text"><b>22 arcade games</b><small>Chess, checkers, UNO-style cards, Connect Four, 2048, hangman, minesweeper and more. Most games have their own leaderboard.</small></div>
            <span class="as-get">OPEN</span>
        </div>`;
        const card3 = `<div class="as-card" onclick="openApp('music')">
            <div class="as-card-emoji"><i class="fi fi-rr-music"></i></div>
            <div class="as-card-text"><b>Pixabay Ambient</b><small>Seven real ambient tracks from Pixabay, now inside ZynkOS Music.</small></div>
            <span class="as-get">OPEN</span>
        </div>`;
        body.innerHTML = `<div class="as-section-title">Today</div>${hero}${card2}${card3}
            <div class="as-section-title">Popular Apps</div>
            <div class="as-list">${STORE_APP_IDS.slice(0, 9).filter(storeAllowed).map(storeRowHtml).join('')}</div>`;
        return;
    }
    if (storeTab === 'apps') {
        const q = storeQuery.trim().toLowerCase();
        const ids = STORE_APP_IDS.filter(storeAllowed).filter(id => !q || (appMetaMap[id].name + ' ' + (STORE_SUBS[id] || '')).toLowerCase().includes(q));
        body.innerHTML = `<input class="ios-input as-search" id="as-search" placeholder="Search apps" value="${escapeHtml(storeQuery)}" oninput="setStoreQuery(this.value)" autocomplete="off">
            <div class="as-list">${ids.map(storeRowHtml).join('') || '<div class="mini-note" style="padding:12px;">No apps found.</div>'}</div>`;
        return;
    }
    const games = (window.ZA && ZA.games) ? ZA.games : [];
    const featured = games.find(g => g.external);
    body.innerHTML = `
        <div class="as-hero arcade" onclick="openApp('arcade'); if (window.ZA) ZA.play('${featured ? featured.id : 'volt-dove'}')">
            <div class="as-hero-kicker">GET • FREE</div>
            <div class="as-hero-title">${featured ? featured.emoji + ' ' + featured.name : 'ZynkArcade'}</div>
            <div class="as-hero-sub">Animal Crossing - Wild World (USA). Runs inside the arcade.</div>
            <span class="as-get light">GET</span>
        </div>
        <div class="as-section-title">Arcade Games (${games.length})</div>
        <div class="as-list">${games.map(g => `<button class="as-row" onclick="openApp('arcade'); if (window.ZA) ZA.play('${g.id}')">
            <span class="as-icon as-game-icon" style="background:${g.tint}">${g.emoji}</span>
            <span class="as-row-text"><b>${escapeHtml(g.name)}</b><small>${escapeHtml(g.desc)}</small></span>
            <span class="as-get">${g.external ? 'GET' : 'PLAY'}</span>
        </button>`).join('')}</div>
        <div class="mini-note" style="margin-top:10px;">Pick PLAY to open a game. GET opens animalcrossingwildworld. Most games have their own leaderboard inside ZynkArcade.</div>`;
}
renderAppStore();

const reduceMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let lastTapOrigin = null;
const appOpenOrigins = {};

document.addEventListener('pointerdown', (e) => {
    const holder = e.target.closest && e.target.closest('.app-item, .switcher-card, .profile-banner-row, .glass-widget, #appstore-list .list-row');
    if (!holder) { lastTapOrigin = null; return; }
    const dot = holder.querySelector && holder.querySelector('.app-squircle');
    const r = (dot || holder).getBoundingClientRect();
    lastTapOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2, t: Date.now() };
}, true);

function consumeOpenOrigin() {
    const origin = (lastTapOrigin && Date.now() - lastTapOrigin.t < 900)
        ? { x: lastTapOrigin.x, y: lastTapOrigin.y }
        : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    lastTapOrigin = null;
    return origin;
}

function animateAppOpen(el, origin) {
    if (!el || reduceMotion || typeof el.animate !== 'function') return;
    const rect = el.getBoundingClientRect();
    const ox = Math.max(0, Math.min(rect.width, origin.x - rect.left));
    const oy = Math.max(0, Math.min(rect.height, origin.y - rect.top));
    el.style.transformOrigin = `${ox}px ${oy}px`;
    const anim = el.animate([
        { transform: 'scale(0.14)', opacity: 0.12, borderRadius: '44px', filter: 'blur(7px)' },
        { transform: 'scale(0.62)', opacity: 0.92, borderRadius: '26px', filter: 'blur(0px)', offset: 0.52 },
        { transform: 'scale(1)', opacity: 1, borderRadius: '0px', filter: 'blur(0px)' }
    ], { duration: 560, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    const clear = () => { el.style.transformOrigin = ''; };
    anim.onfinish = clear;
    anim.oncancel = clear;
}

function animateAppClose(el, origin) {
    if (!el || reduceMotion || typeof el.animate !== 'function') return false;
    const rect = el.getBoundingClientRect();
    const ox = Math.max(0, Math.min(rect.width, origin.x - rect.left));
    const oy = Math.max(0, Math.min(rect.height, origin.y - rect.top));
    el.style.transformOrigin = `${ox}px ${oy}px`;
    const anim = el.animate([
        { transform: 'scale(1)', opacity: 1, borderRadius: '0px' },
        { transform: 'scale(0.16)', opacity: 0, borderRadius: '44px' }
    ], { duration: 330, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    anim.onfinish = () => {
        el.classList.add('hidden');
        el.classList.remove('closing');
        el.style.transformOrigin = '';
        anim.cancel();
    };
    return true;
}

function openApp(appId) {
    playUiTap();
    closeAppSwitcher();

    if (appId === 'admin' && !(typeof canUseAdminPanel === 'function' && canUseAdminPanel())) {
        triggerNotification('Admin Panel', 'Only the Founder can open the Admin Panel.', 'admin');
        return;
    }
    if (appId === 'reports' && !(typeof isStaffUser === 'function' && isStaffUser())) {
        triggerNotification('Staff Desk', 'Only staff can open the Staff Desk.', 'reports');
        return;
    }
    if (appId === 'beta' && !(typeof canUseBetaLab === 'function' && canUseBetaLab())) {
        triggerNotification('Beta Lab', 'Only Beta Testers and staff can open the Beta Lab.', 'beta');
        return;
    }

    if (appId !== 'camera') stopCameraStream();

    const origin = consumeOpenOrigin();

    if (appMetaMap[appId] && !openAppsStack.includes(appId)) {
        openAppsStack.unshift(appId);
    }

    document.querySelectorAll('.app-window').forEach(win => {
        win.classList.add('hidden');
        win.classList.remove('closing');
    });

    const target = document.getElementById('app-' + appId);
    if (target) {
        target.classList.remove('hidden', 'closing');
        document.body.classList.add('app-open');
        appOpenOrigins[target.id] = origin;
        animateAppOpen(target, origin);

        if (appId === 'messages') {
            document.getElementById('msg-badge').classList.add('hidden');
            if (typeof unreadCount !== 'undefined') unreadCount = 0;
        }
        if (appId === 'mail') {
            document.getElementById('mail-badge').classList.add('hidden');
            if (typeof unreadMailCount !== 'undefined') unreadMailCount = 0;
            if (typeof loadZynkMail === 'function' && currentUser) loadZynkMail(activeMailBox);
        }
        if (appId === 'settings') {
            document.getElementById('about-res-val').textContent = `${window.innerWidth}x${window.innerHeight}`;
        }
        if (appId === 'photos') renderPhotosGallery();
        if (appId === 'calculator') requestAnimationFrame(fitCalcDisplay);
        if (appId === 'camera') camUpdateThumb();
        if (appId === 'profile' && typeof renderProfileApp === 'function') renderProfileApp();
        if (appId === 'admin' && typeof renderAdminApp === 'function') renderAdminApp();
        if (appId === 'reports' && typeof loadReports === 'function') {
            const rb = document.getElementById('reports-badge');
            if (rb) rb.classList.add('hidden');
            loadReports();
        }
        if (appId === 'appstore') renderAppStore();
        if (appId === 'arcade' && window.ZA && typeof window.ZA.onAppOpen === 'function') window.ZA.onAppOpen();
        if (appId === 'beta' && typeof renderBetaApp === 'function') renderBetaApp();
        if (appId === 'messages' && typeof autoGrowChatInput === 'function') requestAnimationFrame(autoGrowChatInput);
        if (appId === 'phone' && typeof loadPhoneDirectory === 'function') loadPhoneDirectory();
        if (appId === 'camera' && !camStream) startCameraStream();
    }
}

function openSettingsSub(subId) {
    playUiTap();
    closeAppSwitcher();
    stopCameraStream();
    if (!openAppsStack.includes('settings')) openAppsStack.unshift('settings');
    document.querySelectorAll('.app-window').forEach(win => {
        win.classList.add('hidden');
        win.classList.remove('closing');
    });
    const target = document.getElementById('app-settings-' + subId);
    if (target) {
        const origin = consumeOpenOrigin();
        target.classList.remove('hidden', 'closing');
        document.body.classList.add('app-open');
        appOpenOrigins[target.id] = origin;
        animateAppOpen(target, origin);
    }
}

function closeApp() {
    const activeWin = document.querySelector('.app-window:not(.hidden)');
    document.body.classList.remove('app-open');
    if (!activeWin) return;
    playUiTap();
    if (activeWin.id === 'app-camera') stopCameraStream();
    if (activeWin.id === 'app-arcade') stopArcadeGame();
    const origin = appOpenOrigins[activeWin.id] || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    if (!animateAppClose(activeWin, origin)) {
        activeWin.classList.add('closing');
        setTimeout(() => {
            activeWin.classList.add('hidden');
            activeWin.classList.remove('closing');
        }, 220);
    }
}

function openAppSwitcher() {
    playUiTap();
    closeApp();
    const switcher = document.getElementById('app-switcher');
    const track = document.getElementById('switcher-track');
    track.innerHTML = '';

    if (openAppsStack.length === 0) {
        track.innerHTML = '<div class="dim-text" style="margin:auto;">No Open Apps</div>';
    } else {
        openAppsStack.forEach(appId => {
            const meta = appMetaMap[appId];
            if (!meta) return;
            const card = document.createElement('div');
            card.className = 'switcher-card';
            card.innerHTML = `
                <button class="switcher-close-x" onclick="terminateAppFromSwitcher(event, '${appId}')" aria-label="Close">×</button>
                <div class="app-squircle ${meta.grad}"><svg viewBox="0 0 24 24" fill="white">${meta.svg}</svg></div>
                <div style="font-size:17px;font-weight:700;">${meta.name}</div>
                <div class="dim-text" style="font-size:12px;">Tap to open • Drag up or × to close</div>
            `;
            card.onclick = () => openApp(appId);

            let startY = 0, dragging = false;
            const onStart = (y) => { startY = y; dragging = true; };
            const onMove = (y) => {
                if (!dragging) return;
                const dy = y - startY;
                if (dy < 0) {
                    card.style.transform = `translateY(${dy}px)`;
                    card.style.opacity = Math.max(0.2, 1 + dy / 220);
                }
            };
            const onEnd = (y) => {
                if (!dragging) return;
                dragging = false;
                if (y - startY < -75) terminateAppFromSwitcher(null, appId);
                else { card.style.transform = ''; card.style.opacity = ''; }
            };

            card.addEventListener('touchstart', (e) => onStart(e.touches[0].clientY), { passive: true });
            card.addEventListener('touchmove', (e) => onMove(e.touches[0].clientY), { passive: true });
            card.addEventListener('touchend', (e) => onEnd(e.changedTouches[0].clientY));
            card.addEventListener('mousedown', (e) => { if (!e.target.closest('button')) onStart(e.clientY); });
            card._onMove = (e) => onMove(e.clientY);
            card._onEnd = (e) => onEnd(e.clientY);
            window.addEventListener('mousemove', card._onMove);
            window.addEventListener('mouseup', card._onEnd);

            track.appendChild(card);
        });
    }
    switcher.classList.remove('hidden');
}

function closeAppSwitcher() { document.getElementById('app-switcher').classList.add('hidden'); }
function terminateAppFromSwitcher(e, appId) {
    if (e) e.stopPropagation();
    playUiTap();
    if (appId === 'camera') stopCameraStream();
    openAppsStack = openAppsStack.filter(id => id !== appId);
    openAppSwitcher();
}
function closeAllRunningApps() { playUiTap(); stopCameraStream(); openAppsStack = []; closeAppSwitcher(); }

const homeBar = document.getElementById('home-indicator-area');
let barStartY = 0, barActive = false;
function handleHomeBarStart(y) { barStartY = y; barActive = true; }
function handleHomeBarEnd(y) {
    if (!barActive) return;
    barActive = false;
    const dy = y - barStartY;
    const switcherOpen = !document.getElementById('app-switcher').classList.contains('hidden');
    if (switcherOpen) { closeAppSwitcher(); return; }
    if (dy < -24) openAppSwitcher();
    else closeApp();
}
homeBar.addEventListener('touchstart', (e) => handleHomeBarStart(e.touches[0].clientY), { passive: true });
homeBar.addEventListener('touchend', (e) => handleHomeBarEnd(e.changedTouches[0].clientY));
homeBar.addEventListener('mousedown', (e) => handleHomeBarStart(e.clientY));
window.addEventListener('mouseup', (e) => { if (barActive) handleHomeBarEnd(e.clientY); });

window.applyWallpaperClass = function(wallClass) {
    const valid = /^wall-[a-z]+$/;
    Array.from(document.body.classList).forEach(c => { if (c.startsWith('wall-')) document.body.classList.remove(c); });
    if (valid.test(wallClass)) document.body.classList.add(wallClass);
};

function setBetaWallpaper() {
    if (typeof isBetaTester !== 'function' || !isBetaTester()) {
        triggerNotification('Beta Tester Theme', 'This theme is a Beta Tester perk.', 'profile');
        return;
    }
    setWallpaper('wall-beta');
    triggerNotification('Beta Tester Theme', 'Exclusive theme applied.', 'profile');
}

function setWallpaper(wallClass) {
    playUiTap();
    window.applyWallpaperClass(wallClass);
    localStorage.setItem('zynkos_wall', wallClass);
    if (typeof window.syncProfileSettingsToCloud === 'function') {
        window.syncProfileSettingsToCloud({ wallpaper: wallClass });
    }
}
const savedWall = localStorage.getItem('zynkos_wall');
if (savedWall) window.applyWallpaperClass(savedWall);

function openZHorizonStart() {
    playUiTap();
    document.getElementById('browser-url-input').value = '';
    document.getElementById('zhorizon-start-view').classList.remove('hidden');
    document.getElementById('safari-results-view').classList.add('hidden');
    document.getElementById('safari-results-list').innerHTML = '';
    document.getElementById('safari-query-label').textContent = '';
}

function quickSafariSearch(term) {
    document.getElementById('browser-url-input').value = term;
    searchZynkSafari();
}

function isSafeWebUrl(value) {
    try {
        const u = new URL(value);
        return u.protocol === 'https:' || u.protocol === 'http:';
    } catch (e) {
        return false;
    }
}

function renderSafariMessage(list, text) {
    list.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'list-row dim';
    row.textContent = text;
    list.appendChild(row);
}

async function searchZynkSafari(e) {
    if (e) e.preventDefault();
    const q = document.getElementById('browser-url-input').value.trim();
    if (!q) { openZHorizonStart(); return; }
    playUiTap();

    const looksLikeUrl = /^https?:\/\//i.test(q) || (!q.includes(' ') && q.includes('.'));
    if (looksLikeUrl) {
        const dest = /^https?:\/\//i.test(q) ? q : 'https://' + q;
        if (isSafeWebUrl(dest)) window.open(dest, '_blank', 'noopener,noreferrer');
        return;
    }

    document.getElementById('zhorizon-start-view').classList.add('hidden');
    document.getElementById('safari-results-view').classList.remove('hidden');
    document.getElementById('safari-query-label').textContent = 'Results for "' + q + '"';
    document.getElementById('safari-ext-ddg').href = 'https://duckduckgo.com/?q=' + encodeURIComponent(q);
    const list = document.getElementById('safari-results-list');
    const ddgUrl = 'https://duckduckgo.com/?q=' + encodeURIComponent(q);
    list.innerHTML = '';
    renderSafariMessage(list, 'Searching DuckDuckGo...');

    try {
        const api = 'https://api.duckduckgo.com/?q=' + encodeURIComponent(q) + '&format=json&no_html=1&skip_disambig=1';
        const resp = await fetch(api);
        if (!resp.ok) throw new Error('search failed');
        const data = await resp.json();
        const items = [];
        if (data.AbstractText && isSafeWebUrl(data.AbstractURL || '')) {
            items.push({ title: data.Heading || q, text: data.AbstractText, url: data.AbstractURL });
        }
        (data.RelatedTopics || []).forEach(t => {
            if (t.Text && t.FirstURL && isSafeWebUrl(t.FirstURL)) items.push({ title: t.Text.split(' - ')[0], text: t.Text, url: t.FirstURL });
        });

        list.innerHTML = '';
        if (!items.length) {
            const row = document.createElement('div');
            row.className = 'list-row';
            row.style.cssText = 'flex-direction:column;align-items:flex-start;gap:6px;';
            const msg = document.createElement('div');
            msg.style.fontWeight = '700';
            msg.textContent = `No instant summary for "${q}"`;
            const a = document.createElement('a');
            a.href = ddgUrl;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.className = 'ios-link-btn';
            a.textContent = 'View full web results on DuckDuckGo';
            row.append(msg, a);
            list.appendChild(row);
            return;
        }
        items.slice(0, 12).forEach(it => {
            const a = document.createElement('a');
            a.href = it.url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.className = 'list-row';
            a.style.cssText = 'flex-direction:column;align-items:flex-start;gap:4px;text-decoration:none;';
            const t = document.createElement('div');
            t.style.cssText = 'font-weight:700;color:#60a5fa;';
            t.textContent = it.title;
            const d = document.createElement('div');
            d.className = 'dim-text';
            d.textContent = it.text;
            a.append(t, d);
            list.appendChild(a);
        });
    } catch (err) {
        list.innerHTML = '';
        const row = document.createElement('div');
        row.className = 'list-row';
        const a = document.createElement('a');
        a.href = ddgUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'ios-link-btn';
        a.textContent = `Open "${q}" on DuckDuckGo`;
        row.appendChild(a);
        list.appendChild(row);
    }
}
let camStream = null;
let camFacing = 'user';
let camZoom = 1;
let camMode = 'photo';
let camFlash = 'auto';
let camTimer = 0;
let camGrid = false;
let camRecording = false;
let camMediaRecorder = null;
let camRecChunks = [];
let camRecTick = null;
let camRecStarted = 0;
let camRecDiscard = false;
let camRecFinishPending = false;
let camAudioStream = null;
let camCompositeStream = null;
let camCompositeCanvas = null;
let camCompositeTimer = null;
let camCountdownActive = false;
let camCountdownTimer = null;
let photoVideoUrls = [];

function camSetStatus(text, ms = 1900) {
    const el = document.getElementById('cam-status');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.classList.add('hidden'), ms);
}
function camShowPermission(message) {
    const p = document.getElementById('cam-permission');
    if (!p) return;
    p.classList.remove('hidden');
    const txt = p.querySelector('p');
    if (message && txt) txt.textContent = message;
}
function camHidePermission() {
    const p = document.getElementById('cam-permission');
    if (p) p.classList.add('hidden');
}
function cameraErrorMessage(err) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'This browser does not support camera access. Open the site over HTTPS in a modern browser.';
    if (err && err.name === 'NotAllowedError') return 'Camera permission is blocked. Allow camera access in your browser settings, then try again.';
    if (err && err.name === 'NotFoundError') return 'No camera was found on this device.';
    if (err && err.name === 'NotReadableError') return 'The camera is busy in another app. Close the other app and try again.';
    return 'Camera permission denied or unavailable. Open the site over HTTPS and allow camera access.';
}
async function startCameraStream() {
    playUiTap();
    if (camRecording) return;
    stopCameraStream();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        camShowPermission(cameraErrorMessage(null));
        return;
    }
    camShowPermission('Starting camera...');
    let stream = null;
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: camFacing === 'user' ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
            audio: false
        });
    } catch (firstErr) {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (secondErr) {
            camShowPermission(cameraErrorMessage(secondErr));
            return;
        }
    }
    const camApp = document.getElementById('app-camera');
    if (!camApp || camApp.classList.contains('hidden')) {
        stream.getTracks().forEach(t => t.stop());
        return;
    }
    camStream = stream;
    const video = document.getElementById('camera-video');
    video.srcObject = camStream;
    video.muted = true;
    try { await video.play(); } catch (_) {}
    camHidePermission();
    applyCameraZoom();
    if (camFlash === 'on') applyCameraTorch(true);
    syncCameraUi();
}
function flipCameraFacing() {
    playUiTap();
    if (camRecording) { camSetStatus('Stop recording before you flip the camera'); return; }
    camFacing = camFacing === 'user' ? 'environment' : 'user';
    if (camStream) startCameraStream();
    else applyCameraZoom();
}
async function applyCameraTorch(on) {
    const track = camStream && camStream.getVideoTracks ? camStream.getVideoTracks()[0] : null;
    if (!track) return;
    let caps = {};
    try { caps = track.getCapabilities ? track.getCapabilities() : {}; } catch (_) {}
    if (!caps.torch) return;
    try { await track.applyConstraints({ advanced: [{ torch: Boolean(on) }] }); } catch (_) {}
}
function applyCameraZoom() {
    const video = document.getElementById('camera-video');
    if (!video) return;
    const mirror = camFacing === 'user';
    video.style.transform = `scaleX(${mirror ? -1 : 1}) scale(${camZoom})`;
}
function setCameraZoom(level, key) {
    playUiTap();
    if (camRecording) { camSetStatus('Zoom is locked while recording'); return; }
    camZoom = level;
    applyCameraZoom();
    ['1', '2', '5'].forEach(k => {
        const btn = document.getElementById('cam-zoom-' + k);
        if (btn) btn.classList.toggle('active', k === key);
    });
}
function syncCameraUi() {
    const stage = document.getElementById('cam-stage');
    if (!stage) return;
    stage.classList.toggle('mode-cinematic', camMode === 'cinematic');
    stage.classList.toggle('mode-video', camMode !== 'photo');
    stage.classList.toggle('is-recording', camRecording);
    const shutter = document.getElementById('cam-shutter-btn');
    if (shutter) {
        shutter.classList.toggle('recording', camRecording);
        shutter.classList.toggle('video-mode', camMode !== 'photo');
        shutter.setAttribute('aria-label', camMode === 'photo' ? 'Take photo' : (camRecording ? 'Stop recording' : 'Start recording'));
    }
    const rec = document.getElementById('cam-rec-indicator');
    if (rec) rec.classList.toggle('hidden', !camRecording);
    const flashBtn = document.getElementById('cam-flash-btn');
    if (flashBtn) flashBtn.textContent = camFlash === 'auto' ? 'Flash Auto' : (camFlash === 'on' ? 'Flash On' : 'Flash Off');
    const timerBtn = document.getElementById('cam-timer-btn');
    if (timerBtn) timerBtn.textContent = camTimer === 0 ? 'Timer Off' : `Timer ${camTimer}s`;
    const gridBtn = document.getElementById('cam-grid-btn');
    if (gridBtn) gridBtn.classList.toggle('active', camGrid);
    const grid = document.getElementById('cam-grid');
    if (grid) grid.classList.toggle('hidden', !camGrid);
}
function cycleCameraFlash() {
    playUiTap();
    camFlash = camFlash === 'auto' ? 'on' : (camFlash === 'on' ? 'off' : 'auto');
    if (!camRecording) applyCameraTorch(camFlash === 'on');
    syncCameraUi();
    camSetStatus(camFlash === 'auto' ? 'Flash: Auto' : (camFlash === 'on' ? 'Flash: On' : 'Flash: Off'), 1100);
}
function cycleCameraTimer() {
    playUiTap();
    camTimer = camTimer === 0 ? 3 : (camTimer === 3 ? 10 : 0);
    syncCameraUi();
    camSetStatus(camTimer === 0 ? 'Timer: Off' : `Timer: ${camTimer} seconds`, 1100);
}
function toggleCameraGrid() {
    playUiTap();
    camGrid = !camGrid;
    syncCameraUi();
}
function setCameraMode(mode) {
    playUiTap();
    if (!['photo', 'video', 'cinematic'].includes(mode)) return;
    if (camRecording) stopCameraRecording(false);
    camMode = mode;
    document.querySelectorAll('#cam-modes .cam-mode').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    const label = document.getElementById('cam-mode-label');
    if (label && mode === 'cinematic') {
        label.classList.remove('hidden');
        clearTimeout(label._hideTimer);
        label._hideTimer = setTimeout(() => label.classList.add('hidden'), 1700);
    } else if (label) {
        label.classList.add('hidden');
    }
    syncCameraUi();
}
function camFlashScreen(duration = 220) {
    const flash = document.getElementById('cam-flash');
    if (!flash) return;
    flash.classList.remove('fire');
    void flash.offsetWidth;
    flash.classList.add('fire');
    setTimeout(() => flash.classList.remove('fire'), duration);
}
function camRunWithTimer(callback) {
    if (camTimer <= 0) { callback(); return; }
    if (camCountdownActive) return;
    camCountdownActive = true;
    const el = document.getElementById('cam-countdown');
    let left = camTimer;
    el.textContent = String(left);
    el.classList.remove('hidden');
    camCountdownTimer = setInterval(() => {
        left--;
        if (left <= 0) {
            clearInterval(camCountdownTimer);
            camCountdownTimer = null;
            el.classList.add('hidden');
            camCountdownActive = false;
            callback();
        } else {
            el.textContent = String(left);
            el.classList.remove('pop');
            void el.offsetWidth;
            el.classList.add('pop');
        }
    }, 1000);
}
function drawCinematicVignette(ctx, w, h) {
    try {
        const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.72, 'rgba(0,0,0,0.10)');
        g.addColorStop(1, 'rgba(0,0,0,0.62)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    } catch (_) {}
}
function drawCameraFrame(canvas, cinematic) {
    const video = document.getElementById('camera-video');
    if (!video || !video.videoWidth) return false;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const sw = video.videoWidth / camZoom;
    const sh = video.videoHeight / camZoom;
    const sx = (video.videoWidth - sw) / 2;
    const sy = (video.videoHeight - sh) / 2;
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    if (camFacing === 'user') { ctx.translate(W, 0); ctx.scale(-1, 1); }
    try { ctx.filter = cinematic ? 'contrast(1.08) saturate(1.14) sepia(0.14) brightness(1.03)' : 'none'; } catch (_) {}
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, W, H);
    ctx.restore();
    if (cinematic) drawCinematicVignette(ctx, W, H);
    return true;
}
function takeCameraPhoto() {
    if (!camStream) { camSetStatus('Turn on the camera first'); camShowPermission(); return; }
    const video = document.getElementById('camera-video');
    if (!video.videoWidth) { camSetStatus('Camera is still starting'); return; }
    if (camFlash !== 'off') {
        camFlashScreen();
        applyCameraTorch(true);
        setTimeout(() => { if (!camRecording) applyCameraTorch(false); }, 260);
    }
    const canvas = document.getElementById('camera-canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    if (!drawCameraFrame(canvas, camMode === 'cinematic')) return;
    let dataUrl;
    try { dataUrl = canvas.toDataURL('image/jpeg', 0.82); } catch (e) { camSetStatus('Could not save this photo'); return; }
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    photos.unshift(dataUrl);
    if (savePhotosList(photos)) {
        camUpdateThumb();
        camSetStatus('Photo saved to Photos');
        triggerNotification('Photos', 'Photo saved to gallery', 'photos');
    }
}
async function startCameraRecording() {
    if (camRecording || !camStream) return;
    if (typeof MediaRecorder === 'undefined') { camSetStatus('Video recording is not supported by this browser'); return; }
    const videoTrack = camStream.getVideoTracks()[0];
    if (!videoTrack) { camSetStatus('No camera video track is available'); return; }

    camAudioStream = null;
    try { camAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) {}

    let recordStream;
    if (camMode === 'cinematic') {
        camCompositeCanvas = document.createElement('canvas');
        drawCinematicComposite();
        if (camCompositeCanvas.captureStream) {
            camCompositeStream = camCompositeCanvas.captureStream(30);
            camCompositeTimer = setInterval(drawCinematicComposite, 33);
            recordStream = new MediaStream([
                ...camCompositeStream.getVideoTracks(),
                ...(camAudioStream ? camAudioStream.getAudioTracks() : [])
            ]);
        } else {
            recordStream = new MediaStream([videoTrack, ...(camAudioStream ? camAudioStream.getAudioTracks() : [])]);
        }
    } else {
        recordStream = new MediaStream([videoTrack, ...(camAudioStream ? camAudioStream.getAudioTracks() : [])]);
    }

    const made = createCameraRecorder(recordStream);
    if (!made) {
        camSetStatus('Could not start video recording');
        camCleanupRecordingResources();
        return;
    }
    camMediaRecorder = made.recorder;
    const chosenMime = made.mime || 'video/webm';

    camRecChunks = [];
    camRecDiscard = false;
    camRecFinishPending = false;
    camMediaRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size) camRecChunks.push(ev.data); };
    camMediaRecorder.onstop = () => finishCameraRecording(chosenMime);
    camMediaRecorder.onerror = () => camSetStatus('Recording stopped due to an error');
    try { camMediaRecorder.start(1000); } catch (e) {
        camSetStatus('Could not start video recording');
        camCleanupRecordingResources();
        return;
    }
    camRecording = true;
    camRecStarted = Date.now();
    if (camFlash === 'on') applyCameraTorch(true);
    camFlashScreen(160);
    updateCameraRecIndicator();
    camRecTick = setInterval(updateCameraRecIndicator, 500);
    syncCameraUi();
    camSetStatus(camMode === 'cinematic' ? 'Cinematic recording started' : 'Video recording started', 1400);
}
function createCameraRecorder(stream) {
    const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (const t of types) {
        try {
            if (!MediaRecorder.isTypeSupported(t)) continue;
            return { recorder: new MediaRecorder(stream, { mimeType: t, videoBitsPerSecond: 4000000 }), mime: t };
        } catch (_) {  }
    }
    try {
        const recorder = new MediaRecorder(stream);
        return { recorder, mime: recorder.mimeType || 'video/webm' };
    } catch (_) {
        return null;
    }
}
function drawCinematicComposite() {
    const video = document.getElementById('camera-video');
    if (!camCompositeCanvas || !video || !video.videoWidth) return;
    const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.max(2, Math.round(video.videoWidth * scale));
    const h = Math.max(2, Math.round(video.videoHeight * scale));
    if (camCompositeCanvas.width !== w || camCompositeCanvas.height !== h) {
        camCompositeCanvas.width = w;
        camCompositeCanvas.height = h;
    }
    drawCameraFrame(camCompositeCanvas, true);
}
function updateCameraRecIndicator() {
    const time = document.getElementById('cam-rec-time');
    if (!time || !camRecording) return;
    const secs = Math.max(0, Math.floor((Date.now() - camRecStarted) / 1000));
    time.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
}
function camCleanupRecordingResources() {
    if (camRecTick) { clearInterval(camRecTick); camRecTick = null; }
    if (camCompositeTimer) { clearInterval(camCompositeTimer); camCompositeTimer = null; }
    if (camCompositeStream) { camCompositeStream.getTracks().forEach(t => t.stop()); camCompositeStream = null; }
    if (camAudioStream) { camAudioStream.getTracks().forEach(t => t.stop()); camAudioStream = null; }
    camCompositeCanvas = null;
    camMediaRecorder = null;
    camRecording = false;
    applyCameraTorch(false);
    syncCameraUi();
}
async function finishCameraRecording(mime) {
    if (camRecFinishPending) return;
    camRecFinishPending = true;
    const chunks = camRecChunks.splice(0);
    const discard = camRecDiscard;
    camCleanupRecordingResources();
    if (discard || !chunks.length) return;
    const blob = new Blob(chunks, { type: (mime || 'video/webm').split(';')[0] });
    if (!blob.size) return;
    try {
        await saveVideoBlob(blob);
        camUpdateThumb();
        camSetStatus('Video saved to Photos');
        triggerNotification('Photos', 'Video saved to gallery', 'photos');
    } catch (e) {
        camSetStatus('Could not save the video on this device');
    }
}
function stopCameraRecording(discard = false) {
    if (!camRecording || !camMediaRecorder) { camCleanupRecordingResources(); return; }
    camRecDiscard = discard;
    camRecording = false;
    if (camRecTick) { clearInterval(camRecTick); camRecTick = null; }
    syncCameraUi();
    try {
        if (camMediaRecorder.state !== 'inactive') camMediaRecorder.stop();
        else camCleanupRecordingResources();
    } catch (_) {
        camCleanupRecordingResources();
    }
}
function cameraShutter() {
    playUiTap();
    if (camCountdownActive) return;
    if (!camStream) { camShowPermission(); return; }
    if (camMode === 'photo') {
        camRunWithTimer(takeCameraPhoto);
    } else if (camRecording) {
        stopCameraRecording(false);
    } else {
        camRunWithTimer(() => { startCameraRecording(); });
    }
}
function capturePhotoToGallery() { cameraShutter(); }
function stopCameraStream() {
    if (camCountdownTimer) { clearInterval(camCountdownTimer); camCountdownTimer = null; }
    if (camCountdownActive) { camCountdownActive = false; const c = document.getElementById('cam-countdown'); if (c) c.classList.add('hidden'); }
    if (camRecording) stopCameraRecording(false);
    if (camCompositeTimer) { clearInterval(camCompositeTimer); camCompositeTimer = null; }
    if (camCompositeStream) { camCompositeStream.getTracks().forEach(t => t.stop()); camCompositeStream = null; }
    if (camAudioStream) { camAudioStream.getTracks().forEach(t => t.stop()); camAudioStream = null; }
    if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
    const video = document.getElementById('camera-video');
    if (video) video.srcObject = null;
    applyCameraTorch(false);
    syncCameraUi();
}
function savePhotosList(photos) {
    try {
        localStorage.setItem('zynkos_photos', JSON.stringify(photos.slice(0, 12)));
        return true;
    } catch (e) {
        triggerNotification('Photos', 'Photo storage is full. Delete some photos first.', 'photos');
        return false;
    }
}
function camUpdateThumb() {
    const img = document.getElementById('cam-last-thumb');
    if (!img) return;
    try {
        const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
        const safe = safeImageSrc(photos[0] || '');
        if (safe) { img.src = safe; img.style.display = 'block'; }
        else { img.removeAttribute('src'); img.style.display = 'none'; }
    } catch (_) {}
}
function openZynkMediaDb() {
    return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) { reject(new Error('IndexedDB is not supported')); return; }
        const req = indexedDB.open('zynkos-media', 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('videos')) db.createObjectStore('videos', { keyPath: 'id', autoIncrement: true });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('Could not open media storage'));
    });
}
async function saveVideoBlob(blob) {
    const db = await openZynkMediaDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('videos', 'readwrite');
        const req = tx.objectStore('videos').add({ blob, createdAt: Date.now(), type: blob.type || 'video/webm' });
        tx.oncomplete = () => { db.close(); resolve(req.result); };
        tx.onerror = () => { db.close(); reject(tx.error || new Error('Could not save video')); };
    });
}
async function getSavedVideos() {
    const db = await openZynkMediaDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('videos', 'readonly');
        const req = tx.objectStore('videos').getAll();
        req.onsuccess = () => { db.close(); resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt)); };
        req.onerror = () => { db.close(); reject(req.error || new Error('Could not read videos')); };
    });
}
async function deleteSavedVideo(id) {
    const db = await openZynkMediaDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('videos', 'readwrite');
        tx.objectStore('videos').delete(id);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error || new Error('Could not delete video')); };
    });
}
async function clearSavedVideos() {
    const db = await openZynkMediaDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('videos', 'readwrite');
        tx.objectStore('videos').clear();
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error || new Error('Could not clear videos')); };
    });
}

function safeImageSrc(src) {
    return typeof src === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src) ? src : '';
}

async function renderPhotosGallery() {
    const grid = document.getElementById('photos-grid');
    if (!grid) return;
    photoVideoUrls.forEach(url => { try { URL.revokeObjectURL(url); } catch (_) {} });
    photoVideoUrls = [];
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    let videos = [];
    try { videos = await getSavedVideos(); } catch (_) { videos = []; }
    if (!photos.length && !videos.length) {
        grid.innerHTML = '<div class="dim-text" style="grid-column:1/-1;">No photos yet. Open Camera or Sketchpad to save one!</div>';
        return;
    }
    grid.innerHTML = '';
    photos.forEach((src, idx) => {
        const safe = safeImageSrc(src);
        if (!safe) return;
        const img = document.createElement('img');
        img.src = safe;
        img.alt = 'Saved photo';
        img.style.cssText = 'width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:14px;border:1px solid rgba(255,255,255,0.2);cursor:pointer;';
        img.onclick = () => openPhotoLightbox(idx);
        grid.appendChild(img);
    });
    videos.forEach(video => {
        const blob = video.blob;
        if (!blob) return;
        const wrap = document.createElement('div');
        wrap.style.cssText = 'grid-column:1/-1;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:16px;padding:8px;display:flex;flex-direction:column;gap:8px;';
        const vid = document.createElement('video');
        vid.controls = true;
        vid.playsInline = true;
        vid.setAttribute('playsinline', '');
        const url = URL.createObjectURL(blob);
        photoVideoUrls.push(url);
        vid.src = url;
        vid.style.cssText = 'width:100%;max-height:340px;border-radius:12px;background:#000;';
        const foot = document.createElement('div');
        foot.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;';
        const cap = document.createElement('span');
        cap.className = 'dim-text';
        cap.textContent = `Video • ${new Date(video.createdAt || Date.now()).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
        const del = document.createElement('button');
        del.className = 'ios-link-btn';
        del.style.color = '#f87171';
        del.textContent = 'Delete';
        del.onclick = async () => {
            try { await deleteSavedVideo(video.id); } catch (_) {}
            renderPhotosGallery();
        };
        foot.append(cap, del);
        wrap.append(vid, foot);
        grid.appendChild(wrap);
    });
}

let selectedPhotoIndex = -1;
function openPhotoLightbox(index) {
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    if (!photos[index]) return;
    selectedPhotoIndex = index;
    const img = document.getElementById('photo-lightbox-img');
    img.src = photos[index];
    document.getElementById('photo-lightbox').classList.remove('hidden');
}
function deleteSelectedPhoto() {
    playUiTap();
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    if (selectedPhotoIndex < 0 || !photos[selectedPhotoIndex]) return;
    photos.splice(selectedPhotoIndex, 1);
    localStorage.setItem('zynkos_photos', JSON.stringify(photos));
    selectedPhotoIndex = -1;
    document.getElementById('photo-lightbox').classList.add('hidden');
    renderPhotosGallery();
}

async function clearPhotosGallery() {
    playUiTap();
    localStorage.removeItem('zynkos_photos');
    try { await clearSavedVideos(); } catch (_) {}
    camUpdateThumb();
    renderPhotosGallery();
}

let mediaRec = null, audioChunks = [];
async function toggleVoiceRecording() {
    playUiTap();
    const btn = document.getElementById('voice-rec-btn');
    const status = document.getElementById('voice-status');
    if (mediaRec && mediaRec.state === 'recording') {
        mediaRec.stop();
        btn.textContent = 'Start Recording';
        status.textContent = 'Saved recording';
        return;
    }
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunks = [];
        mediaRec = new MediaRecorder(stream);
        mediaRec.ondataavailable = (e) => audioChunks.push(e.data);
        mediaRec.onstop = () => {
            const blob = new Blob(audioChunks, { type: 'audio/webm' });
            const url = URL.createObjectURL(blob);
            const list = document.getElementById('voice-memos-list');
            const row = document.createElement('div');
            row.className = 'list-row';
            row.innerHTML = `<span>Memo ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><audio controls src="${url}" style="height:30px;max-width:180px;"></audio>`;
            list.prepend(row);
            stream.getTracks().forEach(t => t.stop());
        };
        mediaRec.start();
        btn.textContent = 'Stop Recording';
        status.textContent = 'Recording...';
    } catch (e) {
        status.textContent = 'Microphone access denied';
    }
}

function runTerminalCmd(e) {
    e.preventDefault();
    const input = document.getElementById('term-input');
    const out = document.getElementById('term-output');
    const cmd = input.value.trim();
    if (!cmd) return;
    playUiTap();
    input.value = '';
    const low = cmd.toLowerCase();
    let reply = `Unknown command: ${cmd}. Type "help".`;
    if (low === 'help') reply = 'Commands: help, whoami, status, date, clear, apps, echo [text], open [app]';
    else if (low === 'whoami') reply = currentUser ? `${currentUser.username} (${currentUser.zynk_email}) • ${currentUser.phone_number || ''}` : 'guest@zynkos.me';
    else if (low === 'status') reply = `ZynkOS 2.1.0 • Cloud: ${zynkCloudConnected ? 'Online' : 'Offline'}`;
    else if (low === 'date') reply = new Date().toString();
    else if (low === 'apps') reply = Object.keys(appMetaMap).join(', ');
    else if (low.startsWith('echo ')) reply = cmd.slice(5);
    else if (low === 'clear') { out.innerHTML = ''; return; }
    else if (low.startsWith('open ')) {
        const appName = low.slice(5).trim();
        if (appMetaMap[appName]) { openApp(appName); reply = `Launching ${appName}...`; }
    }
    const line1 = document.createElement('div');
    line1.style.cssText = 'margin-top:6px;color:#fff;';
    line1.textContent = `zynk@os:~$ ${cmd}`;
    const line2 = document.createElement('div');
    line2.textContent = reply;
    out.append(line1, line2);
    out.scrollTop = out.scrollHeight;
}

let sketchColor = '#ffffff', sketchDrawing = false, sketchWidth = 4;
function setSketchTool(color, width) { playUiTap(); sketchColor = color; sketchWidth = width; }
function setSketchBrushSize(width) { playUiTap(); sketchWidth = width; }
function clearSketchCanvas() { playUiTap(); const cvs = document.getElementById('sketch-canvas'); if (cvs) cvs.getContext('2d').clearRect(0, 0, cvs.width, cvs.height); }
function saveSketchToPhotos() {
    playUiTap();
    const cvs = document.getElementById('sketch-canvas');
    if (!cvs) return;
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    photos.unshift(cvs.toDataURL('image/png'));
    if (savePhotosList(photos)) triggerNotification('Photos', 'Drawing saved to Photos', 'photos');
}
(function initSketchPad() {
    const cvs = document.getElementById('sketch-canvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const pos = (e) => { const r = cvs.getBoundingClientRect(); const t = e.touches ? e.touches[0] : e; return { x: (t.clientX - r.left) * (cvs.width / r.width), y: (t.clientY - r.top) * (cvs.height / r.height) }; };
    const start = (e) => { sketchDrawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (e) => { if (!sketchDrawing) return; const p = pos(e); ctx.strokeStyle = sketchColor; ctx.lineWidth = sketchWidth; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const end = () => { sketchDrawing = false; };
    cvs.addEventListener('mousedown', start); cvs.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
    cvs.addEventListener('touchstart', start, { passive: true }); cvs.addEventListener('touchmove', move, { passive: true }); window.addEventListener('touchend', end);
})();
let notesData = JSON.parse(localStorage.getItem('zynkos_notes') || '[{"id":1,"title":"Welcome to ZynkOS","body":"Tap New to create notes saved automatically on your device."}]');
let activeNoteId = notesData[0]?.id || null;

function renderNotes() {
    const list = document.getElementById('notes-list');
    const editor = document.getElementById('note-editor-card');
    list.innerHTML = '';

    notesData.forEach(note => {
        const btn = document.createElement('button');
        btn.className = 'list-row';
        const t = document.createElement('span');
        t.textContent = note.title || 'Untitled Note';
        const b = document.createElement('span');
        b.className = 'dim-text';
        b.textContent = (note.body || '').slice(0, 22);
        btn.append(t, b);
        btn.onclick = () => {
            activeNoteId = note.id;
            document.getElementById('note-title-input').value = note.title;
            document.getElementById('note-body-input').value = note.body;
            editor.classList.remove('hidden');
        };
        list.appendChild(btn);
    });

    const current = notesData.find(n => n.id === activeNoteId);
    if (current) {
        editor.classList.remove('hidden');
        document.getElementById('note-title-input').value = current.title;
        document.getElementById('note-body-input').value = current.body;
    } else {
        editor.classList.add('hidden');
    }
}

function createNewNote() {
    playUiTap();
    const newNote = { id: Date.now(), title: 'New Note', body: '' };
    notesData.unshift(newNote);
    activeNoteId = newNote.id;
    localStorage.setItem('zynkos_notes', JSON.stringify(notesData));
    renderNotes();
}

function saveCurrentNote() {
    const note = notesData.find(n => n.id === activeNoteId);
    if (!note) return;
    note.title = document.getElementById('note-title-input').value;
    note.body = document.getElementById('note-body-input').value;
    localStorage.setItem('zynkos_notes', JSON.stringify(notesData));
    renderNotes();
}

function deleteCurrentNote() {
    playUiTap();
    notesData = notesData.filter(n => n.id !== activeNoteId);
    activeNoteId = notesData[0]?.id || null;
    localStorage.setItem('zynkos_notes', JSON.stringify(notesData));
    renderNotes();
}
renderNotes();

let calcCurrent = '0', calcPrev = null, calcOperator = null, calcResetNext = false;
let calcHistoryText = '', calcLastOp = null, calcLastOperand = null;

function calcOpSymbol(op) {
    return op === '+' ? '+' : (op === '-' ? '−' : (op === '*' ? '×' : (op === '/' ? '÷' : '')));
}
function calcNormalize(n) {
    if (typeof n !== 'number' || !isFinite(n)) return 'Error';
    if (n === 0) return '0';
    const abs = Math.abs(n);
    if (abs >= 1e13 || abs < 1e-9) {
        return n.toExponential(8).replace(/(\.\d*?)0+e/, '$1e').replace(/\.e/, 'e');
    }
    return String(Number(n.toPrecision(15)));
}
function fitCalcDisplay() {
    const el = document.getElementById('calc-display');
    if (!el) return;
    el.style.fontSize = '56px';
    let size = 56;
    while (size > 17 && el.scrollWidth > el.clientWidth + 1) {
        size -= 2;
        el.style.fontSize = size + 'px';
    }
}
function updateCalcDisplay() {
    const el = document.getElementById('calc-display');
    if (!el) return;
    el.textContent = calcCurrent;
    const hist = document.getElementById('calc-history');
    if (hist) hist.textContent = calcHistoryText;
    fitCalcDisplay();
}
function calcResetForInput() {
    if (calcCurrent === 'Error') { calcCurrent = '0'; calcPrev = null; calcOperator = null; calcLastOp = null; calcLastOperand = null; calcHistoryText = ''; }
}
function calcDigit(d) {
    playUiTap();
    calcResetForInput();
    if (calcResetNext || calcCurrent === '0') {
        calcCurrent = d;
        calcResetNext = false;
        calcLastOp = null;
        calcLastOperand = null;
    } else if (calcCurrent.replace(/[-.]/g, '').length < 16) {
        calcCurrent += d;
    }
    updateCalcDisplay();
}
function calcDot() {
    playUiTap();
    calcResetForInput();
    if (calcResetNext) { calcCurrent = '0.'; calcResetNext = false; calcLastOp = null; calcLastOperand = null; }
    else if (!calcCurrent.includes('.')) { calcCurrent += '.'; }
    updateCalcDisplay();
}
function calcClear() {
    playUiTap();
    calcCurrent = '0'; calcPrev = null; calcOperator = null; calcResetNext = false;
    calcHistoryText = ''; calcLastOp = null; calcLastOperand = null;
    updateCalcDisplay();
}
function calcBackspace() {
    playUiTap();
    if (calcCurrent === 'Error' || calcResetNext) return;
    calcCurrent = calcCurrent.slice(0, -1);
    if (calcCurrent === '' || calcCurrent === '-') calcCurrent = '0';
    updateCalcDisplay();
}
function calcSign() {
    playUiTap();
    if (calcCurrent === 'Error') { calcResetForInput(); updateCalcDisplay(); return; }
    if (calcCurrent === '0') return;
    calcCurrent = calcCurrent.startsWith('-') ? calcCurrent.slice(1) : '-' + calcCurrent;
    updateCalcDisplay();
}
function calcPercent() {
    playUiTap();
    if (calcCurrent === 'Error') { calcResetForInput(); updateCalcDisplay(); return; }
    const n = parseFloat(calcCurrent);
    if (!isFinite(n)) { calcClear(); return; }
    const value = (calcOperator && calcPrev !== null) ? (calcPrev * n / 100) : (n / 100);
    calcCurrent = calcNormalize(value);
    calcResetNext = false;
    updateCalcDisplay();
}
function calcOp(op) {
    playUiTap();
    if (calcCurrent === 'Error') return;
    if (calcOperator && !calcResetNext) calcEquals();
    calcPrev = parseFloat(calcCurrent);
    calcOperator = op;
    calcResetNext = true;
    calcLastOp = null;
    calcLastOperand = null;
    calcHistoryText = `${calcNormalize(calcPrev)} ${calcOpSymbol(op)}`;
    updateCalcDisplay();
}
function calcCalculate(a, op, b) {
    let res;
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*') res = a * b;
    else if (op === '/') res = b === 0 ? NaN : a / b;
    else return 'Error';
    return calcNormalize(res);
}
function calcEquals() {
    playUiTap();
    if (calcOperator === null && calcLastOp === null) return;
    const curr = parseFloat(calcCurrent);
    const op = calcOperator !== null ? calcOperator : calcLastOp;
    const prev = (calcOperator !== null && calcPrev !== null) ? calcPrev : curr;
    const second = calcOperator !== null ? curr : calcLastOperand;
    const result = calcCalculate(prev, op, second);
    calcHistoryText = `${calcNormalize(prev)} ${calcOpSymbol(op)} ${calcNormalize(second)} =`;
    if (calcOperator !== null) { calcLastOp = calcOperator; calcLastOperand = curr; }
    calcCurrent = result;
    calcOperator = null; calcPrev = null; calcResetNext = true;
    updateCalcDisplay();
}
document.addEventListener('keydown', (e) => {
    const win = document.getElementById('app-calculator');
    if (!win || win.classList.contains('hidden') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.target && e.target.closest && e.target.closest('#app-calculator button')) return;
    if (document.querySelector('#profile-modal:not(.hidden), #report-modal:not(.hidden), #levelup-overlay:not(.hidden), #app-switcher:not(.hidden)')) return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) { calcDigit(k); e.preventDefault(); }
    else if (k === '.') { calcDot(); e.preventDefault(); }
    else if (k === '+' || k === '-' || k === '*' || k === '/') { calcOp(k); e.preventDefault(); }
    else if (k === 'Enter' || k === '=') { calcEquals(); e.preventDefault(); }
    else if (k === 'Backspace') { calcBackspace(); e.preventDefault(); }
    else if (k === 'Escape' || k === 'Delete') { calcClear(); e.preventDefault(); }
    else if (k === '%') { calcPercent(); e.preventDefault(); }
});
window.addEventListener('resize', () => { if (!document.getElementById('app-calculator')?.classList.contains('hidden')) requestAnimationFrame(fitCalcDisplay); });

let calEvents = JSON.parse(localStorage.getItem('zynkos_events') || '[]');
function renderCalendar() {
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth(), today = now.getDate();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('cal-month-title').textContent = `${months[month]} ${year}`;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const grid = document.getElementById('cal-days-grid');
    grid.innerHTML = '';
    for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement('div'));
    for (let d = 1; d <= daysInMonth; d++) {
        const cell = document.createElement('div');
        cell.className = 'cal-day' + (d === today ? ' today' : '');
        cell.textContent = d;
        grid.appendChild(cell);
    }
    const evList = document.getElementById('cal-events-list');
    evList.innerHTML = '';
    calEvents.forEach((ev, idx) => {
        const row = document.createElement('button');
        row.className = 'list-row';
        const t = document.createElement('span');
        t.textContent = ev;
        const r = document.createElement('span');
        r.className = 'dim-text';
        r.textContent = 'Remove';
        row.append(t, r);
        row.onclick = () => { calEvents.splice(idx, 1); localStorage.setItem('zynkos_events', JSON.stringify(calEvents)); renderCalendar(); };
        evList.appendChild(row);
    });
    document.getElementById('w-cal-sub').textContent = calEvents.length ? `${calEvents.length} Event${calEvents.length > 1 ? 's' : ''} Saved` : 'No Events Today';
}
function addCalendarEvent() {
    const input = document.getElementById('cal-event-input');
    const val = input.value.trim();
    if (!val) return;
    playUiTap(); calEvents.push(val);
    localStorage.setItem('zynkos_events', JSON.stringify(calEvents));
    input.value = ''; renderCalendar();
}
renderCalendar();
const worldCities = [
    { name: 'New York', tz: 'America/New_York' }, { name: 'Chicago', tz: 'America/Chicago' },
    { name: 'Los Angeles', tz: 'America/Los_Angeles' }, { name: 'London', tz: 'Europe/London' },
    { name: 'Paris', tz: 'Europe/Paris' }, { name: 'Dubai', tz: 'Asia/Dubai' },
    { name: 'Tokyo', tz: 'Asia/Tokyo' }, { name: 'Sydney', tz: 'Australia/Sydney' }
];
function renderWorldClocks() {
    const list = document.getElementById('world-clocks-list');
    if (!list) return;
    const now = new Date();
    list.innerHTML = worldCities.map(c => `<div class="list-row dim"><span>${c.name}</span><span style="color:#fff;font-weight:600;font-size:18px;">${now.toLocaleTimeString([], { timeZone: c.tz, hour: 'numeric', minute: '2-digit' })}</span></div>`).join('');
}
renderWorldClocks();
setInterval(renderWorldClocks, 1000);

function switchClockTab(tab) {
    playUiTap();
    ['world', 'stopwatch', 'timer'].forEach(t => {
        document.getElementById('clk-tab-' + t).classList.toggle('active', t === tab);
        document.getElementById('clk-view-' + t).classList.toggle('hidden', t !== tab);
    });
}

let swRunning = false, swElapsedMs = 0, swInterval = null, swLaps = [];
function formatStopwatch(ms) {
    const totalSec = Math.floor(ms / 1000);
    return `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}.${String(Math.floor((ms % 1000) / 10)).padStart(2, '0')}`;
}
function toggleStopwatch() {
    playUiTap();
    if (swRunning) {
        clearInterval(swInterval); swRunning = false;
        document.getElementById('sw-toggle-btn').textContent = 'Start';
        document.getElementById('sw-lap-btn').textContent = 'Reset';
    } else {
        swRunning = true; const start = Date.now() - swElapsedMs;
        document.getElementById('sw-toggle-btn').textContent = 'Stop';
        document.getElementById('sw-lap-btn').textContent = 'Lap';
        swInterval = setInterval(() => { swElapsedMs = Date.now() - start; document.getElementById('sw-readout').textContent = formatStopwatch(swElapsedMs); }, 30);
    }
}
function lapOrResetStopwatch() {
    playUiTap();
    if (swRunning) {
        swLaps.unshift(formatStopwatch(swElapsedMs));
        document.getElementById('sw-laps-list').innerHTML = swLaps.map((l, i) => `<div class="list-row dim"><span>Lap ${swLaps.length - i}</span><span style="color:#fff;">${l}</span></div>`).join('');
    } else {
        swElapsedMs = 0; swLaps = []; document.getElementById('sw-readout').textContent = '00:00.00'; document.getElementById('sw-laps-list').innerHTML = '';
    }
}

let timerSeconds = 60, timerRunning = false, timerInterval = null;
function formatTimer(sec) { return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }
function setTimerSeconds(sec) {
    playUiTap(); clearInterval(timerInterval); timerRunning = false; timerSeconds = sec;
    document.getElementById('timer-readout').textContent = formatTimer(timerSeconds);
    document.getElementById('timer-toggle-btn').textContent = 'Start';
    updateIdlePillState();
}
function applyCustomTimer() {
    const mins = Math.max(0, parseInt(document.getElementById('custom-timer-min').value || '0', 10));
    const secs = Math.max(0, parseInt(document.getElementById('custom-timer-sec').value || '0', 10));
    const total = mins * 60 + secs;
    if (total > 0) setTimerSeconds(total);
}
function resetTimer() { setTimerSeconds(60); }
function toggleTimer() {
    playUiTap();
    if (timerRunning) {
        clearInterval(timerInterval); timerRunning = false;
        document.getElementById('timer-toggle-btn').textContent = 'Resume';
        updateIdlePillState();
    } else {
        if (timerSeconds <= 0) timerSeconds = 60;
        timerRunning = true;
        document.getElementById('timer-toggle-btn').textContent = 'Pause';
        diTimerPill.textContent = formatTimer(timerSeconds);
        updateIdlePillState();
        timerInterval = setInterval(() => {
            timerSeconds--;
            const formatted = formatTimer(Math.max(0, timerSeconds));
            document.getElementById('timer-readout').textContent = formatted;
            diTimerPill.textContent = formatted;
            if (timerSeconds <= 0) {
                clearInterval(timerInterval); timerRunning = false;
                document.getElementById('timer-toggle-btn').textContent = 'Start';
                updateIdlePillState();
                triggerNotification('Timer Complete', 'Your ZynkOS countdown has finished', 'clock');
            }
        }, 1000);
    }
}

let isSignUpMode = false;
let currentUser = JSON.parse(localStorage.getItem('zynkos_user') || 'null');
let savedPasscode = localStorage.getItem('zynkos_passcode') || '';
let enteredPin = '';

function applyAvatarClass(el, preset) {
    if (!el) return;
    Array.from(el.classList).forEach(c => { if (c.startsWith('grad-') || c.startsWith('fr-')) el.classList.remove(c); });
    const safe = /^(grad|fr)-[a-z]+$/.test(preset || '') ? preset : 'grad-blue';
    el.classList.add(safe);
}

function syncAccountAndSecurityUI() {
    const setDisplayName = document.getElementById('set-display-name');
    const setSubText = document.getElementById('set-sub-text');
    const setAvatar = document.getElementById('set-avatar');
    const acctAvatar = document.getElementById('acct-avatar');
    const authLoggedOut = document.getElementById('auth-logged-out');
    const authLoggedIn = document.getElementById('auth-logged-in');
    const passcodeLbl = document.getElementById('passcode-status-lbl');
    const lockNowBtn = document.getElementById('lock-now-btn');
    const removePassBtn = document.getElementById('remove-passcode-btn');

    if (currentUser) {
        const name = currentUser.display_name || currentUser.username || 'ZynkOS User';
        const zynkMail = currentUser.zynk_email || `${(currentUser.username || 'user').toLowerCase()}@zynkos.me`;
        const phoneNum = currentUser.phone_number || 'Assigning...';
        const preset = currentUser.avatar_preset || 'grad-blue';
        const initial = name[0].toUpperCase();

        setDisplayName.textContent = name;
        setSubText.textContent = `${zynkMail} • ${phoneNum}`;
        setAvatar.textContent = initial;
        acctAvatar.textContent = initial;
        applyAvatarClass(setAvatar, preset);
        applyAvatarClass(acctAvatar, preset);

        document.getElementById('acct-name').textContent = name;
        document.getElementById('acct-zynk-email').textContent = zynkMail;
        document.getElementById('acct-phone-number').textContent = phoneNum;
        document.getElementById('acct-email').textContent = currentUser.email || '';
        document.getElementById('edit-display-name').value = name;
        const myPhoneEl = document.getElementById('my-zynk-phone');
        if (myPhoneEl) myPhoneEl.textContent = phoneNum;

        authLoggedOut.classList.add('hidden');
        authLoggedIn.classList.remove('hidden');
    } else {
        setDisplayName.textContent = 'Sign in to ZynkOS';
        setSubText.textContent = 'ZynkOS ID, @zynkos.me, & Phone';
        setAvatar.textContent = 'Z';
        applyAvatarClass(setAvatar, 'grad-blue');
        authLoggedOut.classList.remove('hidden');
        authLoggedIn.classList.add('hidden');
    }

    if (savedPasscode) {
        passcodeLbl.textContent = 'On';
        removePassBtn.classList.remove('hidden');
        lockNowBtn.classList.toggle('hidden', !currentUser);
    } else {
        passcodeLbl.textContent = 'Off';
        removePassBtn.classList.add('hidden');
        lockNowBtn.classList.add('hidden');
    }

    if (typeof applyOwnCosmetics === 'function') applyOwnCosmetics();
}

async function selectAvatarPreset(preset) {
    playUiTap();
    if (!currentUser) return;
    currentUser.avatar_preset = preset;
    currentUser.frame = preset;
    if (typeof persistProfile === 'function') {
        await persistProfile();
    } else {
        localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
        syncAccountAndSecurityUI();
        if (typeof window.syncProfileSettingsToCloud === 'function') {
            await window.syncProfileSettingsToCloud({ avatar_preset: preset });
        }
    }
    triggerNotification('ZynkOS ID', 'Profile avatar updated', 'settings');
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function autoGrowChatInput() {
    const input = document.getElementById('chat-input');
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = Math.min(132, Math.max(24, input.scrollHeight)) + 'px';
}
function handleChatKey(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (typeof sendChatMessage === 'function') sendChatMessage(e);
    }
}
function chatFormat(before, after, mode) {
    const input = document.getElementById('chat-input');
    if (!input) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const v = input.value;
    if (mode === 'line') {
        const lineStart = v.lastIndexOf('\n', start - 1) + 1;
        input.value = v.slice(0, lineStart) + before + v.slice(lineStart);
        const pos = end + before.length;
        input.focus();
        input.setSelectionRange(pos, pos);
    } else {
        const sel = v.slice(start, end);
        input.value = v.slice(0, start) + before + sel + after + v.slice(end);
        input.focus();
        input.setSelectionRange(start + before.length, end + before.length);
    }
    autoGrowChatInput();
    if (typeof playUiTap === 'function') playUiTap();
}
function saveRememberPreference(checked) {
    try { localStorage.setItem('zynkos_remember', checked ? '1' : '0'); } catch (_) {}
}

function toggleAuthMode() {
    playUiTap();
    isSignUpMode = !isSignUpMode;
    const consentRow = document.getElementById('auth-consent-row');
    if (consentRow) consentRow.classList.toggle('hidden', !isSignUpMode);
    document.getElementById('auth-username').classList.toggle('hidden', !isSignUpMode);
    document.getElementById('auth-email').placeholder = isSignUpMode
        ? 'Your real email (for account recovery)'
        : 'Username, @zynkos.me, or Email';
    document.getElementById('auth-mode-title').textContent = isSignUpMode ? 'Create ZynkOS ID' : 'Sign In to ZynkOS';
    document.getElementById('auth-submit-btn').textContent = isSignUpMode ? 'Create ZynkOS ID' : 'Sign In';
    document.getElementById('auth-toggle-btn').textContent = isSignUpMode
        ? 'Already have a ZynkOS ID? Sign In'
        : 'Create a ZynkOS ID & @zynkos.me Email';
    const errBox = document.getElementById('auth-error');
    errBox.classList.add('hidden');
    errBox.style.color = '';
}

async function handleAuthSubmit() {
    playUiTap();
    const identifier = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    const username = document.getElementById('auth-username').value.trim();
    const errBox = document.getElementById('auth-error');

    if (!identifier || !password || (isSignUpMode && !username)) {
        errBox.textContent = 'Please fill in all fields.';
        errBox.classList.remove('hidden');
        return;
    }
    if (isSignUpMode) {
        const consent = document.getElementById('auth-consent');
        if (!consent || !consent.checked) {
            errBox.textContent = 'Please accept the Privacy Policy and Terms to create an account.';
            errBox.classList.remove('hidden');
            return;
        }
    }
    errBox.classList.add('hidden');
    const remBox = document.getElementById('auth-remember');
    saveRememberPreference(remBox ? remBox.checked : true);

    if (typeof window.supabaseAuthAction === 'function') {
        await window.supabaseAuthAction(isSignUpMode, identifier, password, username, { source: 'settings' });
    }
}

let gateAuthMode = 'signin';

function setGateMessage(text, kind = 'error') {
    const box = document.getElementById('gate-message');
    if (!box) return;
    box.textContent = text || '';
    box.classList.toggle('hidden', !text);
    box.classList.toggle('success', kind === 'success');
    box.setAttribute('role', kind === 'success' ? 'status' : 'alert');
}
function setGateAuthMode(mode) {
    gateAuthMode = mode === 'signup' ? 'signup' : 'signin';
    const signup = gateAuthMode === 'signup';
    const tabIn = document.getElementById('gate-tab-signin');
    const tabUp = document.getElementById('gate-tab-signup');
    if (tabIn) tabIn.classList.toggle('active', !signup);
    if (tabUp) tabUp.classList.toggle('active', signup);
    const user = document.getElementById('gate-username');
    if (user) user.classList.toggle('hidden', !signup);
    const consentRow = document.getElementById('gate-consent-row');
    if (consentRow) consentRow.classList.toggle('hidden', !signup);
    const ident = document.getElementById('gate-identifier');
    if (ident) ident.placeholder = signup ? 'Your real email (we send a verification link)' : 'Username, @zynkos.me, or Email';
    const pw = document.getElementById('gate-password');
    if (pw) {
        pw.placeholder = signup ? 'Password (at least 6 characters)' : 'Password';
        pw.autocomplete = signup ? 'new-password' : 'current-password';
    }
    const submit = document.getElementById('gate-submit-btn');
    if (submit) submit.textContent = signup ? 'Create Account' : 'Sign In';
    const resend = document.getElementById('gate-resend-btn');
    if (resend) resend.classList.add('hidden');
    setGateMessage('');
}
function showGateVerificationMessage(email) {
    const resend = document.getElementById('gate-resend-btn');
    if (resend) resend.classList.remove('hidden');
    setGateMessage(`We sent a verification link to ${email}. Open the link in that email, then sign in here. Check the spam folder too.`, 'success');
}
function setAuthGate(show) {
    const gate = document.getElementById('auth-gate');
    const locked = Boolean(show);
    document.body.classList.toggle('auth-locked', locked);
    if (gate) {
        gate.classList.toggle('hidden', !locked);
        gate.classList.toggle('visible', locked);
        gate.setAttribute('aria-hidden', String(!locked));
    }
    if (locked) {
        closeAppSwitcher();
        document.querySelectorAll('.app-window').forEach(win => { win.classList.add('hidden'); win.classList.remove('closing'); });
        document.body.classList.remove('app-open');
        openAppsStack = [];
        ['profile-modal', 'report-modal', 'levelup-overlay', 'app-switcher'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
        stopCameraStream();
        const lock = document.getElementById('lock-screen');
        if (lock) lock.classList.add('hidden', 'unlocked');
        sessionStorage.removeItem('zynkos_unlocked');
        setGateAuthMode(gateAuthMode || 'signin');
        const pw = document.getElementById('gate-password');
        if (pw) pw.value = '';
        const pending = sessionStorage.getItem('zynkos_pending_email');
        if (pending) showGateVerificationMessage(pending);
        const notice = sessionStorage.getItem('zynkos_auth_notice');
        if (notice) {
            sessionStorage.removeItem('zynkos_auth_notice');
            setGateMessage(notice, 'error');
            const r = document.getElementById('gate-resend-btn');
            if (r && notice.toLowerCase().includes('verif')) r.classList.remove('hidden');
        }
    } else if (savedPasscode && !sessionStorage.getItem('zynkos_unlocked')) {
        lockSystemNow();
    } else if (!weatherRequested) {
        weatherRequested = true;
        requestLiveWeather(false);
    }
}
window.setAuthGate = setAuthGate;
window.setGateAuthMode = setGateAuthMode;
window.showGateVerificationMessage = showGateVerificationMessage;
window.setGateMessage = setGateMessage;

async function handleGateAuthSubmit() {
    playUiTap();
    const signup = gateAuthMode === 'signup';
    const identifier = document.getElementById('gate-identifier').value.trim();
    const password = document.getElementById('gate-password').value;
    const username = document.getElementById('gate-username').value.trim();
    const resend = document.getElementById('gate-resend-btn');
    if (resend) resend.classList.add('hidden');
    if (!identifier || !password || (signup && !username)) {
        setGateMessage('Please fill in all fields.');
        return;
    }
    if (signup) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
            setGateMessage('Enter a real email address. We send the verification link there.');
            return;
        }
        if (!/^[a-z0-9_]{3,20}$/.test(username.toLowerCase())) {
            setGateMessage('Username must be 3 to 20 characters. Use letters, numbers or underscore.');
            return;
        }
        if (password.length < 6) {
            setGateMessage('Password must have at least 6 characters.');
            return;
        }
        const consent = document.getElementById('gate-consent');
        if (!consent || !consent.checked) {
            setGateMessage('Please accept the Privacy Policy and Terms to create an account.');
            return;
        }
    }
    setGateMessage('');
    const remBox = document.getElementById('gate-remember');
    saveRememberPreference(remBox ? remBox.checked : true);
    if (typeof window.supabaseAuthAction === 'function') {
        await window.supabaseAuthAction(signup, identifier, password, username, { source: 'gate' });
    }
}
window.handleGateAuthSubmit = handleGateAuthSubmit;
window.toggleAuthMode = toggleAuthMode;
window.handleAuthSubmit = handleAuthSubmit;

async function saveProfileDetails() {
    playUiTap();
    const newName = document.getElementById('edit-display-name').value.trim();
    if (!newName || !currentUser) return;
    currentUser.display_name = newName;
    localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
    syncAccountAndSecurityUI();
    if (typeof window.syncProfileSettingsToCloud === 'function') {
        await window.syncProfileSettingsToCloud({ display_name: newName });
    }
    triggerNotification('ZynkOS ID', 'Profile saved', 'settings');
}

async function deleteMyAccount() {
    playUiTap();
    if (!currentUser) return;
    const typed = prompt('This permanently deletes your account, messages and mail. Type DELETE to confirm.');
    if (typed !== 'DELETE') return;
    if (typeof window.deleteAccountOnServer !== 'function') {
        triggerNotification('ZynkOS ID', 'Account deletion is not connected', 'settings');
        return;
    }
    try {
        await window.deleteAccountOnServer();
    } catch (err) {
        triggerNotification('ZynkOS ID', 'Could not delete: ' + (err.message || 'try again'), 'settings');
        return;
    }
    await handleSignOut();
}

async function handleSignOut() {
    playUiTap();
    if (typeof window.supabaseSignOutAction === 'function') {
        await window.supabaseSignOutAction();
    } else {
        currentUser = null;
        localStorage.removeItem('zynkos_user');
        syncAccountAndSecurityUI();
        if (typeof setAuthGate === 'function') setAuthGate(true);
    }
}

function saveNewPasscode() {
    playUiTap();
    const val = document.getElementById('new-passcode-input').value.trim();
    if (!/^\d{4}$/.test(val)) {
        triggerNotification('Security', 'Passcode must be 4 digits', 'settings');
        return;
    }
    savedPasscode = val;
    localStorage.setItem('zynkos_passcode', val);
    document.getElementById('new-passcode-input').value = '';
    syncAccountAndSecurityUI();
    openApp('settings');
    triggerNotification('Security', 'Passcode Lock enabled', 'settings');
}

function removePasscode() {
    playUiTap();
    savedPasscode = '';
    localStorage.removeItem('zynkos_passcode');
    syncAccountAndSecurityUI();
    openApp('settings');
    triggerNotification('Security', 'Passcode Lock turned off', 'settings');
}

function lockSystemNow() {
    if (!savedPasscode) return;
    closeApp();
    enteredPin = '';
    updateLockDots();
    const lockScreen = document.getElementById('lock-screen');
    lockScreen.classList.remove('hidden', 'unlocked');
}

function updateLockDots() {
    document.querySelectorAll('#ls-dots span').forEach((dot, idx) => {
        dot.classList.toggle('filled', idx < enteredPin.length);
    });
}

function pressLockKey(digit) {
    playUiTap();
    if (enteredPin.length >= 4) return;
    enteredPin += digit;
    updateLockDots();

    if (enteredPin.length === 4) {
        setTimeout(() => {
            if (enteredPin === savedPasscode) {
                sessionStorage.setItem('zynkos_unlocked', '1');
                const lockScreen = document.getElementById('lock-screen');
                lockScreen.classList.add('unlocked');
                setTimeout(() => lockScreen.classList.add('hidden'), 320);
                enteredPin = '';
                updateLockDots();
            } else {
                const dotsWrap = document.getElementById('ls-dots');
                dotsWrap.classList.add('shake');
                document.getElementById('ls-prompt').textContent = 'Incorrect Passcode';
                setTimeout(() => {
                    dotsWrap.classList.remove('shake');
                    document.getElementById('ls-prompt').textContent = 'Enter ZynkOS Passcode';
                    enteredPin = '';
                    updateLockDots();
                }, 450);
            }
        }, 120);
    }
}

function deleteLockKey() {
    playUiTap();
    if (enteredPin.length > 0) {
        enteredPin = enteredPin.slice(0, -1);
        updateLockDots();
    }
}

if (systemTimezone !== 'auto') {
    const tzSel = document.getElementById('tz-selector');
    if (tzSel) tzSel.value = systemTimezone;
    document.getElementById('about-tz-val').textContent = systemTimezone.split('/')[1].replace('_', ' ');
}

function initUiState() {
    const soundLbl = document.getElementById('sound-status-lbl');
    if (soundLbl) soundLbl.textContent = soundEnabled ? 'On' : 'Off';
    const ccSound = document.getElementById('cc-sound');
    if (ccSound) ccSound.classList.toggle('active', soundEnabled);
    const ccDnd = document.getElementById('cc-dnd');
    if (ccDnd) ccDnd.classList.toggle('active', doNotDisturb);
    const lpmLbl = document.getElementById('lpm-status-lbl');
    if (lpmLbl) lpmLbl.textContent = lowPowerMode ? 'On' : 'Off';
    const range = document.getElementById('set-brightness-range');
    if (range) range.value = currentBrightness;
    const volFill = document.getElementById('cc-vol-fill');
    if (volFill) volFill.style.height = Math.round(masterVolume * 100) + '%';
}
initUiState();

camUpdateThumb();
syncAccountAndSecurityUI();
setGateAuthMode('signin');

function isLikelyProxiedPage() {
    if (window.self !== window.top) return true;
    const path = window.location.pathname.toLowerCase();
    return /https?:|%3a%2f|%2f%2f/.test(path) || /[?&](url|proxy|dest|target)=/i.test(window.location.search);
}
if ('serviceWorker' in navigator && !isLikelyProxiedPage()) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
}

let potatoMode = false;
let potatoRaf = null;
let potatoFrames = 0;
let potatoLastTick = 0;

function updatePotatoFpsLabel(text) {
    const el = document.getElementById('potato-fps');
    if (el) el.textContent = text;
}

function potatoTick(now) {
    if (!potatoMode) return;
    potatoFrames++;
    if (!potatoLastTick) potatoLastTick = now;
    if (now - potatoLastTick >= 1000) {
        const fps = Math.round((potatoFrames * 1000) / (now - potatoLastTick));
        updatePotatoFpsLabel(fps + ' FPS');
        potatoFrames = 0;
        potatoLastTick = now;
    }
    potatoRaf = requestAnimationFrame(potatoTick);
}

function applyPotatoMode(on) {
    potatoMode = Boolean(on);
    document.body.classList.toggle('potato-mode', potatoMode);
    const lbl = document.getElementById('potato-status-lbl');
    if (lbl) lbl.textContent = potatoMode ? 'On' : 'Off';
    if (potatoRaf) { cancelAnimationFrame(potatoRaf); potatoRaf = null; }
    potatoFrames = 0;
    potatoLastTick = 0;
    if (potatoMode) {
        updatePotatoFpsLabel('-- FPS');
        potatoRaf = requestAnimationFrame(potatoTick);
    } else {
        updatePotatoFpsLabel('Off');
    }
}

function togglePotatoMode() {
    playUiTap();
    const next = !potatoMode;
    try { localStorage.setItem('zynkos_potato', String(next)); } catch (_) {}
    applyPotatoMode(next);
    triggerNotification('Potato Mode', next ? 'On. Blur and animations are off for less lag.' : 'Off. Full visuals are back.', 'settings');
}

function initPotatoMode() {
    const saved = localStorage.getItem('zynkos_potato') === 'true';
    applyPotatoMode(saved);
}
initPotatoMode();

function openChangelog() {
    playUiTap();
    const modal = document.getElementById('changelog-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeChangelog() {
    playUiTap();
    const modal = document.getElementById('changelog-modal');
    if (modal) modal.classList.add('hidden');
}

let brokenReportBusy = false;

async function submitBrokenReport(kind, label, excerpt) {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Report', 'Sign in to report a broken game or link.', 'reports');
        return;
    }
    if (brokenReportBusy) return;
    if (typeof sbClient === 'undefined' || !sbClient) {
        triggerNotification('Report', 'Reports need a connection. Try again.', 'reports');
        return;
    }
    brokenReportBusy = true;
    playUiTap();
    const details = `Broken ${kind}: ${label} • Page: ${location.pathname}`.slice(0, 500);
    const { error } = await sbClient.from('reports').insert({
        reporter_id: currentUser.id,
        target_user_id: null,
        target_type: 'broken_link',
        target_id: location.pathname,
        target_excerpt: String(excerpt || label || '').slice(0, 200),
        reason: 'Broken game/link',
        details
    });
    brokenReportBusy = false;
    if (error) {
        triggerNotification('Report', error.message || 'Could not send the report. Try again.', 'reports');
        return;
    }
    triggerNotification('Report', 'Broken link reported to staff. Thank you!', 'reports');
    logActivity('report', `Reported a broken ${kind}: ${label}`);
}

function reportBrokenGame() {
    const titleEl = document.querySelector('#za-root .za-play-title');
    const title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '';
    const inGame = Boolean(title) && !/leaderboard/i.test(title);
    submitBrokenReport('game', inGame ? title : 'ZynkArcade', inGame ? title : 'ZynkArcade lobby or game list');
}

function reportBrokenLink(section, label) {
    submitBrokenReport('link', label || section || 'Link', `${section || 'Link'} - ${label || ''}`);
}

