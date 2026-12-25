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
let lowPowerMode = localStorage.getItem('zynkos_lpm') === 'true';
let currentBrightness = Math.max(25, Math.min(100, Number(localStorage.getItem('zynkos_brightness')) || 100));
let masterVolume = Math.max(0, Math.min(1, localStorage.getItem('zynkos_volume') == null ? 0.8 : Number(localStorage.getItem('zynkos_volume')) / 100));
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

const PIX_AUDIO = 'https://' + 'cd' + 'n.pixabay.com';
const tracks = [
    {
        title: 'Chill Lo-Fi Study',
        artist: 'ZynkOS Radio • Synthesized in-browser',
        bass: 110,
        chords: [[220, 261.63, 329.63, 392], [174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392], [164.81, 196, 246.94, 329.63]],
        lead: [659.25, 587.33, 523.25, 493.88, 523.25, 659.25, 783.99, 659.25]
    },
    {
        title: 'Midnight Rain Ambient',
        artist: 'ZynkOS Radio • Synthesized in-browser',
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
        url: PIX_AUDIO + '/download/audio/2026/11/16/audio_3906695995.mp3?filename=sub_clair-soft-ambient-634887.mp3',
        page: 'https://pixabay.com/music/ambient-soft-ambient-634887/',
        dur: 246
    },
    {
        title: 'Ambient Cinematic',
        artist: 'leberch • Pixabay',
        url: PIX_AUDIO + '/download/audio/2026/10/28/audio_b00b8dab00.mp3?filename=leberch-ambient-cinematic-628167.mp3',
        page: 'https://pixabay.com/music/ambient-ambient-cinematic-628167/',
        dur: 168
    },
    {
        title: 'Ambient Deep',
        artist: 'Sub_Clair • Pixabay',
        url: PIX_AUDIO + '/download/audio/2026/11/18/audio_14130b06b3.mp3?filename=sub_clair-ambient-deep-638950.mp3',
        page: 'https://pixabay.com/music/ambient-ambient-deep-638950/',
        dur: 220
    },
    {
        title: 'Calm Ambient Dreamscape',
        artist: 'morgan-ambient • Pixabay',
        url: PIX_AUDIO + '/download/audio/2026/05/05/audio_bedae80d67.mp3?filename=morgan-ambient-calm-ambient-dreamscape-529861.mp3',
        page: 'https://pixabay.com/music/ambient-calm-ambient-dreamscape-529861/',
        dur: 222
    },
    {
        title: 'Nature Ambient',
        artist: 'Sub_Clair • Pixabay',
        url: PIX_AUDIO + '/download/audio/2026/11/01/audio_e9caf821da.mp3?filename=sub_clair-nature-ambient-630127.mp3',
        page: 'https://pixabay.com/music/ambient-nature-ambient-630127/',
        dur: 233
    },
    {
        title: 'Relaxing Ambient',
        artist: 'AtlasAudio • Pixabay',
        url: PIX_AUDIO + '/download/audio/2026/11/04/audio_b31d8e159c.mp3?filename=atlasaudio-relaxing-ambient-631942.mp3',
        page: 'https://pixabay.com/music/ambient-relaxing-ambient-631942/',
        dur: 157
    },
    {
        title: 'Ambient Background',
        artist: 'AtlasAudio • Pixabay',
        url: PIX_AUDIO + '/download/audio/2026/08/31/audio_00cb7f6f10.mp3?filename=atlasaudio-ambient-background-594878.mp3',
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
    try { localStorage.setItem('zynkos_volume', String(Math.round(masterVolume * 100))); } catch (_) {}
    const fill = document.getElementById('cc-vol-fill');
    if (fill) fill.style.height = num + '%';
    const lbl = document.getElementById('cc-vol-pct');
    if (lbl) lbl.textContent = Math.round(num) + '%';
}

function playUiTap() {
    if (typeof hapticTap === 'function') hapticTap();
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
    try { localStorage.setItem('zynkos_lpm', String(lowPowerMode)); } catch (_) {}
    document.getElementById('lpm-status-lbl').textContent = lowPowerMode ? 'On' : 'Off';
    const ccLpm = document.getElementById('cc-lpm');
    if (ccLpm) ccLpm.classList.toggle('active', lowPowerMode);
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
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (!online) {
            wifiSvg.classList.add('sig-off');
            if (onlineVal) onlineVal.textContent = navigator.onLine ? 'Disconnected (ZynkOS)' : 'Offline / No Internet';
            if (typeVal) typeVal.textContent = navigator.onLine ? 'ZynkOS Cloud is off' : 'No Internet';
            if (speedVal) speedVal.textContent = '--';
            return;
        }
        if (onlineVal) onlineVal.textContent = 'Online';
        const eff = conn && conn.effectiveType ? String(conn.effectiveType).toLowerCase() : '';
        const dl = conn && typeof conn.downlink === 'number' ? conn.downlink : null;
        const rtt = conn && typeof conn.rtt === 'number' ? conn.rtt : null;
        if (typeVal) typeVal.textContent = eff ? eff.toUpperCase() : 'Wi-Fi / Online';
        if (speedVal) speedVal.textContent = dl != null && dl > 0 ? `${dl} Mbps` : 'Active';
        const slow = eff === 'slow-2g' || eff === '2g' || (rtt != null && rtt > 600) || (dl != null && dl > 0 && dl < 1.5);
        const med = eff === '3g' || (rtt != null && rtt > 250) || (dl != null && dl > 0 && dl < 5);
        if (slow) wifiSvg.classList.add('sig-low');
        else if (med) wifiSvg.classList.add('sig-med');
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
    if (typeof getPref === 'function' && !getPref('chargingSound')) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [1318.5, 1046.5, 1567.98, 1318.5, 2093, 1567.98];
    notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        const start = now + idx * 0.085;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.1 * masterVolume, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0004, start + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.95);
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
        document.body.classList.remove('battery-unavailable');
        if (playSound && charging && lastChargingState === false) {
            playChargingDing();
            triggerNotification('Charging', `${pct}% Charged`, 'settings');
        }
        lastChargingState = charging;
    }

    function markBatteryUnavailable() {
        document.body.classList.add('battery-unavailable');
        if (pctEl) pctEl.textContent = '--%';
        if (fillEl) fillEl.style.width = '0%';
        if (setEl) setEl.textContent = 'Not available';
        if (detailPct) detailPct.textContent = 'Not available';
        if (detailState) detailState.textContent = 'This browser does not share the battery level. On a laptop, use Chrome or Edge.';
    }

    if (typeof navigator.getBattery === 'function') {
        navigator.getBattery().then((battery) => {
            applyBattery(battery.level, battery.charging, false);
            battery.addEventListener('levelchange', () => applyBattery(battery.level, battery.charging, false));
            battery.addEventListener('chargingchange', () => applyBattery(battery.level, battery.charging, true));
        }).catch(markBatteryUnavailable);
    } else {
        markBatteryUnavailable();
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
    const use24 = typeof getPref === 'function' && getPref('clock24');
    const opts = use24 ? { hour: '2-digit', minute: '2-digit', hour12: false } : { hour: 'numeric', minute: '2-digit' };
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
    try { localStorage.setItem('zynkos_brightness', String(Math.round(num))); } catch (_) {}
    document.getElementById('brightness-overlay').style.opacity = darkness.toFixed(2);
    const range = document.getElementById('set-brightness-range');
    if (range) range.value = num;
    const fill = document.getElementById('cc-bright-fill');
    if (fill) fill.style.height = num + '%';
    const lbl = document.getElementById('cc-bright-pct');
    if (lbl) lbl.textContent = Math.round(num) + '%';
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
    const callLive = typeof callState !== 'undefined' && (callState === 'connected' || callState === 'outgoing' || callState === 'connecting');
    const callPill = document.getElementById('di-call-pill');
    if (callLive) {
        island.classList.add('live-pill');
        diLens.classList.add('hidden');
        diMiniArt.classList.add('hidden');
        diMiniEq.classList.add('hidden');
        diTimerPill.classList.add('hidden');
        if (callPill) callPill.classList.remove('hidden');
        return;
    }
    if (callPill) callPill.classList.add('hidden');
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

let islandConfirmResolve = null;
let islandConfirmTimer = null;

function islandConfirm(title, body, okLabel, denyLabel, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
        if (islandConfirmResolve) { const prev = islandConfirmResolve; islandConfirmResolve = null; prev(false); }
        clearTimeout(notifTimeout);
        clearTimeout(islandConfirmTimer);
        islandConfirmResolve = resolve;
        const kicker = document.getElementById('di-confirm-kicker');
        const titleEl = document.getElementById('di-confirm-title');
        const bodyEl = document.getElementById('di-confirm-body');
        const ok = document.getElementById('di-confirm-ok');
        const deny = document.getElementById('di-confirm-deny');
        if (kicker) kicker.textContent = opts.kicker || 'ZYNKOS • CONFIRM';
        if (titleEl) titleEl.textContent = title || 'Are you sure?';
        if (bodyEl) bodyEl.textContent = body || '';
        if (ok) ok.textContent = okLabel || 'Confirm';
        if (deny) deny.textContent = denyLabel || 'Deny';
        island.classList.remove('notif-open', 'music-open', 'call-open', 'live-pill');
        island.classList.add('confirm-open');
        islandConfirmTimer = setTimeout(() => islandConfirmAnswer(false), 12000);
    });
}

function islandConfirmAnswer(answer) {
    if (!island.classList.contains('confirm-open')) return;
    clearTimeout(islandConfirmTimer);
    islandConfirmTimer = null;
    island.classList.remove('confirm-open');
    const resolve = islandConfirmResolve;
    islandConfirmResolve = null;
    resetIsland();
    if (answer) playUiTap();
    if (resolve) resolve(Boolean(answer));
}

function resetIsland() {
    island.classList.remove('notif-open', 'music-open', 'call-open', 'confirm-open');
    if (typeof restoreCallIsland === 'function') { restoreCallIsland(); return; }
    updateIdlePillState();
}

function triggerNotification(title, body, targetApp = 'messages', forceDevice = false) {
    clearTimeout(notifTimeout);
    lastNotifApp = targetApp;
    playChime();

    notifHistory.unshift({ title, body, time: Date.now(), app: targetApp });
    notifHistory = notifHistory.slice(0, 25);
    try { localStorage.setItem('zynkos_notifs', JSON.stringify(notifHistory)); } catch (_) {}
    renderNotifHistory();
    if (typeof renderLockNotifs === 'function') renderLockNotifs();

    if (typeof isNotifAllowed === 'function' && !isNotifAllowed(targetApp)) return;
    if (doNotDisturb) return;
    if (typeof window.notifyDevice === 'function') { try { window.notifyDevice(title, body, targetApp, forceDevice); } catch (_) {} }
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
    if (e.target && e.target.closest && e.target.closest('.di-confirm-view')) return;
    if (island.classList.contains('confirm-open')) return;
    if (typeof callState !== 'undefined' && callState !== 'idle' && callState !== 'incoming') {
        if (!e.target.closest('button') && typeof expandCallFromIsland === 'function') expandCallFromIsland();
        return;
    }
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
    ['weather-hourly-wrap', 'weather-daily-wrap', 'weather-details-wrap'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
}

function decodeWmoCode(code) {
    if (code === 0) return 'Clear Sky';
    if (code === 1) return 'Mainly Clear';
    if (code === 2) return 'Partly Cloudy';
    if (code === 3) return 'Overcast';
    if (code === 45 || code === 48) return 'Fog';
    if (code >= 51 && code <= 57) return 'Drizzle';
    if (code === 61) return 'Light Rain';
    if (code === 63) return 'Rain';
    if (code === 65) return 'Heavy Rain';
    if (code === 66 || code === 67) return 'Freezing Rain';
    if (code >= 71 && code <= 77) return 'Snow';
    if (code >= 80 && code <= 82) return 'Rain Showers';
    if (code === 85 || code === 86) return 'Snow Showers';
    if (code === 95) return 'Thunderstorm';
    if (code >= 96) return 'Thunderstorm with Hail';
    return 'Weather';
}

function weatherEmoji(code, isDay = true) {
    if (code === 0) return isDay ? '☀️' : '🌙';
    if (code === 1) return isDay ? '🌤️' : '🌙';
    if (code === 2) return '⛅';
    if (code === 3) return '☁️';
    if (code === 45 || code === 48) return '🌫️';
    if (code >= 51 && code <= 57) return '🌦️';
    if (code >= 61 && code <= 67) return '🌧️';
    if (code >= 71 && code <= 77) return '❄️';
    if (code >= 80 && code <= 82) return '🌦️';
    if (code === 85 || code === 86) return '🌨️';
    if (code >= 95) return '⛈️';
    return '🌤️';
}

function weatherCompass(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const n = Number(deg);
    if (!isFinite(n)) return '';
    return dirs[Math.round(n / 45) % 8];
}

function renderWeatherForecast(wData, city) {
    const cur = wData.current;
    const temp = Math.round(cur.temperature_2m) + '°';
    const desc = decodeWmoCode(cur.weather_code);

    document.getElementById('w-weather-city').textContent = city.toUpperCase();
    document.getElementById('w-weather-temp').textContent = temp;
    document.getElementById('w-weather-desc').textContent = desc;
    document.getElementById('weather-loc-name').textContent = city;
    document.getElementById('weather-big-temp').textContent = temp;
    document.getElementById('weather-big-desc').textContent = weatherEmoji(cur.weather_code, cur.is_day !== 0) + ' ' + desc;
    const feels = cur.apparent_temperature != null ? `Feels like ${Math.round(cur.apparent_temperature)}° • ` : '';
    document.getElementById('weather-wind-hum').textContent = `${feels}Wind: ${Math.round(cur.wind_speed_10m)} mph • Humidity: ${cur.relative_humidity_2m}%`;
    document.getElementById('weather-enable-btn').classList.add('hidden');

    const hourly = wData.hourly || {};
    const hTimes = hourly.time || [];
    let startIdx = hTimes.findIndex(t => new Date(t).getTime() >= Date.now() - 30 * 60 * 1000);
    if (startIdx < 0) startIdx = 0;
    const hourCards = [];
    for (let i = startIdx; i < Math.min(startIdx + 24, hTimes.length); i++) {
        const d = new Date(hTimes[i]);
        const lab = i === startIdx ? 'Now' : d.toLocaleTimeString([], { hour: 'numeric' });
        const pop = hourly.precipitation_probability ? hourly.precipitation_probability[i] : null;
        const h = d.getHours();
        hourCards.push(`<div class="weather-hour-card ${i === startIdx ? 'now' : ''}"><div class="weather-hour-lab">${lab}</div><div class="weather-emoji">${weatherEmoji(hourly.weather_code ? hourly.weather_code[i] : 0, h >= 7 && h < 20)}</div><div class="weather-hour-temp">${Math.round(hourly.temperature_2m[i])}°</div>${pop != null ? `<div class="weather-hour-pop">💧 ${Math.round(pop)}%</div>` : ''}</div>`);
    }
    if (hourCards.length) {
        document.getElementById('weather-hourly').innerHTML = hourCards.join('');
        document.getElementById('weather-hourly-wrap').classList.remove('hidden');
    }

    const daily = wData.daily || {};
    const dTimes = daily.time || [];
    const lows = (daily.temperature_2m_min || []).map(Number).filter(isFinite);
    const highs = (daily.temperature_2m_max || []).map(Number).filter(isFinite);
    const minAll = lows.length ? Math.min(...lows) : 0;
    const maxAll = highs.length ? Math.max(...highs) : 1;
    const span = Math.max(1, maxAll - minAll);
    const dayRows = dTimes.map((t, i) => {
        const d = new Date(t + 'T12:00:00');
        const name = i === 0 ? 'Today' : d.toLocaleDateString([], { weekday: 'short' });
        const lo = Math.round(daily.temperature_2m_min[i]);
        const hi = Math.round(daily.temperature_2m_max[i]);
        const left = Math.max(0, Math.min(92, Math.round(((lo - minAll) / span) * 100)));
        const width = Math.max(8, Math.min(100 - left, Math.round(((hi - lo) / span) * 100)));
        const pop = daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : null;
        return `<div class="weather-day-row"><div><div class="weather-day-name">${name}</div>${pop != null ? `<div class="weather-day-pop">💧 ${Math.round(pop)}%</div>` : ''}</div><div class="weather-emoji">${weatherEmoji(daily.weather_code ? daily.weather_code[i] : 0)}</div><div class="weather-day-bar"><i style="margin-left:${left}%;width:${width}%"></i></div><div class="weather-day-temps">${hi}° <span>${lo}°</span></div></div>`;
    });
    if (dayRows.length) {
        document.getElementById('weather-daily').innerHTML = dayRows.join('');
        document.getElementById('weather-daily-wrap').classList.remove('hidden');
    }

    const card = (label, value, sub) => `<div class="weather-detail-card"><small>${label}</small><b>${value}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
    const sun = (iso) => iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '--';
    const uvVal = daily.uv_index_max && daily.uv_index_max[0] != null ? Number(daily.uv_index_max[0]) : null;
    const uvLabel = uvVal == null ? '' : uvVal < 3 ? 'Low' : uvVal < 6 ? 'Moderate' : uvVal < 8 ? 'High' : uvVal < 11 ? 'Very high' : 'Extreme';
    const todayPop = daily.precipitation_probability_max && daily.precipitation_probability_max[0] != null ? Math.round(daily.precipitation_probability_max[0]) + '%' : '--';
    const details = [
        card('FEELS LIKE', cur.apparent_temperature != null ? Math.round(cur.apparent_temperature) + '°' : '--', 'How it feels outside'),
        card('HUMIDITY', Math.round(cur.relative_humidity_2m) + '%', 'Moisture in the air'),
        card('WIND', Math.round(cur.wind_speed_10m) + ' mph ' + weatherCompass(cur.wind_direction_10m), cur.wind_gusts_10m != null ? 'Gusts up to ' + Math.round(cur.wind_gusts_10m) + ' mph' : 'Current wind'),
        card('CHANCE OF RAIN', todayPop, 'Today'),
        card('PRECIPITATION', cur.precipitation != null ? Number(cur.precipitation).toFixed(2) + ' in' : '--', 'Right now'),
        card('CLOUD COVER', cur.cloud_cover != null ? Math.round(cur.cloud_cover) + '%' : '--', 'Sky coverage'),
        card('UV INDEX', uvVal != null ? Math.round(uvVal) : '--', uvLabel || 'Sun strength'),
        card('PRESSURE', cur.pressure_msl != null ? Math.round(cur.pressure_msl) + ' hPa' : '--', 'Sea level'),
        card('SUNRISE', sun(daily.sunrise && daily.sunrise[0]), 'Today'),
        card('SUNSET', sun(daily.sunset && daily.sunset[0]), 'Today')
    ];
    document.getElementById('weather-details').innerHTML = details.join('');
    document.getElementById('weather-details-wrap').classList.remove('hidden');
}

let weatherBusy = false;
function requestLiveWeather(userInitiated = false) {
    if (userInitiated) playUiTap();
    if (!('geolocation' in navigator)) {
        setWeatherUnavailable('Geolocation not supported by browser');
        return;
    }
    if (weatherBusy) return;
    weatherBusy = true;
    document.getElementById('weather-big-desc').textContent = 'Locating...';
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            const lat = pos.coords.latitude.toFixed(4);
            const lon = pos.coords.longitude.toFixed(4);
            try {
                const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
                    + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m'
                    + '&hourly=temperature_2m,weather_code,precipitation_probability'
                    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max'
                    + '&timezone=auto&forecast_days=7&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch';
                const [wRes, gRes] = await Promise.all([
                    fetch(wUrl),
                    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, { headers: { 'Accept': 'application/json' } })
                ]);
                if (!wRes.ok) throw new Error('Weather service error');
                const wData = await wRes.json();
                let gData = {};
                try { if (gRes.ok) gData = await gRes.json(); } catch (_) {}
                const city = gData?.address?.city || gData?.address?.town || gData?.address?.village || gData?.address?.county || 'Local Area';
                if (!wData.current) throw new Error('No current weather data');
                renderWeatherForecast(wData, city);
                weatherBusy = false;
            } catch (e) {
                weatherBusy = false;
                setWeatherUnavailable('Weather service unreachable');
            }
        },
        () => {
            weatherBusy = false;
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
    dashboard: { name: 'Dashboard', grad: 'dash-grad', svg: '<path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>' },
    profile: { name: 'ZynkID', grad: 'id-grad', svg: '<path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>' },
    admin: { name: 'Admin Panel', grad: 'admin-grad', svg: '<path d="M12 2L4 5v6c0 5.25 3.4 9.74 8 11 4.6-1.26 8-5.75 8-11V5l-8-3zm-1 14l-3.5-3.5 1.4-1.4L11 13.2l4.6-4.6 1.4 1.4L11 16z"/>' },
    reports: { name: 'Staff Desk', grad: 'report-grad', svg: '<path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z"/>' },
    beta: { name: 'Beta Lab', grad: 'beta-grad', svg: '<path d="M9 2h6v2h-1v4.6l4.7 8.2A3 3 0 0 1 16.1 21H7.9a3 3 0 0 1-2.6-4.2L10 8.6V4H9V2zm2 8.2-3.1 5.4h8.2L13 10.2V4h-2v6.2z"/>' },
    messages: { name: 'zMessages', grad: 'msg-grad', svg: '<path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>' },
    mail: { name: 'ZynkMail', grad: 'mail-grad', svg: '<path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>' },
    phone: { name: 'Phone', grad: 'phone-grad', svg: '<path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>' },
    browser: { name: 'ZynkBrowser', grad: 'safari-grad', svg: '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19z"/>' },
    appstore: { name: 'App Store', grad: 'store-grad', svg: '<path d="M12 3L4 19h3l1.5-3h7l1.5 3h3L12 3zm-2.2 10L12 8.4 14.2 13H9.8z"/>' },
    files: { name: 'Files', grad: 'files-grad', svg: '<path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>' },
    cosmetics: { name: 'Cosmetics', grad: 'cosmetics-grad', svg: '<path d="M12 2l2.4 5.4L20 8l-4 3.8.9 5.7L12 14.8 7.1 17.5 8 11.8 4 8l5.6-.6L12 2z"/>' },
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

const STORE_APP_IDS = ['dashboard', 'files', 'cosmetics', 'messages', 'mail', 'phone', 'browser', 'arcade', 'profile', 'weather', 'notes', 'calculator', 'calendar', 'clock', 'music', 'camera', 'photos', 'voicememos', 'terminal', 'sketch', 'beta'];
const STORE_SUBS = { dashboard: 'Daily rewards, streaks, boosts and announcements', files: 'zCloud Drive, Photos, Apps and Recents', cosmetics: 'Frames, colors and paid animated wallpapers', messages: 'Chat, DMs and group rooms', mail: 'Your @zynkos.me inbox', phone: 'Voice calls, FaceTime and keypad', browser: 'DuckDuckGo search, AI overview and in-app pages', arcade: '26 games, including Zynk: Core Protocol, the official ZynkOS game', profile: 'Level, quests and shop', weather: 'Live local forecast', notes: 'Quick notes like iOS Notes', calculator: 'Fast calculator with history', calendar: 'Events and reminders', clock: 'World clock, timer, stopwatch', music: 'Lo-Fi radio and real Pixabay ambient tracks', camera: 'Photos, video and cinematic', photos: 'Your gallery on this device', voicememos: 'Record voice notes', terminal: 'ZynkOS commands', sketch: 'Draw and save to Photos or Files', beta: 'Beta Tester feedback lab' };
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
    const installed = typeof isAppInstalled === 'function' ? isAppInstalled(id) : true;
    return `<div class="as-row-wrap">
        <button class="as-row" onclick="storeOpenApp('${id}')">
            <span class="app-squircle ${meta.grad} as-icon"><svg viewBox="0 0 24 24" fill="white">${meta.svg}</svg></span>
            <span class="as-row-text"><b>${escapeHtml(meta.name)}</b><small>${escapeHtml(STORE_SUBS[id] || 'ZynkOS app')}</small></span>
            <span class="as-get">${installed ? 'OPEN' : 'GET'}</span>
        </button>
        <button class="as-save-btn" title="Save app to Files" aria-label="Save app to Files" onclick="saveAppToFiles('${id}')"><i class="fi fi-rr-folder-download"></i></button>
    </div>`;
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
        const hero = `<div class="as-hero" onclick="openApp('arcade'); if (window.ZA) ZA.play('zynk-core-protocol')">
            <div class="as-hero-kicker">OFFICIAL ZYNKOS GAME</div>
            <div class="as-hero-title">Zynk: Core Protocol</div>
            <div class="as-hero-sub">Pilot the Zynk core, purge corruption and break the Kernel Warden across 10 sectors.</div>
            <span class="as-get light">PLAY</span>
        </div>`;
        const card2 = `<div class="as-card" onclick="openApp('arcade')">
            <div class="as-card-emoji"><i class="fi fi-rr-gamepad"></i></div>
            <div class="as-card-text"><b>26 arcade games</b><small>Zynk: Core Protocol plus chess, checkers, UNO-style cards, Connect Four, 2048, hangman, minesweeper and more. Most games have their own leaderboard.</small></div>
            <span class="as-get">OPEN</span>
        </div>`;
        const card3 = `<div class="as-card" onclick="openApp('music')">
            <div class="as-card-emoji"><i class="fi fi-rr-music"></i></div>
            <div class="as-card-text"><b>Pixabay Ambient</b><small>Seven real ambient tracks from Pixabay, now inside ZynkOS Music.</small></div>
            <span class="as-get">OPEN</span>
        </div>`;
        body.innerHTML = `<div class="as-section-title">Today</div>${hero}${card2}${card3}
            <div class="as-section-title">Popular Apps</div>
            <div class="as-list">${STORE_APP_IDS.slice(0, 12).filter(storeAllowed).map(storeRowHtml).join('')}</div>`;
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
    const featured = games.find(g => g.official) || games.find(g => g.external);
    const featOfficial = Boolean(featured && featured.official);
    body.innerHTML = `
        <div class="as-hero arcade" onclick="openApp('arcade'); if (window.ZA) ZA.play('${featured ? featured.id : 'zynk-core-protocol'}')">
            <div class="as-hero-kicker">${featOfficial ? 'OFFICIAL GAME • FREE' : 'GET • FREE'}</div>
            <div class="as-hero-title">${featured ? (featured.logo ? '<span class="as-hero-logo">' + featured.logo + '</span> ' : '<i class="fi ' + featured.icon + '"></i> ') + escapeHtml(featured.name) : 'ZynkArcade'}</div>
            <div class="as-hero-sub">${featOfficial ? 'The official ZynkOS game. 10 sectors, two Kernel Wardens and a custom logo.' : 'Animal Crossing - Wild World (USA). Runs inside the arcade.'}</div>
            <span class="as-get light">${featOfficial ? 'PLAY' : 'GET'}</span>
        </div>
        <div class="as-section-title">Arcade Games (${games.length})</div>
        <div class="as-list">${games.map(g => `<button class="as-row" onclick="openApp('arcade'); if (window.ZA) ZA.play('${g.id}')">
            <span class="as-icon as-game-icon" style="background:${g.tint}">${g.logo ? g.logo : '<i class="fi ' + g.icon + '"></i>'}</span>
            <span class="as-row-text"><b>${escapeHtml(g.name)}</b><small>${escapeHtml(g.desc)}</small></span>
            <span class="as-get">${g.external ? 'GET' : 'PLAY'}</span>
        </button>`).join('')}</div>
        <div class="mini-note" style="margin-top:10px;">Pick PLAY to open a game. Every arcade game has levels and its own leaderboard inside ZynkArcade. GET opens external web games.</div>`;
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
    if (document.body.classList.contains('home-editing')) return;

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
    if (typeof canSeeAppId === 'function' && !canSeeAppId(appId)) return;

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
            target.classList.remove('chat-open');
            if (typeof refreshMessagesApp === 'function') refreshMessagesApp();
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
        if (appId === 'dashboard' && typeof renderDashboard === 'function') renderDashboard();
        if (appId === 'profile' && typeof renderProfileApp === 'function') renderProfileApp();
        if (appId === 'admin' && typeof renderAdminApp === 'function') renderAdminApp();
        if (appId === 'reports') {
            const rb = document.getElementById('reports-badge');
            if (rb) rb.classList.add('hidden');
            if (typeof refreshStaffDesk === 'function') refreshStaffDesk();
            else if (typeof loadReports === 'function') loadReports();
        }
        if (appId === 'appstore') renderAppStore();
        if (appId === 'arcade' && window.ZA && typeof window.ZA.onAppOpen === 'function') window.ZA.onAppOpen();
        if (appId === 'beta' && typeof renderBetaApp === 'function') renderBetaApp();
        if (appId === 'messages' && typeof autoGrowChatInput === 'function') requestAnimationFrame(autoGrowChatInput);
        if (appId === 'phone') {
            if (typeof loadPhoneDirectory === 'function') loadPhoneDirectory();
            if (typeof syncPhoneAppView === 'function') syncPhoneAppView();
        }
        if (appId === 'files' && typeof renderFilesApp === 'function') renderFilesApp();
        if (appId === 'weather' && typeof requestLiveWeather === 'function') { weatherRequested = true; requestLiveWeather(false); }
        if (appId === 'cosmetics' && typeof renderCosmeticsApp === 'function') renderCosmeticsApp();
        if (appId === 'notes' && typeof openNotesApp === 'function') openNotesApp();
        if (appId === 'camera' && !camStream) startCameraStream();
        if (appId === 'browser' && typeof browserAppOpen === 'function') browserAppOpen();
        if (typeof onPresenceContextChange === 'function') onPresenceContextChange();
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
        if (subId === 'notifications' && typeof renderNotifSettings === 'function') renderNotifSettings();
        if (subId === 'storage' && typeof renderStorageSettings === 'function') renderStorageSettings();
        if (subId === 'about' && typeof renderAboutDevice === 'function') renderAboutDevice();
        if (subId === 'credits' && typeof renderCreditsPage === 'function') renderCreditsPage(true);
        if (typeof onPresenceContextChange === 'function') onPresenceContextChange();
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
    setTimeout(() => { if (typeof onPresenceContextChange === 'function') onPresenceContextChange(); }, 400);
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
let barStartY = 0, barStartX = 0, barActive = false;
function handleHomeBarStart(y, x) { barStartY = y; barStartX = x || 0; barActive = true; }
function handleHomeBarEnd(y, x) {
    if (!barActive) return;
    barActive = false;
    const dy = y - barStartY;
    const dx = Math.abs((x || 0) - barStartX);
    const switcherOpen = !document.getElementById('app-switcher').classList.contains('hidden');
    if (switcherOpen) { if (dy > 24) closeAppSwitcher(); return; }
    if (document.body.classList.contains('home-editing')) return;
    const appOpen = Boolean(document.querySelector('.app-window:not(.hidden)'));
    if (!appOpen) {
        if (dy < -70 && dx < 60 && openAppsStack.length) openAppSwitcher();
        return;
    }
    if (dy < -34 && dx < 80) openAppSwitcher();
    else if (Math.abs(dy) < 16) closeApp();
}
homeBar.addEventListener('touchstart', (e) => handleHomeBarStart(e.touches[0].clientY, e.touches[0].clientX), { passive: true });
homeBar.addEventListener('touchend', (e) => handleHomeBarEnd(e.changedTouches[0].clientY, e.changedTouches[0].clientX));
homeBar.addEventListener('mousedown', (e) => handleHomeBarStart(e.clientY, e.clientX));
window.addEventListener('mouseup', (e) => { if (barActive) handleHomeBarEnd(e.clientY, e.clientX); });

window.applyWallpaperClass = function(wallClass) {
    const valid = /^wall-[a-z-]+$/;
    Array.from(document.body.classList).forEach(c => { if (c.startsWith('wall-')) document.body.classList.remove(c); });
    if (valid.test(wallClass)) document.body.classList.add(wallClass);
    const paper = /^wall-(plum|ocean|emerald|sunset|obsidian|indigo|beta)$/.test(wallClass);
    document.body.classList.toggle('wall-fx', valid.test(wallClass) && !paper);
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
    if (typeof canUseWallpaper === 'function' && !canUseWallpaper(wallClass)) {
        triggerNotification('Cosmetics', 'Buy this wallpaper in the Cosmetics app first', 'profile');
        return;
    }
    window.applyWallpaperClass(wallClass);
    localStorage.setItem('zynkos_wall', wallClass);
    if (typeof window.syncProfileSettingsToCloud === 'function') {
        window.syncProfileSettingsToCloud({ wallpaper: wallClass });
    }
}
const savedWall = localStorage.getItem('zynkos_wall');
if (savedWall) window.applyWallpaperClass(savedWall);

const BROWSER_TABS_KEY = 'zynkos_browser_tabs_v2';
const BROWSER_TABS_OLD_KEY = 'zynkos_browser_tabs_v1';
const BROWSER_HISTORY_KEY = 'zynkos_browser_history_v1';
const BROWSER_CACHE_KEY = 'zynkos_browser_search_cache_v1';
const BROWSER_BOOKMARKS_KEY = 'zynkos_browser_bookmarks_v1';
const BROWSER_MAX_TABS = 8;
const BROWSER_MAX_VISITS = 200;
const BROWSER_MAX_CACHE = 30;
const BROWSER_MAX_BOOKMARKS = 100;
const BROWSER_ZOOM_STEPS = [50, 75, 90, 100, 110, 125, 150, 175, 200];
const BROWSER_FETCH_BASE = 'https://r.jina.ai/';
const BROWSER_CACHE_TTL = { all: 15 * 60 * 1000, images: 6 * 60 * 60 * 1000, news: 10 * 60 * 1000 };
const BROWSER_FILTERS = [
    { id: 'all', name: 'All' },
    { id: 'images', name: 'Images' },
    { id: 'news', name: 'News' }
];
const BROWSER_SHORTCUTS = [
    { name: 'Wikipedia', url: 'https://en.wikipedia.org/', grad: 'linear-gradient(145deg,#94a3b8,#334155)' },
    { name: 'YouTube', url: 'https://www.youtube.com/', grad: 'linear-gradient(145deg,#f87171,#b91c1c)' },
    { name: 'Reddit', url: 'https://www.reddit.com/', grad: 'linear-gradient(145deg,#fb923c,#dc2626)' },
    { name: 'GitHub', url: 'https://github.com/', grad: 'linear-gradient(145deg,#64748b,#0f172a)' },
    { name: 'BBC News', url: 'https://www.bbc.com/news', grad: 'linear-gradient(145deg,#e879f9,#7e22ce)' },
    { name: 'Weather', url: 'https://weather.com/', grad: 'linear-gradient(145deg,#38bdf8,#1d4ed8)' },
    { name: 'Free Books', url: 'https://www.gutenberg.org/', grad: 'linear-gradient(145deg,#34d399,#047857)' },
    { name: 'Simple Wiki', url: 'https://simple.wikipedia.org/', grad: 'linear-gradient(145deg,#a5b4fc,#4338ca)' }
];
let browserTabs = [];
let browserActiveId = null;
let browserTabSeq = 0;
let browserInited = false;
let browserLoadTimer = null;
let browserSearchCache = {};
let browserVisitLog = [];
let browserPageCache = new Map();
let browserBookmarks = [];
let browserSuggestItems = [];
let browserSuggestIndex = -1;
let browserFindState = { query: '', hits: [], index: -1 };

function isSafeWebUrl(value) {
    try {
        const u = new URL(value);
        return u.protocol === 'https:' || u.protocol === 'http:';
    } catch (e) {
        return false;
    }
}

function browserHostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./i, ''); } catch (e) { return ''; }
}

function browserSafeUrl(raw, base) {
    try {
        const u = new URL(raw, base || 'https://duckduckgo.com/');
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
        return u.href;
    } catch (e) {
        return '';
    }
}

function browserReadJson(key, fallback) {
    try {
        const v = JSON.parse(localStorage.getItem(key) || 'null');
        return v == null ? fallback : v;
    } catch (e) {
        return fallback;
    }
}

function browserDecodeHtml(value) {
    const s = String(value || '');
    if (s.indexOf('&') < 0) return s;
    const ta = document.createElement('textarea');
    ta.innerHTML = s;
    return ta.value;
}

function browserFavEl(host, fallbackIcon) {
    const box = document.createElement('span');
    box.className = 'browser-fav';
    if (host) {
        box.textContent = host.charAt(0).toUpperCase();
        const img = document.createElement('img');
        img.alt = '';
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        img.src = 'https://icons.duckduckgo.com/ip3/' + encodeURIComponent(host) + '.ico';
        img.addEventListener('load', () => { box.textContent = ''; box.appendChild(img); });
        img.addEventListener('error', () => img.remove());
    } else {
        const i = document.createElement('i');
        i.className = 'fi ' + (fallbackIcon || 'fi-rr-globe');
        box.appendChild(i);
    }
    return box;
}

function browserFavHost(tab) {
    if (tab.mode === 'search') return 'duckduckgo.com';
    if (tab.mode === 'newtab') return '';
    return browserHostOf(tab.url);
}

function browserSpinnerEl(text) {
    const box = document.createElement('div');
    box.className = 'bsq-loading';
    const spin = document.createElement('span');
    spin.className = 'browser-spinner';
    const label = document.createElement('span');
    label.textContent = text || 'Loading…';
    box.append(spin, label);
    return box;
}

function browserCleanMdText(value) {
    return String(value || '')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*\*/g, '')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
}

function browserDecodeDDGUrl(href) {
    try {
        const u = new URL(href, 'https://duckduckgo.com/');
        if (/(^|\.)duckduckgo\.com$/i.test(u.hostname)) {
            if (/^\/l\//.test(u.pathname)) {
                const uddg = u.searchParams.get('uddg');
                if (!uddg) return '';
                const real = decodeURIComponent(uddg);
                return isSafeWebUrl(real) ? real : '';
            }
            return '';
        }
        return isSafeWebUrl(u.href) ? u.href : '';
    } catch (e) {
        return '';
    }
}

function browserParseDDG(markdown) {
    const lines = String(markdown || '').split(/\r?\n/).map(l => l.trim());
    const answer = { title: '', text: '', url: '' };
    const results = [];
    let cur = null;
    let inAnswer = false;
    const finishCur = () => {
        if (cur && cur.url) results.push({ title: cur.title || cur.url, url: cur.url, snippet: cur.snippet || '', host: browserHostOf(cur.url) });
        cur = null;
    };
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        const ansMatch = !cur && !answer.title ? line.match(/^#\s+\[(.+?)\]\(([^)]+)\)\s*$/) : null;
        if (ansMatch) {
            answer.title = browserCleanMdText(ansMatch[1]);
            answer.url = browserDecodeDDGUrl(ansMatch[2]);
            inAnswer = true;
            continue;
        }
        const resMatch = line.match(/^##\s+\[(.+?)\]\(([^)]+)\)\s*$/);
        if (resMatch) {
            finishCur();
            inAnswer = false;
            cur = { title: browserCleanMdText(resMatch[1]), url: browserDecodeDDGUrl(resMatch[2]), snippet: '' };
            continue;
        }
        if (inAnswer) {
            if (line.startsWith('[![') || line.startsWith('![')) continue;
            if (!answer.text) {
                const t = browserCleanMdText(line);
                if (t && t.length > 12) answer.text = t;
            }
            continue;
        }
        if (cur && !cur.snippet) {
            if (line.startsWith('[![') || line.startsWith('![')) continue;
            const single = line.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
            if (single && !/\s/.test(single[1]) && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(single[1])) continue;
            const t = browserCleanMdText(line);
            if (t && t !== cur.title) cur.snippet = t;
        }
    }
    finishCur();
    if (answer.title || answer.text) answer.host = answer.url ? browserHostOf(answer.url) : '';
    return { answer: (answer.title || answer.text) ? answer : null, results };
}

function browserParseDDGLite(markdown) {
    const lines = String(markdown || '').split(/\r?\n/).map(l => l.trim());
    const results = [];
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        const m = line.match(/^\d+\.\s*\[(.+?)\]\(([^)]+)\)\s*$/);
        if (!m) continue;
        const url = browserDecodeDDGUrl(m[2]);
        if (!url) continue;
        let snippet = '';
        let j = i + 1;
        while (j < lines.length && lines[j] && !/^\d+\.\s*\[/.test(lines[j])) {
            if (!snippet) {
                const t = browserCleanMdText(browserDecodeHtml(lines[j]));
                if (t) snippet = t;
            }
            j++;
        }
        results.push({ title: browserCleanMdText(browserDecodeHtml(m[1])) || url, url, snippet, host: browserHostOf(url) });
        i = j - 1;
    }
    return results;
}

function browserParseAssist(markdown) {
    const text = String(markdown || '');
    const re = /^\d+\.\s+(.*?)\s+Show\s*$/gm;
    let row;
    while ((row = re.exec(text))) {
        const seg = row[1];
        if (!/external-content\.duckduckgo\.com\/ip3\/|\/assets\/icons\/favicons\//.test(seg)) continue;
        const sources = [];
        const srcRe = /\[!\[Image \d+\]\(([^)]+)\)([^\]]*)\]\((https?:\/\/[^)]+)\)/g;
        let s;
        while ((s = srcRe.exec(seg))) {
            const url = browserSafeUrl(s[3]);
            if (!url) continue;
            sources.push({ name: browserCleanMdText(browserDecodeHtml(s[2])) || browserHostOf(url), url, icon: browserSafeUrl(s[1]) });
        }
        const body = browserCleanMdText(seg.replace(srcRe, ' '));
        if (body.length < 25) continue;
        return { text: body, sources: sources.slice(0, 4), kind: 'assist' };
    }
    return null;
}

function browserParseImages(markdown) {
    const out = [];
    const seen = {};
    const re = /!\[Image \d+\]\((https:\/\/(?:external-content\.)?duckduckgo\.com\/(?:iu|th)\/?\?[^)\s]+)\)([^!\n]*)/g;
    let m;
    while ((m = re.exec(String(markdown || '')))) {
        const src = browserSafeUrl(m[1].replace(/&amp;/g, '&'));
        if (!src || seen[src]) continue;
        seen[src] = true;
        const title = browserCleanMdText(browserDecodeHtml(m[2] || '')).slice(0, 90);
        out.push({ src, title });
        if (out.length >= 36) break;
    }
    return out;
}

function browserParseNews(markdown) {
    const out = [];
    const text = String(markdown || '');
    const re = /^\d+\.\s+\[!\[Image \d+\]\(([^)]+)\)([\s\S]*?)\]\((https?:\/\/[^)\s]+)\)\s*$/gm;
    let m;
    while ((m = re.exec(text))) {
        const icon = browserSafeUrl(m[1]);
        let inner = m[2];
        const srcParts = inner.split(' ## ');
        const source = srcParts.length > 1 ? browserCleanMdText(browserDecodeHtml(srcParts.shift())) : '';
        inner = srcParts.join(' ## ');
        let thumb = '';
        const thumbMatch = inner.match(/\s*!\[Image \d+\]\(([^)]+)\)\s*$/);
        if (thumbMatch) {
            thumb = browserSafeUrl(thumbMatch[1].replace(/&amp;/g, '&'));
            inner = inner.slice(0, thumbMatch.index);
        }
        const timeMatch = inner.match(/\s(\d+\s+(?:sec|min|minute|hour|day|week|month|year)s?\s+ago|Just now|Yesterday|Today|\d{1,2}:\d{2}\s*(?:AM|PM))\s*/i);
        let time = '';
        let title = inner;
        let snippet = '';
        if (timeMatch) {
            time = timeMatch[1];
            title = inner.slice(0, timeMatch.index);
            snippet = inner.slice(timeMatch.index + timeMatch[0].length);
        }
        title = browserCleanMdText(browserDecodeHtml(title));
        snippet = browserCleanMdText(browserDecodeHtml(snippet));
        const url = browserSafeUrl(m[3]);
        if (!url || !title) continue;
        out.push({ title, url, source, snippet, time, thumb, icon, host: browserHostOf(url) });
        if (out.length >= 14) break;
    }
    return out;
}

function browserParseReader(text, fallbackUrl) {
    let title = '';
    let source = fallbackUrl;
    let body = String(text || '');
    const titleMatch = body.match(/^Title:\s*(.*)$/m);
    if (titleMatch) title = titleMatch[1].trim();
    const urlMatch = body.match(/^URL Source:\s*(.*)$/m);
    if (urlMatch) source = urlMatch[1].trim();
    const idx = body.indexOf('Markdown Content:');
    if (idx >= 0) body = body.slice(idx + 'Markdown Content:'.length).trim();
    if (!title) title = browserHostOf(fallbackUrl) || 'Reader View';
    return { title, source, markdown: body };
}

function browserNormalizeInputUrl(input) {
    const s = String(input || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return isSafeWebUrl(s) ? s : '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^:\s]+:\d+/.test(s)) return '';
    if (/\s/.test(s)) return '';
    const hostish = /^((\d{1,3}\.){3}\d{1,3}|[a-z0-9\u00a1-\uffff-]+(\.[a-z0-9\u00a1-\uffff-]+)+)(:\d+)?([/?#][^\s]*)?$/i;
    if (hostish.test(s)) return 'https://' + s;
    return '';
}

function browserNewSearchState() {
    return { all: { status: 'idle' }, images: { status: 'idle' }, news: { status: 'idle' } };
}

function browserMakeTab(init) {
    const tab = {
        id: 'bt' + (++browserTabSeq) + Date.now().toString(36),
        mode: 'newtab', title: 'New Tab', url: '', query: '', input: '', filter: 'all',
        zoom: 100, private: false, pageHtml: null,
        search: browserNewSearchState(),
        reader: null, readerError: null, readerLoading: false,
        error: null, pageLoading: false, history: [], hIndex: 0, loadSeq: 0
    };
    if (init) Object.assign(tab, init);
    if (!tab.filter || !BROWSER_FILTERS.some(f => f.id === tab.filter)) tab.filter = 'all';
    tab.private = Boolean(tab.private);
    if (!BROWSER_ZOOM_STEPS.includes(tab.zoom)) tab.zoom = 100;
    if (tab.mode === 'newtab') tab.title = tab.private ? 'Private Tab' : 'New Tab';
    tab.history = [browserHistoryEntry(tab)];
    tab.hIndex = 0;
    return tab;
}

function browserActiveTab() {
    let tab = browserTabs.find(t => t.id === browserActiveId);
    if (!tab) {
        tab = browserTabs[0];
        if (tab) browserActiveId = tab.id;
    }
    return tab || null;
}

function browserSaveTabs() {
    try {
        const data = browserTabs.filter(t => !t.private).map(t => ({
            mode: t.mode === 'search' ? 'search' : (t.mode === 'newtab' ? 'newtab' : 'web'),
            url: t.url || '', query: t.query || '', filter: t.filter || 'all', title: t.title || 'New Tab',
            zoom: t.zoom || 100,
            history: (t.history || []).map(h => ({
                mode: h.mode, url: h.url || '', query: h.query || '', filter: h.filter || 'all',
                input: h.input || '', title: h.title || 'New Tab', error: h.mode === 'error' ? (h.error || null) : null
            })),
            hIndex: t.hIndex || 0
        }));
        localStorage.setItem(BROWSER_TABS_KEY, JSON.stringify(data));
    } catch (e) {}
}

function browserRestoreTab(item) {
    if (!item || typeof item !== 'object') return null;
    const mode = item.mode === 'search' ? 'search' : (item.mode === 'web' ? 'web' : 'newtab');
    const url = isSafeWebUrl(item.url) ? item.url : '';
    const query = typeof item.query === 'string' ? item.query : '';
    const filter = BROWSER_FILTERS.some(f => f.id === item.filter) ? item.filter : 'all';
    if (mode === 'search' && !query) return null;
    if (mode === 'web' && !url) return null;
    const title = typeof item.title === 'string' && item.title ? item.title : (mode === 'web' ? browserHostOf(url) : (mode === 'search' ? query + ' — DuckDuckGo' : 'New Tab'));
    const zoom = (typeof item.zoom === 'number' && isFinite(item.zoom) && item.zoom >= 50 && item.zoom <= 200) ? Math.round(item.zoom) : 100;
    const tab = browserMakeTab({ mode, url, query, filter, title, zoom });
    if (Array.isArray(item.history) && item.history.length) {
        const entries = [];
        item.history.forEach(h => {
            if (!h || typeof h !== 'object') return;
            const hMode = (h.mode === 'search' || h.mode === 'web' || h.mode === 'reader' || h.mode === 'error' || h.mode === 'newtab') ? h.mode : 'newtab';
            const hUrl = isSafeWebUrl(h.url) ? h.url : '';
            const hQuery = typeof h.query === 'string' ? h.query : '';
            if (hMode === 'search' && !hQuery) return;
            if ((hMode === 'web' || hMode === 'reader' || hMode === 'error') && !hUrl) return;
            entries.push({
                mode: hMode, url: hUrl, query: hQuery,
                filter: BROWSER_FILTERS.some(f => f.id === h.filter) ? h.filter : 'all',
                input: typeof h.input === 'string' ? h.input : '',
                title: typeof h.title === 'string' && h.title ? h.title : 'New Tab',
                error: (hMode === 'error' && h.error && typeof h.error === 'object') ? h.error : null
            });
        });
        if (entries.length) {
            const trim = entries.length > 40 ? entries.length - 40 : 0;
            tab.history = entries.slice(trim);
            const rawIdx = (typeof item.hIndex === 'number' && isFinite(item.hIndex)) ? item.hIndex : entries.length - 1;
            tab.hIndex = Math.max(0, Math.min(tab.history.length - 1, Math.floor(rawIdx) - trim));
        }
    }
    return tab;
}

function browserInit() {
    if (browserInited) return;
    browserInited = true;
    const visits = browserReadJson(BROWSER_HISTORY_KEY, []);
    if (Array.isArray(visits)) {
        browserVisitLog = visits.filter(v => v && (v.kind === 'search' || v.kind === 'page') && typeof v.time === 'number').slice(0, BROWSER_MAX_VISITS);
    }
    const cache = browserReadJson(BROWSER_CACHE_KEY, {});
    if (cache && typeof cache === 'object' && !Array.isArray(cache)) browserSearchCache = cache;
    const marks = browserReadJson(BROWSER_BOOKMARKS_KEY, []);
    if (Array.isArray(marks)) {
        browserBookmarks = marks.filter(m => m && isSafeWebUrl(m.url)).map(m => ({
            url: m.url, title: String(m.title || browserHostOf(m.url) || m.url).slice(0, 110), time: typeof m.time === 'number' ? m.time : 0
        })).slice(0, BROWSER_MAX_BOOKMARKS);
    }
    let saved = browserReadJson(BROWSER_TABS_KEY, null);
    if (!Array.isArray(saved)) saved = browserReadJson(BROWSER_TABS_OLD_KEY, []);
    if (Array.isArray(saved)) {
        saved.slice(0, BROWSER_MAX_TABS).forEach(item => {
            const tab = browserRestoreTab(item);
            if (tab) browserTabs.push(tab);
        });
    }
    if (!browserTabs.length) browserTabs.push(browserMakeTab());
    browserActiveId = browserTabs[0].id;
    const readerBody = document.getElementById('browser-reader-body');
    if (readerBody) {
        readerBody.addEventListener('click', (e) => {
            const a = e.target && e.target.closest ? e.target.closest('a[data-browser-url]') : null;
            if (!a) return;
            e.preventDefault();
            const tab = browserActiveTab();
            if (tab) browserOpenUrlInTab(tab, a.getAttribute('data-browser-url'));
        });
    }
    const urlInput = document.getElementById('browser-url-input');
    if (urlInput) {
        urlInput.addEventListener('input', browserSuggestUpdate);
        urlInput.addEventListener('focus', browserSuggestUpdate);
        urlInput.addEventListener('keydown', browserUrlKeydown);
        urlInput.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== urlInput) browserSuggestClose(); }, 140); });
    }
    const findInput = document.getElementById('browser-find-input');
    if (findInput) {
        findInput.addEventListener('input', () => browserFindRun(0));
        findInput.addEventListener('keydown', browserFindKeydown);
    }
    const frame = document.getElementById('browser-frame');
    if (frame) frame.addEventListener('load', () => { browserSetLoading(false); });
    window.addEventListener('message', browserOnFrameMessage);
    document.addEventListener('keydown', browserKeydown);
}

function browserAppOpen() {
    browserInit();
    browserRenderTabs();
    browserRenderActive();
}

function browserSetLoading(on) {
    const bar = document.getElementById('browser-progress');
    if (bar) bar.classList.toggle('hidden', !on);
    if (!on) clearTimeout(browserLoadTimer);
}

function browserSyncChrome(tab) {
    const input = document.getElementById('browser-url-input');
    const wanted = tab.mode === 'search' ? (tab.query || '') : (tab.mode === 'newtab' ? '' : (tab.url || tab.input || ''));
    if (input && document.activeElement !== input && input.value !== wanted) input.value = wanted;
    const back = document.getElementById('browser-back');
    if (back) back.disabled = tab.hIndex <= 0;
    const fwd = document.getElementById('browser-forward');
    if (fwd) fwd.disabled = tab.hIndex >= tab.history.length - 1;
    const readerBtn = document.getElementById('browser-reader');
    if (readerBtn) {
        readerBtn.disabled = !(tab.url && isSafeWebUrl(tab.url));
        readerBtn.classList.toggle('active', tab.mode === 'reader');
    }
    const icon = document.getElementById('browser-address-icon');
    if (icon) {
        let iconCls = 'fi-rr-search';
        if (tab.private) iconCls = 'fi-rr-eye-crossed';
        else if (tab.mode === 'web' || tab.mode === 'reader' || tab.mode === 'error') iconCls = 'fi-rr-lock';
        icon.className = 'fi ' + iconCls + ' browser-address-icon';
    }
    browserSyncStar(tab);
}

function browserRenderTabs() {
    const strip = document.getElementById('browser-tabstrip');
    if (!strip) return;
    strip.innerHTML = '';
    browserTabs.forEach(tab => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'browser-tab' + (tab.id === browserActiveId ? ' active' : '') + (tab.private ? ' private' : '');
        pill.setAttribute('role', 'tab');
        pill.setAttribute('aria-selected', tab.id === browserActiveId ? 'true' : 'false');
        pill.appendChild(browserFavEl(tab.private ? '' : browserFavHost(tab), tab.private ? 'fi-rr-eye-crossed' : (tab.mode === 'search' ? 'fi-rr-search' : 'fi-rr-globe')));
        const title = document.createElement('span');
        title.className = 'browser-tab-title';
        title.textContent = tab.title || (tab.private ? 'Private Tab' : 'New Tab');
        pill.appendChild(title);
        const close = document.createElement('span');
        close.className = 'browser-tab-close';
        close.setAttribute('role', 'button');
        close.setAttribute('aria-label', 'Close tab');
        close.textContent = '×';
        close.addEventListener('click', (e) => { e.stopPropagation(); browserCloseTab(tab.id); });
        pill.appendChild(close);
        pill.addEventListener('click', () => browserSelectTab(tab.id));
        strip.appendChild(pill);
    });
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'browser-newtab-pill';
    add.setAttribute('aria-label', 'New tab');
    add.innerHTML = '<i class="fi fi-rr-plus"></i>';
    add.addEventListener('click', () => browserNewTab());
    strip.appendChild(add);
    const activePill = strip.querySelector('.browser-tab.active');
    if (activePill && activePill.scrollIntoView) {
        try { activePill.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
    }
}

function browserDisarmClears() {
    const b = document.getElementById('browser-bookmarks-clear');
    if (b) b.textContent = 'Clear';
    const m = document.getElementById('browser-menu-clear');
    if (m) m.classList.remove('armed');
    const ml = document.getElementById('browser-menu-clear-label');
    if (ml) ml.textContent = 'Clear browsing data';
}

function browserClosePanels() {
    browserSuggestClose();
    const hist = document.getElementById('browser-history-overlay');
    if (hist) hist.classList.add('hidden');
    const marks = document.getElementById('browser-bookmarks-overlay');
    if (marks) marks.classList.add('hidden');
    const menu = document.getElementById('browser-menu-overlay');
    if (menu) menu.classList.add('hidden');
    const light = document.getElementById('browser-lightbox');
    if (light) light.classList.add('hidden');
    const img = document.getElementById('browser-lightbox-img');
    if (img) img.removeAttribute('src');
    browserDisarmClears();
}

function browserSelectTab(id) {
    if (!browserTabs.some(t => t.id === id)) return;
    browserActiveId = id;
    playUiTap();
    browserClosePanels();
    browserRenderTabs();
    browserRenderActive();
}

function browserNewTab() {
    browserInit();
    playUiTap();
    if (browserTabs.length >= BROWSER_MAX_TABS) {
        triggerNotification('ZynkBrowser', 'Close a tab before you open a new one.', 'settings');
        return;
    }
    browserClosePanels();
    const tab = browserMakeTab();
    browserTabs.push(tab);
    browserActiveId = tab.id;
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserNewTabWithUrl(url) {
    if (!isSafeWebUrl(url)) return;
    if (browserTabs.length >= BROWSER_MAX_TABS) {
        const cur = browserActiveTab();
        if (cur) browserOpenUrlInTab(cur, url);
        return;
    }
    browserInit();
    playUiTap();
    browserClosePanels();
    const tab = browserMakeTab({ mode: 'web', url, input: url, title: browserHostOf(url) || 'Web page', pageLoading: true });
    browserTabs.push(tab);
    browserActiveId = tab.id;
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserCloseTab(id) {
    const idx = browserTabs.findIndex(t => t.id === id);
    if (idx < 0) return;
    playUiTap();
    browserTabs.splice(idx, 1);
    if (!browserTabs.length) browserTabs.push(browserMakeTab());
    if (browserActiveId === id) browserActiveId = browserTabs[Math.min(idx, browserTabs.length - 1)].id;
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserHistoryEntry(tab) {
    return {
        mode: tab.mode, url: tab.url || '', query: tab.query || '', filter: tab.filter || 'all',
        input: tab.mode === 'search' ? (tab.query || '') : (tab.url || (tab.mode === 'newtab' ? '' : (tab.input || ''))),
        title: tab.title || 'New Tab', error: tab.mode === 'error' ? tab.error : null
    };
}

function browserPushHistory(tab) {
    const entry = browserHistoryEntry(tab);
    const cur = tab.history[tab.hIndex];
    if (cur && cur.mode === entry.mode && cur.url === entry.url && cur.query === entry.query && (entry.mode !== 'search' || cur.filter === entry.filter)) {
        tab.history[tab.hIndex] = entry;
        return;
    }
    tab.history = tab.history.slice(0, tab.hIndex + 1);
    tab.history.push(entry);
    if (tab.history.length > 40) tab.history.shift();
    tab.hIndex = tab.history.length - 1;
}

function browserReplaceHistory(tab) {
    const entry = browserHistoryEntry(tab);
    if (tab.history[tab.hIndex]) tab.history[tab.hIndex] = entry;
    else browserPushHistory(tab);
}

function browserResetTabView(tab) {
    tab.reader = null; tab.readerError = null; tab.readerLoading = false;
    tab.error = null; tab.pageLoading = false; tab.pageHtml = null;
}

function browserApplyHistory(tab) {
    const entry = tab.history[tab.hIndex];
    if (!entry) return;
    tab.loadSeq++;
    tab.mode = entry.mode;
    tab.url = entry.url || '';
    tab.query = entry.query || '';
    tab.filter = BROWSER_FILTERS.some(f => f.id === entry.filter) ? entry.filter : 'all';
    tab.input = entry.input || '';
    tab.title = entry.title || 'New Tab';
    tab.search = browserNewSearchState();
    browserResetTabView(tab);
    tab.error = entry.error || null;
    if (tab.mode === 'search') {
        browserSaveTabs(); browserRenderTabs(); browserRenderActive();
        return;
    }
    if (tab.mode === 'web') {
        tab.pageLoading = true;
        browserSaveTabs(); browserRenderTabs(); browserRenderActive();
        return;
    }
    if (tab.mode === 'reader' && tab.url) {
        tab.readerLoading = true;
        browserSaveTabs(); browserRenderTabs(); browserRenderActive();
        browserFetchReader(tab, tab.loadSeq);
        return;
    }
    if (tab.mode === 'error' && !tab.error) {
        tab.error = { code: 'ERR_PAGE_FAILED', title: 'This page could not open', msg: 'Try again, or open the page in Reader View.', url: tab.url };
    }
    browserSaveTabs(); browserRenderTabs(); browserRenderActive();
}

function browserGoBack() {
    const tab = browserActiveTab();
    if (!tab || tab.hIndex <= 0) return;
    playUiTap();
    browserClosePanels();
    tab.hIndex--;
    browserApplyHistory(tab);
}

function browserGoForward() {
    const tab = browserActiveTab();
    if (!tab || tab.hIndex >= tab.history.length - 1) return;
    playUiTap();
    browserClosePanels();
    tab.hIndex++;
    browserApplyHistory(tab);
}

function browserUpdateWebStatus(tab) {
    if (!tab || tab.id !== browserActiveId) return;
    const el = document.getElementById('browser-web-status');
    if (el) el.classList.toggle('hidden', !(tab.mode === 'web' && tab.pageLoading));
}

function browserRenderActive() {
    if (!browserInited) browserInit();
    const tab = browserActiveTab();
    if (!tab) return;
    ['newtab', 'search', 'web', 'reader', 'error'].forEach(name => {
        const view = document.getElementById('browser-view-' + name);
        if (view) view.classList.toggle('hidden', name !== tab.mode);
    });
    browserSyncChrome(tab);
    if (tab.mode !== 'reader') browserCloseFind(false);
    if (tab.mode === 'newtab') {
        const nt = document.getElementById('browser-view-newtab');
        if (nt) nt.classList.toggle('private', Boolean(tab.private));
        browserSetLoading(false);
        browserUpdateWebStatus(tab);
        browserRenderShortcuts();
        browserRenderMarks();
        browserRenderRecent();
    } else if (tab.mode === 'search') {
        browserSetLoading(false);
        browserUpdateWebStatus(tab);
        browserRenderSearchView(tab);
        if (tab.search && tab.search[tab.filter] && tab.search[tab.filter].status === 'idle') browserEnsureSearch(tab, tab.filter);
    } else if (tab.mode === 'web') {
        browserLoadPage(tab);
    } else if (tab.mode === 'reader') {
        browserUpdateWebStatus(tab);
        browserSetLoading(Boolean(tab.readerLoading));
        browserRenderReaderView(tab);
    } else {
        browserUpdateWebStatus(tab);
        browserSetLoading(false);
        browserRenderErrorView(tab);
    }
}

function browserNewTabEntry(tab) {
    if (!tab) return;
    tab.loadSeq++;
    tab.mode = 'newtab'; tab.title = tab.private ? 'Private Tab' : 'New Tab'; tab.url = ''; tab.query = ''; tab.input = ''; tab.filter = 'all';
    tab.search = browserNewSearchState();
    browserResetTabView(tab);
    browserPushHistory(tab);
    browserClosePanels();
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserNavigate(tab, rawInput) {
    if (!tab) return;
    const input = String(rawInput || '').trim();
    if (!input) { browserNewTabEntry(tab); return; }
    const url = browserNormalizeInputUrl(input);
    if (url) browserOpenUrlInTab(tab, url);
    else browserSearchInTab(tab, input);
}

function browserSetError(tab, error, replace) {
    tab.loadSeq++;
    tab.mode = 'error';
    tab.error = error || { code: 'ERR_BROWSER', title: 'This page could not open', msg: '', url: tab.url || '' };
    tab.readerLoading = false;
    tab.pageLoading = false;
    if (!tab.title || tab.title === 'New Tab') tab.title = browserHostOf(tab.url) || 'Error';
    if (replace) browserReplaceHistory(tab); else browserPushHistory(tab);
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserOpenUrlInTab(tab, url, opts) {
    if (!tab) return;
    opts = opts || {};
    let finalUrl = isSafeWebUrl(url) ? url : '';
    if (!finalUrl) { browserSearchInTab(tab, String(url || '')); return; }
    try {
        const u = new URL(finalUrl);
        if (u.protocol === 'http:' && window.location.protocol === 'https:') { u.protocol = 'https:'; finalUrl = u.href; }
    } catch (e) {}
    tab.loadSeq++;
    tab.mode = 'web';
    tab.url = finalUrl;
    tab.input = finalUrl;
    tab.query = '';
    tab.filter = 'all';
    tab.title = browserHostOf(finalUrl) || 'Web page';
    tab.search = browserNewSearchState();
    browserResetTabView(tab);
    tab.pageLoading = true;
    if (!navigator.onLine) {
        tab.pageLoading = false;
        browserSetError(tab, { code: 'ERR_INTERNET_DISCONNECTED', title: 'You are offline', msg: 'Connect to the internet, then try again.', url: finalUrl }, opts.replace);
        return;
    }
    if (opts.replace) browserReplaceHistory(tab); else browserPushHistory(tab);
    browserClosePanels();
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserSubmit(e) {
    if (e) e.preventDefault();
    browserInit();
    const tab = browserActiveTab();
    const input = document.getElementById('browser-url-input');
    if (!tab || !input) return;
    playUiTap();
    const value = input.value.trim();
    input.blur();
    if (!value) { browserNewTabEntry(tab); return; }
    browserNavigate(tab, value);
}

function browserSubmitNewTab(e) {
    if (e) e.preventDefault();
    browserInit();
    const tab = browserActiveTab();
    const input = document.getElementById('browser-newtab-input');
    if (!tab || !input) return;
    const value = input.value.trim();
    if (!value) return;
    playUiTap();
    input.value = '';
    input.blur();
    browserNavigate(tab, value);
}

async function browserFetchText(url, accept, format, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 20000);
    try {
        const headers = { Accept: accept || 'text/plain' };
        if (format) headers['X-Return-Format'] = format;
        const res = await fetch(BROWSER_FETCH_BASE + url, { headers, signal: controller.signal });
        if (!res.ok) throw new Error('Page error ' + res.status);
        return await res.text();
    } finally {
        clearTimeout(timer);
    }
}

function browserFetchReaderText(targetUrl) {
    return browserFetchText(targetUrl, 'text/plain', '', 18000);
}

function browserFetchPageHtml(targetUrl) {
    return browserFetchText(targetUrl, 'text/html', 'html', 25000);
}

async function browserInstantAnswer(query) {
    const res = await fetch('https://api.duckduckgo.com/?q=' + encodeURIComponent(query) + '&format=json&no_html=1&skip_disambig=1&t=zynkos');
    if (!res.ok) throw new Error('Instant answer failed');
    const data = await res.json();
    const results = [];
    let answer = null;
    const text = data.AbstractText || (data.Answer ? String(data.Answer).replace(/<[^>]*>/g, '') : '');
    if (text) {
        const url = browserSafeUrl(data.AbstractURL || '');
        answer = { title: String(data.Heading || query), text: String(text), url: url, host: browserHostOf(url) };
    }
    (data.RelatedTopics || []).forEach(item => {
        if (!item || !item.FirstURL || !item.Text) return;
        const url = browserSafeUrl(item.FirstURL);
        if (!url) return;
        const parts = String(item.Text).split(' - ');
        results.push({ title: parts[0].slice(0, 90), url, snippet: String(item.Text), host: browserHostOf(url) });
    });
    return { answer, results: results.slice(0, 10) };
}

function browserSearchCacheKey(query, filter) {
    return String(filter || 'all') + '|' + String(query || '').trim().toLowerCase();
}

function browserSaveSearchCache() {
    try { localStorage.setItem(BROWSER_CACHE_KEY, JSON.stringify(browserSearchCache)); } catch (e) {}
}

function browserCacheSet(key, value) {
    browserSearchCache[key] = value;
    const keys = Object.keys(browserSearchCache);
    if (keys.length > BROWSER_MAX_CACHE) {
        keys.sort((a, b) => (browserSearchCache[b].time || 0) - (browserSearchCache[a].time || 0));
        keys.slice(BROWSER_MAX_CACHE).forEach(k => { delete browserSearchCache[k]; });
    }
    browserSaveSearchCache();
}

function browserSaveVisits() {
    try { localStorage.setItem(BROWSER_HISTORY_KEY, JSON.stringify(browserVisitLog)); } catch (e) {}
}

function browserRecordVisit(kind, title, url, query, tab) {
    if (tab && tab.private) return;
    const entry = {
        kind, title: String(title || (kind === 'search' ? query : browserHostOf(url)) || '').trim().slice(0, 110),
        url: kind === 'page' ? (url || '') : '', query: kind === 'search' ? (query || '') : '', time: Date.now()
    };
    browserVisitLog = browserVisitLog.filter(v => !(v.kind === entry.kind && v.url === entry.url && v.query === entry.query));
    browserVisitLog.unshift(entry);
    if (browserVisitLog.length > BROWSER_MAX_VISITS) browserVisitLog.length = BROWSER_MAX_VISITS;
    browserSaveVisits();
}

function browserDedupeResults(list) {
    const seen = {};
    const out = [];
    (list || []).forEach(r => {
        if (!r || !r.url || seen[r.url]) return;
        seen[r.url] = true;
        out.push(r);
    });
    return out.slice(0, 12);
}

async function browserSearchAll(query) {
    const q = encodeURIComponent(query);
    const [mainMd, liteMd] = await Promise.all([
        browserFetchText('https://duckduckgo.com/?q=' + q + '&ia=web', 'text/plain', '', 20000).catch(() => ''),
        browserFetchText('https://lite.duckduckgo.com/lite/?q=' + q, 'text/plain', '', 20000).catch(() => '')
    ]);
    let assist = browserParseAssist(mainMd);
    let results = browserParseDDGLite(liteMd);
    let note = '';
    if (!results.length) {
        const htmlMd = await browserFetchText('https://html.duckduckgo.com/html/?q=' + q, 'text/plain', '', 18000).catch(() => '');
        const parsed = browserParseDDG(htmlMd);
        if (parsed.results.length) results = parsed.results;
        if (!assist && parsed.answer) assist = { text: parsed.answer.text, sources: parsed.answer.url ? [{ name: parsed.answer.host || browserHostOf(parsed.answer.url), url: parsed.answer.url, icon: '' }] : [], kind: 'assist' };
    }
    results = browserDedupeResults(results);
    if (!assist) {
        try {
            const quick = await browserInstantAnswer(query);
            if (quick.answer) {
                assist = {
                    text: quick.answer.text,
                    sources: quick.answer.url ? [{ name: quick.answer.host || browserHostOf(quick.answer.url), url: quick.answer.url, icon: '' }] : [],
                    kind: 'instant'
                };
            }
            if (!results.length && quick.results.length) {
                results = browserDedupeResults(quick.results);
                note = 'Quick results from DuckDuckGo. Full web results did not load.';
            }
        } catch (e) {}
    }
    if (!assist && results.length) note = 'Search Assist did not load for this query.';
    if (!assist && !results.length) throw new Error('No DuckDuckGo results');
    return { assist, results, note };
}

async function browserSearchImages(query) {
    const md = await browserFetchText('https://duckduckgo.com/?q=' + encodeURIComponent(query) + '&ia=images&iax=images', 'text/plain', '', 20000);
    return { images: browserParseImages(md) };
}

async function browserSearchNews(query) {
    const md = await browserFetchText('https://duckduckgo.com/?q=' + encodeURIComponent(query) + '&ia=news&iar=news', 'text/plain', '', 20000);
    return { news: browserParseNews(md) };
}

function browserSearchIsCurrent(tab, query, filter, state) {
    return tab.mode === 'search' && tab.query === query && tab.search && tab.search[filter] === state;
}

function browserApplyCacheToState(query, filter, state) {
    const hit = browserSearchCache[browserSearchCacheKey(query, filter)];
    if (!hit || !hit.time) return false;
    if (filter === 'all') { state.assist = hit.assist || null; state.results = hit.results || []; }
    else if (filter === 'images') state.images = hit.images || [];
    else state.news = hit.news || [];
    state.note = hit.note || '';
    state.time = hit.time;
    state.cached = true;
    state.error = null;
    state.status = 'done';
    return true;
}

function browserEnsureSearch(tab, filter, opts) {
    if (!tab || tab.mode !== 'search') return;
    opts = opts || {};
    if (!tab.search) tab.search = browserNewSearchState();
    if (!BROWSER_FILTERS.some(f => f.id === filter)) filter = 'all';
    if (!tab.search[filter]) tab.search[filter] = { status: 'idle' };
    const query = tab.query;
    const state = tab.search[filter];
    if (state.status === 'idle' && !tab.private) browserApplyCacheToState(query, filter, state);
    const fresh = state.status === 'done' && state.time && (Date.now() - state.time) < (BROWSER_CACHE_TTL[filter] || 0);
    if (!opts.force && fresh) {
        if (tab.id === browserActiveId) browserRenderSearchView(tab);
        return;
    }
    if (state.status === 'loading') return;
    state.status = 'loading';
    state.error = null;
    if (opts.force) state.cached = false;
    if (tab.id === browserActiveId) browserRenderSearchView(tab);
    (async () => {
        try {
            let data;
            if (filter === 'all') data = await browserSearchAll(query);
            else if (filter === 'images') data = await browserSearchImages(query);
            else data = await browserSearchNews(query);
            if (!browserSearchIsCurrent(tab, query, filter, state)) return;
            Object.assign(state, data, { status: 'done', error: null, cached: false, time: Date.now() });
            if (!tab.private) browserCacheSet(browserSearchCacheKey(query, filter), Object.assign({ time: state.time, query, filter }, data));
            if (filter === 'all') browserRecordVisit('search', query, '', query, tab);
            browserSaveTabs();
            if (tab.id === browserActiveId) {
                browserRenderSearchView(tab);
                browserRenderRecent();
            }
        } catch (err) {
            if (!browserSearchIsCurrent(tab, query, filter, state)) return;
            state.status = 'error';
            state.cached = false;
            state.error = filter === 'all'
                ? 'DuckDuckGo search could not load. Check your connection and try again.'
                : 'DuckDuckGo ' + filter + ' results could not load. Check your connection and try again.';
            if (tab.id === browserActiveId) browserRenderSearchView(tab);
        }
    })();
}

function browserSearchInTab(tab, query) {
    if (!tab) return;
    const q = String(query || '').trim();
    if (!q) { browserNewTabEntry(tab); return; }
    tab.loadSeq++;
    tab.mode = 'search'; tab.query = q; tab.input = q; tab.url = ''; tab.filter = 'all'; tab.title = q + ' — DuckDuckGo';
    tab.search = browserNewSearchState();
    browserResetTabView(tab);
    browserPushHistory(tab);
    browserClosePanels();
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserSearchSubmit(e) {
    if (e) e.preventDefault();
    browserInit();
    const tab = browserActiveTab();
    const input = document.getElementById('browser-search-input');
    if (!tab || !input) return;
    const value = input.value.trim();
    if (!value) return;
    playUiTap();
    input.blur();
    if (tab.mode === 'search' && value === tab.query) {
        browserEnsureSearch(tab, tab.filter, { force: true });
        return;
    }
    browserSearchInTab(tab, value);
}

function browserSearchFilter(filter) {
    const tab = browserActiveTab();
    if (!tab || tab.mode !== 'search') return;
    if (!BROWSER_FILTERS.some(f => f.id === filter) || tab.filter === filter) return;
    playUiTap();
    tab.filter = filter;
    browserReplaceHistory(tab);
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
}

function browserSearchRefresh() {
    const tab = browserActiveTab();
    if (!tab || tab.mode !== 'search') return;
    playUiTap();
    browserEnsureSearch(tab, tab.filter, { force: true });
}

function browserSearchHasData(filter, state) {
    if (!state) return false;
    if (filter === 'all') return !!(state.assist || (state.results && state.results.length));
    if (filter === 'images') return !!(state.images && state.images.length);
    return !!(state.news && state.news.length);
}

function browserMakeResultCard(tab, r) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'bsq-card';
    card.appendChild(browserFavEl(r.host || browserHostOf(r.url), 'fi-rr-globe'));
    const main = document.createElement('span');
    main.className = 'bsq-main';
    const site = document.createElement('span');
    site.className = 'bsq-site';
    let shown = r.host || '';
    try {
        const u = new URL(r.url);
        shown = u.hostname.replace(/^www\./i, '') + (u.pathname && u.pathname !== '/' ? u.pathname : '');
    } catch (e) {}
    site.textContent = shown.length > 64 ? shown.slice(0, 61) + '…' : shown;
    const title = document.createElement('span');
    title.className = 'bsq-result-title';
    title.textContent = r.title || r.url;
    main.append(site, title);
    if (r.snippet) {
        const snippet = document.createElement('span');
        snippet.className = 'bsq-snippet';
        snippet.textContent = r.snippet;
        main.appendChild(snippet);
    }
    card.appendChild(main);
    card.addEventListener('click', () => browserOpenUrlInTab(tab, r.url));
    return card;
}

function browserMakeAssistCard(tab, assist) {
    const card = document.createElement('div');
    card.className = 'bsq-assist';
    const head = document.createElement('div');
    head.className = 'bsq-assist-head';
    const icon = document.createElement('span');
    icon.className = 'bsq-assist-icon';
    icon.innerHTML = '<i class="fi fi-rr-sparkles"></i>';
    const label = document.createElement('div');
    label.className = 'bsq-assist-label';
    label.textContent = assist.kind === 'instant' ? 'DuckDuckGo instant answer' : 'Search Assist • AI overview';
    head.append(icon, label);
    const text = document.createElement('div');
    text.className = 'bsq-assist-text';
    text.textContent = assist.text || '';
    card.append(head, text);
    const sources = assist.sources || [];
    if (sources.length) {
        const row = document.createElement('div');
        row.className = 'bsq-assist-sources';
        sources.forEach(src => {
            if (!src || !isSafeWebUrl(src.url)) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'bsq-source';
            btn.appendChild(browserFavEl(browserHostOf(src.url), 'fi-rr-globe'));
            const name = document.createElement('span');
            name.textContent = src.name || browserHostOf(src.url);
            btn.appendChild(name);
            btn.addEventListener('click', () => browserOpenUrlInTab(tab, src.url));
            row.appendChild(btn);
        });
        if (row.children.length) card.appendChild(row);
    }
    const foot = document.createElement('div');
    foot.className = 'bsq-assist-foot';
    foot.textContent = assist.kind === 'instant' ? 'From DuckDuckGo instant answers' : 'AI overview by DuckDuckGo. Check important facts.';
    card.appendChild(foot);
    return card;
}

function browserMakeImageTile(img) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'bsq-img-tile';
    const pic = document.createElement('img');
    pic.alt = img.title || 'Image result';
    pic.loading = 'lazy';
    pic.referrerPolicy = 'no-referrer';
    pic.src = img.src;
    pic.addEventListener('error', () => tile.remove());
    const cap = document.createElement('span');
    cap.className = 'bsq-img-cap';
    cap.textContent = img.title || 'Image';
    tile.append(pic, cap);
    tile.addEventListener('click', () => browserOpenLightbox(img.src, img.title));
    return tile;
}

function browserMakeNewsCard(tab, item) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'bsq-news-card';
    if (item.thumb) {
        const pic = document.createElement('img');
        pic.className = 'bsq-news-thumb';
        pic.alt = '';
        pic.loading = 'lazy';
        pic.referrerPolicy = 'no-referrer';
        pic.src = item.thumb;
        pic.addEventListener('error', () => pic.remove());
        card.appendChild(pic);
    }
    const main = document.createElement('span');
    main.className = 'bsq-news-main';
    const meta = document.createElement('span');
    meta.className = 'bsq-news-meta';
    meta.appendChild(browserFavEl(item.host || browserHostOf(item.url), 'fi-rr-globe'));
    const src = document.createElement('span');
    src.textContent = item.source || item.host || 'News';
    meta.appendChild(src);
    if (item.time) {
        const time = document.createElement('span');
        time.className = 'bsq-news-time';
        time.textContent = item.time;
        meta.appendChild(time);
    }
    const title = document.createElement('span');
    title.className = 'bsq-result-title';
    title.textContent = item.title;
    main.append(meta, title);
    if (item.snippet) {
        const snippet = document.createElement('span');
        snippet.className = 'bsq-snippet';
        snippet.textContent = item.snippet;
        main.appendChild(snippet);
    }
    card.appendChild(main);
    card.addEventListener('click', () => browserOpenUrlInTab(tab, item.url));
    return card;
}

function browserRenderSearchTabs(tab) {
    const box = document.getElementById('browser-search-tabs');
    if (!box) return;
    box.innerHTML = '';
    BROWSER_FILTERS.forEach(f => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bsq-tab' + (tab.filter === f.id ? ' active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', tab.filter === f.id ? 'true' : 'false');
        btn.textContent = f.name;
        btn.addEventListener('click', () => browserSearchFilter(f.id));
        box.appendChild(btn);
    });
}

function browserMakeEmptyBox(title, msg, retry) {
    const box = document.createElement('div');
    box.className = 'bsq-empty';
    const t = document.createElement('div');
    t.className = 'bsq-empty-title';
    t.textContent = title;
    const p = document.createElement('div');
    p.className = 'bsq-empty-msg';
    p.textContent = msg;
    box.append(t, p);
    if (retry) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ios-btn';
        btn.textContent = 'Try again';
        btn.addEventListener('click', () => browserSearchRefresh());
        box.appendChild(btn);
    }
    return box;
}

function browserRenderSearchView(tab) {
    const list = document.getElementById('browser-search-list');
    const subEl = document.getElementById('browser-search-sub');
    const input = document.getElementById('browser-search-input');
    if (!list || !tab.search) return;
    if (input && document.activeElement !== input && input.value !== (tab.query || '')) input.value = tab.query || '';
    browserRenderSearchTabs(tab);
    const filter = tab.filter;
    const state = tab.search[filter] || { status: 'idle' };
    const hasData = browserSearchHasData(filter, state);
    const resultCount = filter === 'all' ? ((state.results && state.results.length) || 0) : (filter === 'images' ? ((state.images && state.images.length) || 0) : ((state.news && state.news.length) || 0));
    if (subEl) {
        if (state.status === 'loading' && !hasData) subEl.textContent = 'Searching DuckDuckGo…';
        else if (state.status === 'error' && !hasData) subEl.textContent = 'Search failed';
        else {
            let base = 'DuckDuckGo results';
            if (filter === 'images') base = 'DuckDuckGo image results';
            if (filter === 'news') base = 'DuckDuckGo news results';
            let line = base + (resultCount ? ' • ' + resultCount + (filter === 'images' ? ' images' : ' results') : '');
            if (state.status === 'loading') line += ' • Updating…';
            else if (state.cached && state.time) line += ' • Saved';
            subEl.textContent = line;
        }
    }
    list.innerHTML = '';
    if (state.status === 'error' && !hasData) {
        list.appendChild(browserMakeEmptyBox('DuckDuckGo results did not load', state.error || 'Try again in a moment.', true));
        return;
    }
    if (!hasData && (state.status === 'loading' || state.status === 'idle')) {
        list.appendChild(browserSpinnerEl('Searching DuckDuckGo…'));
        return;
    }
    if (filter === 'all') {
        if (state.assist) list.appendChild(browserMakeAssistCard(tab, state.assist));
        (state.results || []).forEach(r => list.appendChild(browserMakeResultCard(tab, r)));
        if (state.note) {
            const note = document.createElement('div');
            note.className = 'bsq-note';
            note.textContent = state.note;
            list.appendChild(note);
        }
        if (!state.assist && !(state.results || []).length) {
            list.appendChild(browserMakeEmptyBox('No results for “' + (tab.query || '') + '”', 'Check the spelling, or try other words.', true));
        }
    } else if (filter === 'images') {
        const imgs = state.images || [];
        if (imgs.length) {
            const grid = document.createElement('div');
            grid.className = 'bsq-img-grid';
            imgs.forEach(img => grid.appendChild(browserMakeImageTile(img)));
            list.appendChild(grid);
        } else {
            list.appendChild(browserMakeEmptyBox('No image results for “' + (tab.query || '') + '”', 'Try other words, or check the All tab.', true));
        }
    } else {
        const news = state.news || [];
        if (news.length) news.forEach(item => list.appendChild(browserMakeNewsCard(tab, item)));
        else list.appendChild(browserMakeEmptyBox('No news results for “' + (tab.query || '') + '”', 'Try other words, or check the All tab.', true));
    }
}

function browserOpenLightbox(src, title) {
    if (!isSafeWebUrl(src)) return;
    const box = document.getElementById('browser-lightbox');
    const img = document.getElementById('browser-lightbox-img');
    const cap = document.getElementById('browser-lightbox-cap');
    if (!box || !img) return;
    img.src = src;
    img.alt = title || 'Image';
    if (cap) cap.textContent = title || '';
    box.classList.remove('hidden');
}

function browserCloseLightbox() {
    const box = document.getElementById('browser-lightbox');
    const img = document.getElementById('browser-lightbox-img');
    if (box) box.classList.add('hidden');
    if (img) img.removeAttribute('src');
}

function browserHtmlAttr(value) {
    return String(value || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function browserExtractTitle(html) {
    const m = String(html || '').match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (!m) return '';
    return browserDecodeHtml(m[1]).replace(/\s+/g, ' ').trim().slice(0, 90);
}

function browserBridgeScript() {
    return '(function(){' +
        'function send(m){m.zynk="browser-nav";try{parent.postMessage(m,"*");}catch(e){}}' +
        'function abs(u){try{return new URL(String(u||""),document.baseURI).href;}catch(e){return "";}}' +
        'function post(o){o.zynk="browser-dialog";try{parent.postMessage(o,"*");}catch(e){}}' +
        'document.addEventListener("click",function(e){' +
            'var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!a)return;' +
            'var href=abs(a.getAttribute("href"));if(!/^https?:/i.test(href))return;' +
            'var tg=String(a.getAttribute("target")||"").toLowerCase();' +
            'e.preventDefault();e.stopPropagation();' +
            'send({url:href,newTab:!!(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||tg==="_blank")});' +
        '},true);' +
        'window.open=function(u){var href=abs(u);if(/^https?:/i.test(href))send({url:href,newTab:true});return null;};' +
        'window.alert=function(m){post({dialog:"alert",message:String(m==null?"":m)});};' +
        'window.confirm=function(m){post({dialog:"confirm",message:String(m==null?"":m)});return false;};' +
        'window.prompt=function(m){post({dialog:"prompt",message:String(m==null?"":m)});return null;};' +
        'document.addEventListener("auxclick",function(e){if(e.button!==1)return;var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!a)return;var href=abs(a.getAttribute("href"));if(/^https?:/i.test(href)){e.preventDefault();send({url:href,newTab:true});}},true);' +
        'document.addEventListener("submit",function(e){' +
            'var f=e.target;if(!f||!f.tagName||f.tagName!=="FORM")return;e.preventDefault();' +
            'var action=abs(f.getAttribute("action")||"");if(!/^https?:/i.test(action))action=document.baseURI;' +
            'var method=String(f.getAttribute("method")||"get").toLowerCase();var qs="";' +
            'try{var parts=[];new FormData(f).forEach(function(v,k){if(typeof v==="string")parts.push(encodeURIComponent(k)+"="+encodeURIComponent(v));});qs=parts.join("&");}catch(err){}' +
            'if(method==="get"&&qs)action+=(action.indexOf("?")>=0?"&":"?")+qs;' +
            'send({url:action,newTab:false});' +
        '},true);' +
    '})();';
}

function browserPageDocument(html, baseUrl, zoom) {
    let doc = String(html || '');
    doc = doc.replace(/<meta[^>]+http-equiv\s*=\s*["']?Content-Security-Policy["']?[^>]*>/gi, '');
    doc = doc.replace(/<base\b[^>]*>/gi, '');
    const z = (typeof zoom === 'number' && zoom > 0 && zoom !== 100) ? zoom : 100;
    const bridge = '<scr' + 'ipt>' + browserBridgeScript() + '</scr' + 'ipt>';
    const headBits = '<meta name="referrer" content="no-referrer"><base href="' + browserHtmlAttr(baseUrl) + '">' + bridge + (z !== 100 ? '<style>html{zoom:' + (z / 100) + '}</style>' : '');
    const headMatch = doc.match(/<head\b[^>]*>/i);
    if (headMatch) {
        doc = doc.slice(0, headMatch.index + headMatch[0].length) + headBits + doc.slice(headMatch.index + headMatch[0].length);
    } else {
        const htmlMatch = doc.match(/<html\b[^>]*>/i);
        const headOpen = '<head>' + headBits + '</head>';
        if (htmlMatch) doc = doc.slice(0, htmlMatch.index + htmlMatch[0].length) + headOpen + doc.slice(htmlMatch.index + htmlMatch[0].length);
        else doc = '<!DOCTYPE html><html>' + headOpen + '<body>' + doc + '</body></html>';
    }
    return doc;
}

function browserApplyPageDoc(tab, html, url) {
    const frame = document.getElementById('browser-frame');
    if (!frame) return;
    tab.pageLoading = false;
    frame.dataset.loadKey = tab.id + '|' + url + '|z' + (tab.zoom || 100);
    frame.srcdoc = browserPageDocument(html, url, tab.zoom);
    browserSetLoading(false);
    browserUpdateWebStatus(tab);
}

function browserLoadPage(tab, force) {
    const frame = document.getElementById('browser-frame');
    if (!frame) return;
    const url = tab.url;
    if (!url || !isSafeWebUrl(url)) return;
    const key = tab.id + '|' + url + '|z' + (tab.zoom || 100);
    if (!force) {
        const cached = browserPageCache.get(url);
        if (cached) {
            tab.pageHtml = cached.html;
            const cachedTitle = cached.title || browserExtractTitle(cached.html) || browserHostOf(url);
            if (tab.title !== cachedTitle) {
                tab.title = cachedTitle;
                browserReplaceHistory(tab);
                browserSaveTabs();
                browserRenderTabs();
            }
            if (frame.dataset.loadKey !== key) browserApplyPageDoc(tab, cached.html, url);
            else { tab.pageLoading = false; browserSetLoading(false); browserUpdateWebStatus(tab); }
            return;
        }
    }
    if (!force && tab.pageLoading === false && frame.dataset.loadKey === key) return;
    const seq = tab.loadSeq;
    tab.pageLoading = true;
    browserUpdateWebStatus(tab);
    browserSetLoading(true);
    clearTimeout(browserLoadTimer);
    browserLoadTimer = setTimeout(() => { browserSetLoading(false); }, 9000);
    (async () => {
        try {
            const html = await browserFetchPageHtml(url);
            if (tab.loadSeq !== seq || tab.mode !== 'web' || tab.url !== url) return;
            if (!/^\s*</.test(html) || html.length < 250) throw new Error('Empty page');
            if (html.length > 4500000) throw new Error('Page too large');
            const title = browserExtractTitle(html) || browserHostOf(url);
            browserPageCache.set(url, { html, title });
            tab.pageHtml = html;
            if (browserPageCache.size > 10) {
                const oldest = browserPageCache.keys().next().value;
                browserPageCache.delete(oldest);
            }
            tab.title = title;
            tab.pageLoading = false;
            browserRecordVisit('page', title, url, '', tab);
            browserReplaceHistory(tab);
            browserApplyPageDoc(tab, html, url);
            browserSaveTabs();
            browserRenderTabs();
            if (tab.id === browserActiveId) {
                browserSyncChrome(tab);
                browserRenderRecent();
            }
        } catch (err) {
            if (tab.loadSeq !== seq || tab.mode !== 'web' || tab.url !== url) return;
            browserSetError(tab, {
                code: 'ERR_PAGE_FAILED',
                title: 'This page could not open',
                msg: 'This page could not load right now. Try again, or use Reader View for the page text.',
                url: url
            }, true);
        }
    })();
}

function browserPageDialog(data) {
    const msg = String(data.message || '').replace(/\s+/g, ' ').trim().slice(0, 180) || 'The page sent a message.';
    if (data.dialog === 'confirm') {
        islandConfirm('This page asks', msg, 'Confirm', 'Deny', { kicker: 'ZYNKOS BROWSER • PAGE ASKS' }).then(ok => {
            browserToast(ok ? 'You chose Confirm for the page' : 'You chose Deny for the page');
        });
        return;
    }
    if (data.dialog === 'prompt') {
        browserToast('The page asked for text. Text popups are off. The page said: ' + msg);
        return;
    }
    browserToast('Page says: ' + msg);
}

function browserOnFrameMessage(e) {
    const frame = document.getElementById('browser-frame');
    if (!frame || e.source !== frame.contentWindow) return;
    const data = e.data;
    if (!data) return;
    if (data.zynk === 'browser-dialog') { browserPageDialog(data); return; }
    if (data.zynk !== 'browser-nav') return;
    const tab = browserActiveTab();
    if (!tab || tab.mode !== 'web') return;
    const url = browserSafeUrl(data.url || '');
    if (!url) return;
    if (data.newTab) browserNewTabWithUrl(url);
    else browserOpenUrlInTab(tab, url);
}

function browserOpenHistory() {
    browserInit();
    playUiTap();
    const box = document.getElementById('browser-history-overlay');
    if (!box) return;
    browserRenderHistory();
    box.classList.remove('hidden');
}

function browserCloseHistory() {
    const box = document.getElementById('browser-history-overlay');
    if (box) box.classList.add('hidden');
}

function browserClearHistory() {
    islandConfirm('Clear history?', 'This removes all past searches and pages from history.', 'Clear', 'Cancel', { kicker: 'ZYNKOS BROWSER • HISTORY' }).then(ok => {
        if (!ok) return;
        browserVisitLog = [];
        browserSaveVisits();
        browserRenderHistory();
        const tab = browserActiveTab();
        if (tab && tab.mode === 'newtab') browserRenderRecent();
        browserToast('History cleared');
    });
}

function browserSuggestClose() {
    const box = document.getElementById('browser-suggest');
    const input = document.getElementById('browser-url-input');
    if (box) { box.classList.add('hidden'); box.innerHTML = ''; }
    if (input) input.setAttribute('aria-expanded', 'false');
    browserSuggestItems = [];
    browserSuggestIndex = -1;
}

function browserSuggestUpdate() {
    const input = document.getElementById('browser-url-input');
    const box = document.getElementById('browser-suggest');
    if (!input || !box) return;
    if (document.activeElement !== input) { browserSuggestClose(); return; }
    const q = input.value.trim().toLowerCase();
    const seen = {};
    const items = [];
    browserVisitLog.forEach(v => {
        if (!v) return;
        const isSearch = v.kind === 'search';
        const title = isSearch ? (v.query || v.title || '') : (v.title || v.url || '');
        if (!title) return;
        const hay = (title + ' ' + (v.url || '') + ' ' + (v.query || '')).toLowerCase();
        if (q && hay.indexOf(q) < 0) return;
        const key = isSearch ? 's:' + title.toLowerCase() : 'p:' + String(v.url || '').toLowerCase();
        if (seen[key]) return;
        seen[key] = true;
        items.push({
            isSearch,
            title,
            sub: isSearch ? 'Past search • DuckDuckGo' : (browserHostOf(v.url) || v.url),
            url: v.url || '',
            query: v.query || ''
        });
    });
    browserSuggestItems = items.slice(0, 6);
    browserSuggestIndex = -1;
    box.innerHTML = '';
    if (!browserSuggestItems.length) {
        box.classList.add('hidden');
        input.setAttribute('aria-expanded', 'false');
        return;
    }
    browserSuggestItems.forEach((item, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'browser-suggest-item';
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', 'false');
        if (item.isSearch) {
            const ic = document.createElement('span');
            ic.className = 'browser-fav';
            ic.innerHTML = '<i class="fi fi-rr-search"></i>';
            btn.appendChild(ic);
        } else {
            btn.appendChild(browserFavEl(browserHostOf(item.url), 'fi-rr-globe'));
        }
        const main = document.createElement('span');
        main.className = 'browser-suggest-main';
        const t = document.createElement('span');
        t.className = 'browser-suggest-title';
        t.textContent = item.isSearch ? (item.query || item.title) : item.title;
        const s = document.createElement('span');
        s.className = 'browser-suggest-sub';
        s.textContent = item.sub;
        main.append(t, s);
        btn.appendChild(main);
        btn.addEventListener('mousedown', (e) => e.preventDefault());
        btn.addEventListener('click', () => browserSuggestPick(i));
        box.appendChild(btn);
    });
    box.classList.remove('hidden');
    input.setAttribute('aria-expanded', 'true');
}

function browserSuggestMove(dir) {
    const n = browserSuggestItems.length;
    const box = document.getElementById('browser-suggest');
    if (!n || !box) return;
    if (browserSuggestIndex < 0) browserSuggestIndex = dir > 0 ? 0 : n - 1;
    else browserSuggestIndex = (browserSuggestIndex + dir + n) % n;
    Array.prototype.forEach.call(box.children, (el, i) => {
        const on = i === browserSuggestIndex;
        el.classList.toggle('active', on);
        el.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) {
            const top = el.offsetTop;
            const bot = top + el.offsetHeight;
            if (top < box.scrollTop) box.scrollTop = top;
            else if (bot > box.scrollTop + box.clientHeight) box.scrollTop = bot - box.clientHeight;
        }
    });
}

function browserSuggestPick(index) {
    const item = browserSuggestItems[index];
    const tab = browserActiveTab();
    const input = document.getElementById('browser-url-input');
    browserSuggestClose();
    if (!item || !tab) return;
    if (input) input.blur();
    playUiTap();
    if (item.isSearch) browserSearchInTab(tab, item.query || item.title);
    else browserOpenUrlInTab(tab, item.url);
}

function browserUrlKeydown(e) {
    const box = document.getElementById('browser-suggest');
    const open = box && !box.classList.contains('hidden');
    if (e.key === 'ArrowDown') {
        if (!open) browserSuggestUpdate();
        if (browserSuggestItems.length) { e.preventDefault(); browserSuggestMove(1); }
        return;
    }
    if (e.key === 'ArrowUp') {
        if (open && browserSuggestItems.length) { e.preventDefault(); browserSuggestMove(-1); }
        return;
    }
    if (e.key === 'Enter') {
        if (open && browserSuggestIndex >= 0 && browserSuggestItems[browserSuggestIndex]) {
            e.preventDefault();
            browserSuggestPick(browserSuggestIndex);
        }
        return;
    }
    if (e.key === 'Escape') {
        if (open) { e.preventDefault(); e.stopPropagation(); browserSuggestClose(); }
    }
}

function browserOpenFind() {
    const tab = browserActiveTab();
    if (!tab || tab.mode !== 'reader') {
        browserToast('Find works in Reader View. Open Reader View first.');
        return;
    }
    const box = document.getElementById('browser-find');
    const input = document.getElementById('browser-find-input');
    if (!box || !input) return;
    box.classList.remove('hidden');
    input.focus();
    input.select();
    if (input.value) browserFindRun(0);
}

function browserCloseFind(clearInput) {
    const box = document.getElementById('browser-find');
    const input = document.getElementById('browser-find-input');
    browserFindClearMarks();
    browserFindState.query = '';
    if (box) box.classList.add('hidden');
    if (clearInput && input) input.value = '';
    browserFindUpdateCount();
}

function browserFindClearMarks() {
    const body = document.getElementById('browser-reader-body');
    if (body) {
        body.querySelectorAll('mark.br-find-hit').forEach(m => {
            const parent = m.parentNode;
            if (!parent) return;
            parent.replaceChild(document.createTextNode(m.textContent || ''), m);
            parent.normalize();
        });
    }
    browserFindState.hits = [];
    browserFindState.index = -1;
}

function browserFindUpdateCount() {
    const el = document.getElementById('browser-find-count');
    if (!el) return;
    const total = browserFindState.hits.length;
    el.textContent = total && browserFindState.index >= 0 ? (browserFindState.index + 1) + '/' + total : '0/0';
}

function browserFindActivate(scroll) {
    const hits = browserFindState.hits;
    hits.forEach((m, i) => m.classList.toggle('br-find-active', i === browserFindState.index));
    browserFindUpdateCount();
    const cur = hits[browserFindState.index];
    if (cur && scroll && cur.scrollIntoView) {
        try { cur.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) {}
    }
}

function browserFindStep(dir) {
    const hits = browserFindState.hits;
    if (!hits.length) return;
    browserFindState.index = (browserFindState.index + dir + hits.length) % hits.length;
    browserFindActivate(true);
}

function browserFindRun(dir) {
    const input = document.getElementById('browser-find-input');
    const body = document.getElementById('browser-reader-body');
    if (!input || !body) return;
    const q = input.value;
    if (q === browserFindState.query && browserFindState.hits.length) {
        if (dir) browserFindStep(dir);
        return;
    }
    browserFindClearMarks();
    browserFindState.query = q;
    if (!q.trim()) { browserFindUpdateCount(); return; }
    const needle = q.toLowerCase();
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
        if (!node.nodeValue || !node.nodeValue.trim()) continue;
        if (node.nodeValue.toLowerCase().indexOf(needle) >= 0) nodes.push(node);
    }
    nodes.forEach(textNode => {
        const parent = textNode.parentNode;
        if (!parent) return;
        const text = textNode.nodeValue;
        const lower = text.toLowerCase();
        const frag = document.createDocumentFragment();
        let pos = 0;
        let idx = lower.indexOf(needle);
        while (idx >= 0) {
            if (idx > pos) frag.appendChild(document.createTextNode(text.slice(pos, idx)));
            const mark = document.createElement('mark');
            mark.className = 'br-find-hit';
            mark.textContent = text.slice(idx, idx + q.length);
            frag.appendChild(mark);
            browserFindState.hits.push(mark);
            pos = idx + q.length;
            idx = lower.indexOf(needle, pos);
        }
        if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
        parent.replaceChild(frag, textNode);
    });
    browserFindState.index = browserFindState.hits.length ? (dir && dir < 0 ? browserFindState.hits.length - 1 : 0) : -1;
    browserFindActivate(true);
}

function browserFindKeydown(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        browserFindStep(e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        browserCloseFind(true);
    }
}

function browserTimeAgo(ts) {
    const diff = Date.now() - (ts || 0);
    if (diff < 60000) return 'Just now';
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return mins + ' min ago';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + ' h ago';
    const days = Math.floor(hrs / 24);
    if (days < 7) return days + (days === 1 ? ' day ago' : ' days ago');
    try { return new Date(ts).toLocaleDateString(); } catch (e) { return ''; }
}

function browserRenderHistory() {
    const list = document.getElementById('browser-history-list');
    if (!list) return;
    list.innerHTML = '';
    if (!browserVisitLog.length) {
        const empty = document.createElement('div');
        empty.className = 'bsq-empty';
        const t = document.createElement('div');
        t.className = 'bsq-empty-title';
        t.textContent = 'No history yet';
        const p = document.createElement('div');
        p.className = 'bsq-empty-msg';
        p.textContent = 'Searches and pages you open show up here and stay saved.';
        empty.append(t, p);
        list.appendChild(empty);
        return;
    }
    browserVisitLog.forEach(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bho-item';
        const isSearch = item.kind === 'search';
        btn.appendChild(browserFavEl(isSearch ? 'duckduckgo.com' : browserHostOf(item.url), isSearch ? 'fi-rr-search' : 'fi-rr-globe'));
        const main = document.createElement('span');
        main.className = 'bho-main';
        const title = document.createElement('span');
        title.className = 'bho-item-title';
        title.textContent = isSearch ? 'Search: ' + (item.query || item.title) : (item.title || item.url);
        const sub = document.createElement('span');
        sub.className = 'bho-item-sub';
        sub.textContent = (isSearch ? 'DuckDuckGo' : browserHostOf(item.url)) + ' • ' + browserTimeAgo(item.time);
        main.append(title, sub);
        btn.appendChild(main);
        btn.addEventListener('click', () => {
            const tab = browserActiveTab();
            if (!tab) return;
            browserCloseHistory();
            if (isSearch) browserSearchInTab(tab, item.query || item.title);
            else browserOpenUrlInTab(tab, item.url);
        });
        list.appendChild(btn);
    });
}

function browserRenderRecent() {
    const wrap = document.getElementById('browser-recent-wrap');
    const box = document.getElementById('browser-recent');
    if (!wrap || !box) return;
    const items = browserVisitLog.slice(0, 4);
    wrap.classList.toggle('hidden', !items.length);
    box.innerHTML = '';
    items.forEach(item => {
        const isSearch = item.kind === 'search';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bn-recent-item';
        btn.appendChild(browserFavEl(isSearch ? 'duckduckgo.com' : browserHostOf(item.url), isSearch ? 'fi-rr-search' : 'fi-rr-globe'));
        const t = document.createElement('span');
        t.className = 'bn-recent-title';
        t.textContent = isSearch ? 'Search: ' + (item.query || item.title) : (item.title || item.url);
        btn.appendChild(t);
        const host = document.createElement('span');
        host.className = 'bn-recent-host';
        host.textContent = isSearch ? 'DuckDuckGo' : browserHostOf(item.url);
        btn.appendChild(host);
        btn.addEventListener('click', () => {
            const tab = browserActiveTab();
            if (!tab) return;
            if (isSearch) browserSearchInTab(tab, item.query || item.title);
            else browserOpenUrlInTab(tab, item.url);
        });
        box.appendChild(btn);
    });
}

function browserToast(text) {
    const el = document.getElementById('browser-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function browserIsBookmarked(url) {
    return Boolean(url && browserBookmarks.some(b => b.url === url));
}

function browserSaveBookmarks() {
    try { localStorage.setItem(BROWSER_BOOKMARKS_KEY, JSON.stringify(browserBookmarks)); } catch (e) {}
}

function browserSyncStar(tab) {
    const star = document.getElementById('browser-star-btn');
    if (!star) return;
    const can = Boolean(tab && tab.url && isSafeWebUrl(tab.url) && (tab.mode === 'web' || tab.mode === 'reader' || tab.mode === 'error'));
    const marked = can && browserIsBookmarked(tab.url);
    star.disabled = !can;
    star.classList.toggle('active', marked);
    star.setAttribute('aria-label', marked ? 'Remove bookmark' : 'Bookmark this page');
}

function browserToggleBookmark() {
    browserInit();
    const tab = browserActiveTab();
    if (!tab || !tab.url || !isSafeWebUrl(tab.url)) return;
    const url = tab.url;
    const idx = browserBookmarks.findIndex(b => b.url === url);
    if (idx >= 0) {
        browserBookmarks.splice(idx, 1);
        browserToast('Bookmark removed');
    } else {
        const title = String(tab.title || '').trim();
        browserBookmarks.unshift({ url, title: (title && title !== 'New Tab' ? title : browserHostOf(url)) || url, time: Date.now() });
        if (browserBookmarks.length > BROWSER_MAX_BOOKMARKS) browserBookmarks.length = BROWSER_MAX_BOOKMARKS;
        browserToast('Bookmark added');
    }
    playUiTap();
    browserSaveBookmarks();
    browserSyncStar(tab);
    const marks = document.getElementById('browser-bookmarks-overlay');
    if (marks && !marks.classList.contains('hidden')) browserRenderBookmarks();
    const menu = document.getElementById('browser-menu-overlay');
    if (menu && !menu.classList.contains('hidden')) browserRenderMenu();
    if (tab.mode === 'newtab') browserRenderMarks();
}

function browserOpenBookmarks() {
    browserInit();
    playUiTap();
    browserClosePanels();
    const box = document.getElementById('browser-bookmarks-overlay');
    if (!box) return;
    browserRenderBookmarks();
    box.classList.remove('hidden');
}

function browserCloseBookmarks() {
    browserClosePanels();
}

function browserRenderBookmarks() {
    const list = document.getElementById('browser-bookmarks-list');
    if (!list) return;
    list.innerHTML = '';
    browserDisarmClears();
    if (!browserBookmarks.length) {
        const empty = document.createElement('div');
        empty.className = 'bsq-empty';
        const t = document.createElement('div');
        t.className = 'bsq-empty-title';
        t.textContent = 'No bookmarks yet';
        const p = document.createElement('div');
        p.className = 'bsq-empty-msg';
        p.textContent = 'Open a page and tap the bookmark button to save it here. Bookmarks stay saved.';
        empty.append(t, p);
        list.appendChild(empty);
        return;
    }
    browserBookmarks.forEach(mark => {
        const row = document.createElement('div');
        row.className = 'bho-row';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bho-item';
        btn.appendChild(browserFavEl(browserHostOf(mark.url), 'fi-rr-globe'));
        const main = document.createElement('span');
        main.className = 'bho-main';
        const title = document.createElement('span');
        title.className = 'bho-item-title';
        title.textContent = mark.title || browserHostOf(mark.url) || mark.url;
        const sub = document.createElement('span');
        sub.className = 'bho-item-sub';
        sub.textContent = browserHostOf(mark.url) + (mark.time ? ' • ' + browserTimeAgo(mark.time) : '');
        main.append(title, sub);
        btn.appendChild(main);
        btn.addEventListener('click', () => {
            const tab = browserActiveTab();
            if (!tab) return;
            browserClosePanels();
            browserOpenUrlInTab(tab, mark.url);
        });
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'bho-del';
        del.setAttribute('aria-label', 'Remove bookmark');
        del.innerHTML = '<i class="fi fi-rr-trash"></i>';
        del.addEventListener('click', () => {
            browserBookmarks = browserBookmarks.filter(b => b.url !== mark.url);
            browserSaveBookmarks();
            browserRenderBookmarks();
            const cur = browserActiveTab();
            if (cur) browserSyncStar(cur);
            if (cur && cur.mode === 'newtab') browserRenderMarks();
            browserToast('Bookmark removed');
        });
        row.append(btn, del);
        list.appendChild(row);
    });
}

function browserClearBookmarks() {
    if (!browserBookmarks.length) return;
    islandConfirm('Clear bookmarks?', 'This removes all saved bookmarks. This cannot be undone.', 'Clear', 'Keep', { kicker: 'ZYNKOS BROWSER • BOOKMARKS' }).then(ok => {
        if (!ok) return;
        browserBookmarks = [];
        browserSaveBookmarks();
        browserRenderBookmarks();
        const cur = browserActiveTab();
        if (cur) {
            browserSyncStar(cur);
            if (cur.mode === 'newtab') browserRenderMarks();
        }
        browserToast('Bookmarks cleared');
    });
}

function browserRenderMarks() {
    const wrap = document.getElementById('browser-marks-wrap');
    const box = document.getElementById('browser-marks');
    if (!wrap || !box) return;
    const items = browserBookmarks.slice(0, 8);
    wrap.classList.toggle('hidden', !items.length);
    box.innerHTML = '';
    items.forEach(mark => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bn-mark';
        btn.title = mark.url;
        btn.appendChild(browserFavEl(browserHostOf(mark.url), 'fi-rr-globe'));
        const t = document.createElement('span');
        t.className = 'bn-mark-title';
        t.textContent = mark.title || browserHostOf(mark.url) || mark.url;
        btn.appendChild(t);
        btn.addEventListener('click', () => {
            const tab = browserActiveTab();
            if (tab) browserOpenUrlInTab(tab, mark.url);
        });
        box.appendChild(btn);
    });
}

function browserOpenMenu() {
    browserInit();
    playUiTap();
    browserClosePanels();
    const box = document.getElementById('browser-menu-overlay');
    if (!box) return;
    browserRenderMenu();
    box.classList.remove('hidden');
}

function browserCloseMenu() {
    browserClosePanels();
}

function browserRenderMenu() {
    const tab = browserActiveTab();
    if (!tab) return;
    const zoomEl = document.getElementById('browser-menu-zoom');
    const hint = document.getElementById('browser-menu-zoom-hint');
    const val = document.getElementById('browser-menu-zoom-val');
    const markBtn = document.getElementById('browser-menu-bookmark');
    const markLabel = document.getElementById('browser-menu-bookmark-label');
    const copyBtn = document.getElementById('browser-menu-copy');
    const saveBtn = document.getElementById('browser-menu-save');
    const hasUrl = Boolean(tab.url && isSafeWebUrl(tab.url) && (tab.mode === 'web' || tab.mode === 'reader' || tab.mode === 'error'));
    const canZoom = hasUrl && (tab.mode === 'web' || tab.mode === 'reader');
    const canCopy = hasUrl || (tab.mode === 'search' && Boolean(tab.query));
    if (zoomEl) zoomEl.classList.toggle('hidden', !canZoom);
    if (hint) hint.classList.toggle('hidden', canZoom);
    if (val) val.textContent = (tab.zoom || 100) + '%';
    const marked = hasUrl && browserIsBookmarked(tab.url);
    if (markBtn) {
        markBtn.classList.toggle('hidden', !hasUrl);
        markBtn.classList.toggle('active', marked);
    }
    if (markLabel) markLabel.textContent = marked ? 'Remove bookmark' : 'Bookmark this page';
    if (copyBtn) copyBtn.classList.toggle('hidden', !canCopy);
    const canSave = (tab.mode === 'web' && hasUrl) || (tab.mode === 'reader' && Boolean(tab.reader));
    if (saveBtn) saveBtn.classList.toggle('hidden', !canSave);
}

function browserApplyZoom(tab) {
    if (!tab) return;
    if (tab.mode === 'web' && tab.pageHtml) {
        browserApplyPageDoc(tab, tab.pageHtml, tab.url);
    } else if (tab.mode === 'reader') {
        const body = document.getElementById('browser-reader-body');
        if (body) body.style.setProperty('--br-zoom', String((tab.zoom || 100) / 100));
    }
}

function browserSetZoom(next) {
    const tab = browserActiveTab();
    if (!tab) return;
    const hasUrl = tab.url && isSafeWebUrl(tab.url);
    if (!hasUrl || (tab.mode !== 'web' && tab.mode !== 'reader')) {
        browserToast('Open a web page or Reader View to use zoom');
        return;
    }
    const z = Math.max(50, Math.min(200, Math.round(next)));
    if (z === tab.zoom) return;
    playUiTap();
    tab.zoom = z;
    browserSaveTabs();
    browserApplyZoom(tab);
    browserRenderMenu();
}

function browserStepZoom(dir) {
    const tab = browserActiveTab();
    if (!tab) return;
    const cur = BROWSER_ZOOM_STEPS.includes(tab.zoom) ? tab.zoom : 100;
    const idx = BROWSER_ZOOM_STEPS.indexOf(cur);
    const nextIdx = Math.max(0, Math.min(BROWSER_ZOOM_STEPS.length - 1, idx + dir));
    browserSetZoom(BROWSER_ZOOM_STEPS[nextIdx]);
}

function browserZoomIn() { browserStepZoom(1); }
function browserZoomOut() { browserStepZoom(-1); }

function browserZoomReset() {
    const tab = browserActiveTab();
    if (tab) browserSetZoom(100);
}

function browserCopyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            if (ok) resolve(); else reject(new Error('copy failed'));
        } catch (e) { reject(e); }
    });
}

function browserCopyLink() {
    const tab = browserActiveTab();
    if (!tab) return;
    let target = '';
    if (tab.mode === 'search' && tab.query) target = 'https://duckduckgo.com/?q=' + encodeURIComponent(tab.query);
    else if (tab.url && isSafeWebUrl(tab.url)) target = tab.url;
    if (!target) return;
    playUiTap();
    browserCopyText(target).then(() => browserToast('Link copied')).catch(() => browserToast('Could not copy the link'));
}

function browserDownloadText(filename, text, mime) {
    try {
        const blob = new Blob([text], { type: mime || 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        return true;
    } catch (e) {
        return false;
    }
}

function browserSafeFileName(title) {
    const base = String(title || 'page').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70);
    return base || 'page';
}

async function browserSavePage() {
    const tab = browserActiveTab();
    if (!tab) return;
    playUiTap();
    if (tab.mode === 'reader' && tab.reader) {
        const ok = browserDownloadText(browserSafeFileName(tab.reader.title || tab.title) + '.md', tab.reader.markdown || '', 'text/markdown');
        browserToast(ok ? 'Page saved' : 'Could not save the page');
        browserClosePanels();
        return;
    }
    if (tab.mode !== 'web' || !tab.url || !isSafeWebUrl(tab.url)) return;
    browserClosePanels();
    if (tab.pageHtml) {
        const ok = browserDownloadText(browserSafeFileName(tab.title) + '.html', tab.pageHtml, 'text/html');
        browserToast(ok ? 'Page saved' : 'Could not save the page');
        return;
    }
    browserToast('Preparing the page…');
    try {
        const html = await browserFetchPageHtml(tab.url);
        const ok = browserDownloadText(browserSafeFileName(tab.title) + '.html', html, 'text/html');
        browserToast(ok ? 'Page saved' : 'Could not save the page');
    } catch (e) {
        browserToast('Could not save the page');
    }
}

function browserClearBrowsingData() {
    islandConfirm('Clear browsing data?', 'This removes history, recent searches and cached pages. Bookmarks stay.', 'Clear', 'Cancel', { kicker: 'ZYNKOS BROWSER • DATA' }).then(ok => {
        if (!ok) return;
        browserVisitLog = [];
        browserSaveVisits();
        browserSearchCache = {};
        browserSaveSearchCache();
        browserPageCache.clear();
        const tab = browserActiveTab();
        if (tab && tab.mode === 'newtab') browserRenderRecent();
        browserToast('Browsing data cleared. Bookmarks are kept.');
        browserRenderMenu();
    });
}

function browserNewPrivateTab() {
    browserInit();
    playUiTap();
    browserClosePanels();
    if (browserTabs.length >= BROWSER_MAX_TABS) {
        triggerNotification('ZynkBrowser', 'Close a tab before you open a new one.', 'settings');
        return;
    }
    const tab = browserMakeTab({ private: true, title: 'Private Tab' });
    browserTabs.push(tab);
    browserActiveId = tab.id;
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
    browserToast('Private tab. History is off in this tab.');
}

function browserKeydown(e) {
    const app = document.getElementById('app-browser');
    if (!app || app.classList.contains('hidden')) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = String(e.key || '').toLowerCase();
    if (key === 'escape') {
        const findBox = document.getElementById('browser-find');
        if (findBox && !findBox.classList.contains('hidden')) { e.preventDefault(); browserCloseFind(true); return; }
        const open = document.querySelector('#browser-history-overlay:not(.hidden), #browser-bookmarks-overlay:not(.hidden), #browser-menu-overlay:not(.hidden), #browser-lightbox:not(.hidden)');
        if (open) { e.preventDefault(); browserClosePanels(); }
        return;
    }
    if (document.querySelector('.profile-modal:not(.hidden), #app-switcher:not(.hidden), #ui-dialog:not(.hidden)')) return;
    if (mod && key === 'l') {
        e.preventDefault();
        const input = document.getElementById('browser-url-input');
        if (input) { input.focus(); input.select(); }
        return;
    }
    if (mod && key === 't') { e.preventDefault(); browserNewTab(); return; }
    if (mod && key === 'w') { e.preventDefault(); const tab = browserActiveTab(); if (tab) browserCloseTab(tab.id); return; }
    if (mod && key === 'd') { e.preventDefault(); browserToggleBookmark(); return; }
    if (mod && key === 'f') {
        const tab = browserActiveTab();
        if (tab && tab.mode === 'reader') { e.preventDefault(); browserOpenFind(); }
        return;
    }
    if (mod && (key === '=' || key === '+')) { e.preventDefault(); browserZoomIn(); return; }
    if (mod && key === '-') { e.preventDefault(); browserZoomOut(); return; }
    if (mod && key === '0') { e.preventDefault(); browserZoomReset(); return; }
    if (e.altKey && key === 'arrowleft') { e.preventDefault(); browserGoBack(); return; }
    if (e.altKey && key === 'arrowright') { e.preventDefault(); browserGoForward(); }
}

function browserEnterReader(tab, opts) {
    if (!tab || !tab.url || !isSafeWebUrl(tab.url)) return;
    opts = opts || {};
    browserCloseFind(true);
    tab.loadSeq++;
    tab.mode = 'reader';
    tab.title = (browserHostOf(tab.url) || 'Reader') + ' — Reader';
    tab.reader = null; tab.readerError = null; tab.readerLoading = true; tab.error = null; tab.pageLoading = false;
    if (opts.replace) browserReplaceHistory(tab); else browserPushHistory(tab);
    browserSaveTabs();
    browserRenderTabs();
    browserRenderActive();
    browserFetchReader(tab, tab.loadSeq);
}

async function browserFetchReader(tab, seq) {
    const url = tab.url;
    try {
        const text = await browserFetchReaderText(url);
        if (tab.loadSeq !== seq || tab.mode !== 'reader' || tab.url !== url) return;
        const parsed = browserParseReader(text, url);
        tab.reader = parsed;
        tab.readerLoading = false;
        tab.readerError = null;
        if (parsed.title) tab.title = parsed.title;
        browserRecordVisit('page', parsed.title || browserHostOf(url), url, '', tab);
        browserReplaceHistory(tab);
        browserSaveTabs();
        browserRenderTabs();
        if (tab.id === browserActiveId) browserRenderActive();
    } catch (err) {
        if (tab.loadSeq !== seq || tab.mode !== 'reader') return;
        tab.readerLoading = false;
        browserSetError(tab, {
            code: 'ERR_READER_FAILED',
            title: 'Reader View could not load this page',
            msg: 'The page may be busy, too large or offline. Try the page view again, use Reader View again, or open it outside ZynkOS.',
            url: url
        }, true);
    }
}

function browserToggleReader() {
    const tab = browserActiveTab();
    if (!tab) return;
    if (!tab.url || !isSafeWebUrl(tab.url)) return;
    playUiTap();
    if (tab.mode === 'reader') {
        browserOpenUrlInTab(tab, tab.url, { replace: true });
        return;
    }
    browserEnterReader(tab, { replace: tab.mode === 'error' });
}

function browserReaderToLive() {
    const tab = browserActiveTab();
    if (!tab || !tab.url || !isSafeWebUrl(tab.url)) return;
    playUiTap();
    browserOpenUrlInTab(tab, tab.url, { replace: true });
}

function browserAppendInline(parent, raw, baseUrl) {
    const text = String(raw || '');
    const tokenRe = /(!?\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\))|(\*\*([^*]+)\*\*)|(__([^_]+)__)|(`([^`]+)`)/g;
    let last = 0;
    let m;
    const addText = (t) => { if (t) parent.appendChild(document.createTextNode(t)); };
    while ((m = tokenRe.exec(text))) {
        addText(text.slice(last, m.index));
        last = tokenRe.lastIndex;
        if (m[1]) {
            const label = m[2] || '';
            const url = browserSafeUrl(m[3], baseUrl);
            if (m[1].charAt(0) === '!') {
                if (url) {
                    const img = document.createElement('img');
                    img.src = url;
                    img.alt = label;
                    img.loading = 'lazy';
                    img.referrerPolicy = 'no-referrer';
                    img.addEventListener('error', () => img.remove());
                    parent.appendChild(img);
                } else {
                    addText(label);
                }
            } else if (url) {
                const a = document.createElement('a');
                a.href = url;
                a.rel = 'noopener noreferrer';
                a.setAttribute('data-browser-url', url);
                a.textContent = label || url;
                parent.appendChild(a);
            } else {
                addText(label || m[3]);
            }
        } else if (m[4]) {
            const strong = document.createElement('strong');
            strong.textContent = m[5];
            parent.appendChild(strong);
        } else if (m[6]) {
            const strong = document.createElement('strong');
            strong.textContent = m[7];
            parent.appendChild(strong);
        } else if (m[8]) {
            const code = document.createElement('code');
            code.textContent = m[9];
            parent.appendChild(code);
        }
    }
    addText(text.slice(last));
}

function browserCleanReaderMd(markdown) {
    return String(markdown || '').replace(/\[((?:!\[[^\]]*\]\([^)]*\))+)([^\]]*)\]\(([^)]+)\)/g, (m, imgs, text, url) => {
        const label = text.trim();
        return label ? '[' + label + '](' + url + ')' : '';
    });
}

function browserRenderMarkdown(container, markdown, baseUrl) {
    container.innerHTML = '';
    const lines = String(markdown || '').replace(/\r/g, '').split('\n');
    let para = [];
    let i = 0;
    const listRe = /^(\s*)([-*+]|\d+[.)])(?:\s+(.*))?$/;
    const nextTextLine = (from) => {
        let k = from;
        while (k < lines.length) {
            const t = lines[k].trim();
            if (t) return { index: k, text: t };
            k++;
        }
        return null;
    };
    const flushPara = () => {
        const text = para.join(' ').trim();
        para = [];
        if (!text) return;
        const p = document.createElement('p');
        browserAppendInline(p, text, baseUrl);
        container.appendChild(p);
    };
    while (i < lines.length) {
        const rawLine = lines[i];
        const trimmed = rawLine.trim();
        if (/^```/.test(trimmed)) {
            flushPara();
            const buf = [];
            i++;
            while (i < lines.length && !/^```/.test(lines[i].trim())) { buf.push(lines[i]); i++; }
            i++;
            const pre = document.createElement('pre');
            const code = document.createElement('code');
            code.textContent = buf.join('\n');
            pre.appendChild(code);
            container.appendChild(pre);
            continue;
        }
        if (!trimmed) { flushPara(); i++; continue; }
        const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
        if (heading) {
            flushPara();
            const level = Math.min(6, heading[1].length + 1);
            const el = document.createElement('h' + level);
            browserAppendInline(el, heading[2].replace(/\s+#+\s*$/, ''), baseUrl);
            container.appendChild(el);
            i++;
            continue;
        }
        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            flushPara();
            container.appendChild(document.createElement('hr'));
            i++;
            continue;
        }
        if (/^>\s?/.test(trimmed)) {
            flushPara();
            const buf = [];
            while (i < lines.length && /^>\s?/.test(lines[i].trim())) { buf.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
            const quote = document.createElement('blockquote');
            browserAppendInline(quote, buf.join(' '), baseUrl);
            container.appendChild(quote);
            continue;
        }
        const listMatch = rawLine.match(listRe);
        if (listMatch) {
            flushPara();
            const ordered = /\d/.test(listMatch[2]);
            const list = document.createElement(ordered ? 'ol' : 'ul');
            while (i < lines.length) {
                const m = lines[i].match(listRe);
                if (!m) break;
                let itemText = (m[3] || '').trim();
                i++;
                if (!itemText) {
                    const next = nextTextLine(i);
                    if (next && !listRe.test(lines[next.index])) {
                        itemText = next.text;
                        i = next.index + 1;
                    }
                }
                if (!itemText) continue;
                const item = document.createElement('li');
                browserAppendInline(item, itemText, baseUrl);
                list.appendChild(item);
            }
            if (list.children.length) container.appendChild(list);
            continue;
        }
        if (/^\|/.test(trimmed)) {
            if (/^\|?[\s:|-]+\|?$/.test(trimmed) && /-/.test(trimmed)) { i++; continue; }
            para.push(trimmed.replace(/^\|+/, '').replace(/\|+$/, '').split('|').map(c => c.trim()).filter(Boolean).join('  ·  '));
            i++;
            continue;
        }
        para.push(trimmed);
        i++;
    }
    flushPara();
}

function browserRenderReaderView(tab) {
    const body = document.getElementById('browser-reader-body');
    const hostEl = document.getElementById('browser-reader-host');
    if (!body) return;
    body.style.setProperty('--br-zoom', String((tab.zoom || 100) / 100));
    if (hostEl) hostEl.textContent = (tab.reader && tab.reader.source ? browserHostOf(tab.reader.source) : browserHostOf(tab.url)) || 'Reader View';
    if (tab.readerLoading) {
        body.innerHTML = '';
        body.appendChild(browserSpinnerEl('Loading Reader View…'));
        return;
    }
    if (!tab.reader) {
        body.innerHTML = '';
        return;
    }
    const md = browserCleanReaderMd(tab.reader.markdown);
    body.innerHTML = '';
    const firstLine = md.split(/\r?\n/).map(l => l.trim()).find(l => l) || '';
    if (!/^#\s+/.test(firstLine)) {
        const h = document.createElement('h1');
        h.textContent = tab.reader.title || browserHostOf(tab.url) || 'Reader View';
        body.appendChild(h);
        const src = document.createElement('div');
        src.className = 'br-source';
        src.textContent = (browserHostOf(tab.reader.source || tab.url) || '') + ' • Reader View';
        body.appendChild(src);
    }
    browserRenderMarkdown(body, md, tab.reader.source || tab.url);
    const findBox = document.getElementById('browser-find');
    const findInput = document.getElementById('browser-find-input');
    if (findBox && findInput && !findBox.classList.contains('hidden') && findInput.value) {
        browserFindClearMarks();
        browserFindState.query = '';
        browserFindRun(0);
    }
}

function browserRenderErrorView(tab) {
    const err = tab.error || {};
    const codeEl = document.getElementById('browser-error-code');
    const iconEl = document.getElementById('browser-error-icon');
    const titleEl = document.getElementById('browser-error-title');
    const msgEl = document.getElementById('browser-error-msg');
    const urlEl = document.getElementById('browser-error-url');
    const actionsEl = document.getElementById('browser-error-actions');
    const hintEl = document.getElementById('browser-error-hint');
    if (!codeEl || !actionsEl) return;
    codeEl.textContent = err.code || 'ERR_BROWSER';
    const offline = err.code === 'ERR_INTERNET_DISCONNECTED';
    if (iconEl) iconEl.innerHTML = '<i class="fi ' + (offline ? 'fi-rr-wifi-slash' : 'fi-rr-triangle-warning') + '"></i>';
    if (titleEl) titleEl.textContent = err.title || 'This page could not open';
    if (msgEl) msgEl.textContent = err.msg || '';
    const url = err.url || tab.url || '';
    if (urlEl) {
        urlEl.textContent = url;
        urlEl.classList.toggle('hidden', !url);
    }
    if (hintEl) hintEl.textContent = '';
    actionsEl.innerHTML = '';
    const addBtn = (label, iconCls, primary, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ios-btn ' + (primary ? 'be-primary' : 'secondary');
        b.innerHTML = '<i class="fi ' + iconCls + '"></i> ';
        b.appendChild(document.createTextNode(label));
        b.addEventListener('click', fn);
        actionsEl.appendChild(b);
    };
    const addExt = (label) => {
        const a = document.createElement('a');
        a.className = 'ios-btn secondary';
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.innerHTML = '<i class="fi fi-rr-arrow-up-right-from-square"></i> ';
        a.appendChild(document.createTextNode(label));
        actionsEl.appendChild(a);
    };
    if (err.code === 'ERR_READER_FAILED') {
        if (url) addBtn('Open page view', 'fi-rr-globe', true, () => browserOpenUrlInTab(tab, url, { replace: true }));
        if (url) addBtn('Try Reader View again', 'fi-rr-refresh', false, () => browserEnterReader(tab, { replace: true }));
        if (url) addExt('Open outside ZynkOS');
    } else if (offline) {
        if (url) addBtn('Try again', 'fi-rr-refresh', true, () => browserOpenUrlInTab(tab, url, { replace: true }));
    } else {
        if (url) addBtn('Try again', 'fi-rr-refresh', true, () => browserOpenUrlInTab(tab, url, { replace: true }));
        if (url) addBtn('Open in Reader View', 'fi-rr-document', false, () => browserEnterReader(tab, { replace: true }));
        if (url) addExt('Open outside ZynkOS');
        if (hintEl) hintEl.textContent = 'Page view loads sites inside ZynkBrowser. Links stay in the app.';
    }
}

function browserReload() {
    const tab = browserActiveTab();
    if (!tab) return;
    playUiTap();
    if (tab.mode === 'newtab') { browserRenderActive(); return; }
    if (tab.mode === 'search') {
        browserEnsureSearch(tab, tab.filter, { force: true });
        return;
    }
    if (tab.mode === 'web') {
        browserPageCache.delete(tab.url);
        tab.loadSeq++;
        tab.pageLoading = true;
        browserRenderActive();
        return;
    }
    if (tab.mode === 'reader') {
        browserEnterReader(tab, { replace: true });
        return;
    }
    if (tab.mode === 'error') {
        if (tab.error && tab.error.code === 'ERR_READER_FAILED') browserEnterReader(tab, { replace: true });
        else if (tab.url) browserOpenUrlInTab(tab, tab.url, { replace: true });
    }
}

function browserRenderShortcuts() {
    const box = document.getElementById('browser-shortcuts');
    if (!box || box.dataset.ready === '1') return;
    box.dataset.ready = '1';
    BROWSER_SHORTCUTS.forEach(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bn-shortcut';
        const icon = document.createElement('span');
        icon.className = 'bn-shortcut-icon';
        icon.style.background = item.grad;
        icon.textContent = item.name.charAt(0).toUpperCase();
        const label = document.createElement('span');
        label.textContent = item.name;
        btn.append(icon, label);
        btn.addEventListener('click', () => {
            const tab = browserActiveTab();
            if (tab) browserOpenUrlInTab(tab, item.url);
        });
        box.appendChild(btn);
    });
}

function quickSafariSearch(term) {
    browserInit();
    const tab = browserActiveTab();
    if (!tab) return;
    playUiTap();
    browserSearchInTab(tab, String(term || ''));
}

function searchZynkSafari(e) {
    browserSubmit(e);
}

function openZHorizonStart() {
    browserInit();
    const tab = browserActiveTab();
    if (tab) browserNewTabEntry(tab);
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
    try { camAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) { camAudioStream = null; }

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
    camMediaRecorder.onerror = () => { camSetStatus('Recording stopped due to an error'); camCleanupRecordingResources(); };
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

const TERM_COMMANDS = [
    ['help', 'show all commands'],
    ['about', 'show ZynkOS version and device'],
    ['status', 'show system status'],
    ['whoami', 'show the signed-in account'],
    ['profile', 'show your name, level and credits'],
    ['level', 'show your level and XP'],
    ['credits', 'show your Z-credits'],
    ['battery', 'show the battery level'],
    ['date', 'show the date and time'],
    ['uptime', 'show how long ZynkOS has been open'],
    ['apps', 'list installed apps'],
    ['open <app>', 'open an app (for example: open notes)'],
    ['echo <text>', 'print text back'],
    ['calc <math>', 'do math (for example: calc (4+6)*3)'],
    ['random [max]', 'pick a random number'],
    ['flip', 'flip a coin'],
    ['notify <text>', 'send a test notification'],
    ['wallpaper <name>', 'set a paper wallpaper (plum, ocean, emerald, sunset, obsidian, indigo)'],
    ['lock', 'lock the screen'],
    ['history', 'show your recent commands'],
    ['clear', 'clear the terminal']
];
const TERM_PAPER_WALLS = ['plum', 'ocean', 'emerald', 'sunset', 'obsidian', 'indigo'];
let termHistory = [];
let termHistoryIdx = -1;
let termOpenedAt = Date.now();

function termCalc(expr) {
    const clean = String(expr).replace(/\s+/g, '');
    if (!clean || !/^[0-9+\-*/().%^]+$/.test(clean)) return null;
    try {
        const val = Function('"use strict"; return (' + clean.replace(/\^/g, '**') + ');')();
        if (typeof val !== 'number' || !isFinite(val)) return null;
        return String(Math.round(val * 1e10) / 1e10);
    } catch (_) {
        return null;
    }
}

(function initTerminalHistory() {
    const input = document.getElementById('term-input');
    if (!input) return;
    input.addEventListener('keydown', (e) => {
        if (!termHistory.length) return;
        if (e.key === 'ArrowUp') { e.preventDefault(); termHistoryIdx = Math.max(0, termHistoryIdx - 1); input.value = termHistory[termHistoryIdx] || ''; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); termHistoryIdx = Math.min(termHistory.length, termHistoryIdx + 1); input.value = termHistory[termHistoryIdx] || ''; }
    });
})();

function runTerminalCmd(e) {
    e.preventDefault();
    const input = document.getElementById('term-input');
    const out = document.getElementById('term-output');
    const cmd = input.value.trim();
    if (!cmd) return;
    playUiTap();
    input.value = '';
    if (termHistory[termHistory.length - 1] !== cmd) termHistory.push(cmd);
    if (termHistory.length > 60) termHistory.shift();
    termHistoryIdx = termHistory.length;
    const low = cmd.toLowerCase();
    const arg = cmd.slice(cmd.indexOf(' ') + 1).trim();
    const lowArg = arg.toLowerCase();
    let reply = `Unknown command: ${cmd}. Type "help" for the list.`;
    if (low === 'help') {
        reply = 'Commands: ' + TERM_COMMANDS.map(c => c[0]).join(', ');
        const line1 = document.createElement('div');
        line1.style.cssText = 'margin-top:6px;color:#fff;';
        line1.textContent = `zynk@os:~$ ${cmd}`;
        const line2 = document.createElement('div');
        line2.textContent = reply;
        out.append(line1, line2);
        TERM_COMMANDS.forEach(c => {
            const row = document.createElement('div');
            row.style.cssText = 'opacity:0.85;';
            row.textContent = `  ${c[0].padEnd(20, ' ')} ${c[1]}`;
            out.appendChild(row);
        });
        out.scrollTop = out.scrollHeight;
        return;
    }
    else if (low === 'whoami') reply = currentUser ? `${currentUser.username} (${currentUser.zynk_email}) • ${currentUser.phone_number || ''}` : 'guest@zynkos.me';
    else if (low === 'profile') {
        if (!currentUser || !currentUser.id) reply = 'Not signed in. Open Settings > ZynkOS ID to sign in.';
        else reply = `${currentUser.display_name || currentUser.username} • @${currentUser.username} • ${currentUser.role || 'member'} • Level ${typeof levelInfo === 'function' ? levelInfo(currentUser.xp || 0).level : 1} • ${currentUser.z_credits || 0} Z`;
    }
    else if (low === 'level' || low === 'xp') {
        if (!currentUser || !currentUser.id) reply = 'Not signed in.';
        else {
            const li = typeof levelInfo === 'function' ? levelInfo(currentUser.xp || 0) : { level: 1, into: 0, need: 0 };
            reply = `Level ${li.level} • ${(currentUser.xp || 0).toLocaleString()} XP • ${li.into} / ${li.need} to the next level`;
        }
    }
    else if (low === 'credits' || low === 'balance') reply = currentUser && currentUser.id ? `You have ${currentUser.z_credits || 0} Z-credits.` : 'Not signed in.';
    else if (low === 'about' || low === 'version' || low === 'ver') {
        const ver = (typeof zynkosCurrentVersion !== 'undefined' && zynkosCurrentVersion) || '2.8.0';
        reply = `ZynkOS ${ver} • ${typeof deviceInfo === 'function' ? deviceInfo().os + ' • ' + deviceInfo().browser : 'Web browser'} • ${window.location.hostname || 'zynkos.linkpc.net'}`;
    }
    else if (low === 'status') reply = `ZynkOS ${(typeof zynkosCurrentVersion !== 'undefined' && zynkosCurrentVersion) || '2.8.0'} • Cloud: ${zynkCloudConnected ? 'Online' : 'Offline'} • Network: ${navigator.onLine ? 'Online' : 'Offline'} • ${currentUser && currentUser.id ? 'Signed in as @' + currentUser.username : 'Guest'}`;
    else if (low === 'battery') {
        const pct = document.getElementById('bat-pct')?.textContent || '--%';
        const charging = document.getElementById('battery-fill')?.classList.contains('charging');
        reply = `Battery: ${pct}${charging ? ' • Charging' : ''}${lowPowerMode ? ' • Low Power Mode on' : ''}`;
    }
    else if (low === 'date' || low === 'time') reply = new Date().toString();
    else if (low === 'uptime') {
        const s = Math.floor((Date.now() - termOpenedAt) / 1000);
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
        reply = `ZynkOS has been open for ${h}h ${m}m ${sec}s.`;
    }
    else if (low === 'apps' || low === 'ls') reply = Object.keys(appMetaMap).join(', ');
    else if (low.startsWith('echo ')) reply = arg;
    else if (low === 'clear') { out.innerHTML = ''; return; }
    else if (low.startsWith('open ')) {
        const appName = lowArg;
        if (appMetaMap[appName]) { openApp(appName); reply = `Launching ${appName}...`; }
        else reply = `App not found: ${appName}. Type "apps" for the list.`;
    }
    else if (low.startsWith('calc ')) {
        const val = termCalc(arg);
        reply = val === null ? 'I can only do math with numbers, + - * / % ^ and brackets. Example: calc (4+6)*3' : `${arg} = ${val}`;
    }
    else if (low === 'random' || low.startsWith('random ')) {
        const max = Math.max(1, parseInt(arg, 10) || 100);
        reply = `Random: ${1 + Math.floor(Math.random() * max)} (1 to ${max})`;
    }
    else if (low === 'flip') reply = Math.random() < 0.5 ? 'Heads.' : 'Tails.';
    else if (low.startsWith('notify ')) {
        if (typeof triggerNotification === 'function') triggerNotification('Terminal', arg, 'terminal');
        reply = 'Notification sent.';
    }
    else if (low.startsWith('wallpaper ')) {
        if (TERM_PAPER_WALLS.includes(lowArg)) { setWallpaper('wall-' + lowArg); reply = `Wallpaper set to ${lowArg}.`; }
        else reply = 'Pick one of: ' + TERM_PAPER_WALLS.join(', ');
    }
    else if (low === 'lock') {
        if (typeof lockSystemNow === 'function') { lockSystemNow(); reply = 'Locking...'; }
        else reply = 'Passcode Lock is not set. Set it in Settings > Passcode & Privacy.';
    }
    else if (low === 'history') reply = termHistory.length ? termHistory.map((c, i) => `${i + 1}. ${c}`).join('\n') : 'No commands yet.';
    else if (low === 'sudo' || low.startsWith('sudo ')) reply = 'Nice try. ZynkOS keeps its own keys.';
    else if (low === 'exit' || low === 'quit') { closeApp(); reply = 'Closing terminal...'; }
    const line1 = document.createElement('div');
    line1.style.cssText = 'margin-top:6px;color:#fff;';
    line1.textContent = `zynk@os:~$ ${cmd}`;
    const line2 = document.createElement('div');
    line2.style.whiteSpace = 'pre-wrap';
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
        const pfp = currentUser.avatar_url || '';

        setDisplayName.textContent = name;
        setSubText.textContent = `${zynkMail} • ${phoneNum}`;
        setAvatar.textContent = pfp ? '' : initial;
        acctAvatar.textContent = pfp ? '' : initial;
        applyAvatarClass(setAvatar, preset);
        applyAvatarClass(acctAvatar, preset);
        if (pfp) {
            setAvatar.style.backgroundImage = 'url(' + pfp + ')';
            setAvatar.style.backgroundSize = 'cover';
            setAvatar.style.backgroundPosition = 'center';
            setAvatar.classList.add('has-pfp');
            acctAvatar.style.backgroundImage = 'url(' + pfp + ')';
            acctAvatar.style.backgroundSize = 'cover';
            acctAvatar.style.backgroundPosition = 'center';
            acctAvatar.classList.add('has-pfp');
        } else {
            setAvatar.style.backgroundImage = '';
            acctAvatar.style.backgroundImage = '';
            setAvatar.classList.remove('has-pfp');
            acctAvatar.classList.remove('has-pfp');
        }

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
    if (typeof refreshAfterAvatarChange === 'function') refreshAfterAvatarChange();
    triggerNotification('ZynkOS ID', 'Profile avatar updated', 'settings');
}

async function handlePfpFileChange(e) {
    const input = e && e.target;
    const file = input && input.files && input.files[0];
    if (!file) return;
    if (!currentUser) { triggerNotification('Sign in first', 'You need an account to upload a picture', 'settings'); if (input) input.value = ''; return; }
    if (!file.type || !file.type.startsWith('image/')) { triggerNotification('Invalid file', 'Please choose an image file', 'settings'); if (input) input.value = ''; return; }
    if (file.size > 10 * 1024 * 1024) { triggerNotification('Too large', 'Image must be 10 MB or smaller', 'settings'); if (input) input.value = ''; return; }
    playUiTap();
    const previous = currentUser.avatar_url || '';
    try {
        const dataUrl = await readFileAsDataUrl(file);
        const resized = await resizeDataUrl(dataUrl, 256);
        currentUser.avatar_url = resized;
        let saveErr = null;
        if (typeof persistProfile === 'function') {
            saveErr = await persistProfile();
        } else {
            localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
            if (typeof syncAccountAndSecurityUI === 'function') syncAccountAndSecurityUI();
            if (typeof window.syncProfileSettingsToCloud === 'function') {
                const r = await window.syncProfileSettingsToCloud({ avatar_url: resized });
                if (r && r.error) saveErr = r.error;
            }
        }
        if (typeof refreshAfterAvatarChange === 'function') refreshAfterAvatarChange();
        if (saveErr) {
            triggerNotification('Picture not saved to your account', 'It shows on this device only. Run the latest supabase-setup.sql in Supabase, then upload again.', 'settings');
        } else {
            triggerNotification('ZynkOS ID', 'Profile picture updated', 'settings');
        }
    } catch (err) {
        currentUser.avatar_url = previous;
        if (typeof refreshAfterAvatarChange === 'function') refreshAfterAvatarChange({ broadcast: false });
        triggerNotification('Upload failed', (err && err.message) ? err.message : 'Could not read image', 'settings');
    } finally {
        if (input) input.value = '';
    }
}

async function removeProfilePicture() {
    playUiTap();
    if (!currentUser) return;
    currentUser.avatar_url = '';
    let saveErr = null;
    if (typeof persistProfile === 'function') {
        saveErr = await persistProfile();
    } else {
        localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
        if (typeof syncAccountAndSecurityUI === 'function') syncAccountAndSecurityUI();
        if (typeof window.syncProfileSettingsToCloud === 'function') {
            const r = await window.syncProfileSettingsToCloud({ avatar_url: null });
            if (r && r.error) saveErr = r.error;
        }
    }
    if (typeof refreshAfterAvatarChange === 'function') refreshAfterAvatarChange();
    if (saveErr) triggerNotification('Picture removed on this device only', 'Could not update your account. Run the latest supabase-setup.sql in Supabase.', 'settings');
    else triggerNotification('ZynkOS ID', 'Profile picture removed', 'settings');
}

function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.onerror = () => reject(new Error('Could not read file'));
        r.readAsDataURL(file);
    });
}

function resizeDataUrl(dataUrl, max) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            try {
                let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
                if (!w || !h) { reject(new Error('Could not read the image size')); return; }
                const size = max || 256;
                if (w > size || h > size) {
                    const s = size / Math.max(w, h);
                    w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
                }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d');
                if (!ctx) { reject(new Error('Could not prepare the image')); return; }
                ctx.fillStyle = '#0f1220';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                const out = canvas.toDataURL('image/jpeg', 0.82);
                if (!out || out.indexOf('data:image/jpeg') !== 0) { reject(new Error('Could not convert the image')); return; }
                resolve(out);
            } catch (_) {
                reject(new Error('Could not prepare the image'));
            }
        };
        img.onerror = () => reject(new Error('This image type is not supported. Try JPG, PNG or WebP.'));
        img.src = dataUrl;
    });
}
window.handlePfpFileChange = handlePfpFileChange;
window.removeProfilePicture = removeProfilePicture;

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
    if (typeof window.updateChatSlashMenu === 'function') window.updateChatSlashMenu();
}
function handleChatKey(e) {
    if (typeof window.handleChatSlashKey === 'function' && window.handleChatSlashKey(e)) return;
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
let gateBanNotice = '';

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
    setGateMessage(gateBanNotice || '');
}
function showGateVerificationMessage(email) {
    const resend = document.getElementById('gate-resend-btn');
    if (resend) resend.classList.remove('hidden');
    setGateMessage(`We sent a verification link to ${email}. Open the link in that email, then sign in here. Check the spam folder too.`, 'success');
}
function setAuthGate(show) {
    if (typeof window.finishBoot === 'function') window.finishBoot();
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
        setForgotPanel('gate', false);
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
    gateBanNotice = '';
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

function setPanelMessage(elId, text, kind = 'error') {
    const box = document.getElementById(elId);
    if (!box) return;
    box.textContent = text || '';
    box.classList.toggle('hidden', !text);
    box.classList.toggle('success', kind === 'success');
    box.setAttribute('role', kind === 'success' ? 'status' : 'alert');
}

function setForgotPanel(which, open) {
    const gate = which === 'gate';
    const panel = document.getElementById(gate ? 'gate-reset-panel' : 'auth-reset-panel');
    const form = document.getElementById(gate ? 'gate-auth-form' : 'auth-form');
    const seg = document.getElementById('gate-auth-seg');
    const resend = document.getElementById('gate-resend-btn');
    const toggle = document.getElementById('auth-toggle-btn');
    if (!panel) return;
    panel.classList.toggle('hidden', !open);
    if (form) form.classList.toggle('hidden', open);
    if (gate) {
        if (seg) seg.classList.toggle('hidden', open);
        if (resend && open) resend.classList.add('hidden');
        if (open) {
            const appealPanel = document.getElementById('gate-appeal-panel');
            if (appealPanel) appealPanel.classList.add('hidden');
        }
    } else if (toggle) {
        toggle.classList.toggle('hidden', open);
    }
    setPanelMessage(gate ? 'gate-reset-msg' : 'auth-reset-msg', '');
    if (open) {
        const box = document.getElementById(gate ? 'gate-reset-email' : 'auth-reset-email');
        if (box) {
            if (gate) {
                const typed = document.getElementById('gate-identifier');
                if (typed && typed.value.trim() && !box.value.trim()) box.value = typed.value.trim();
            }
            setTimeout(() => { try { box.focus(); } catch (_) {} }, 60);
        }
        if (gate) setGateMessage('');
    } else if (gate) {
        setGateAuthMode(gateAuthMode || 'signin');
    }
}

function showGateForgotPassword() { playUiTap(); setForgotPanel('gate', true); }
function hideGateForgotPassword() { playUiTap(); setForgotPanel('gate', false); }
function showSettingsForgotPassword() { playUiTap(); setForgotPanel('settings', true); }
function hideSettingsForgotPassword() { playUiTap(); setForgotPanel('settings', false); }

async function sendPasswordResetFromPanel(which) {
    playUiTap();
    const gate = which === 'gate';
    const input = document.getElementById(gate ? 'gate-reset-email' : 'auth-reset-email');
    const msgId = gate ? 'gate-reset-msg' : 'auth-reset-msg';
    const btn = document.getElementById(gate ? 'gate-reset-send-btn' : 'auth-reset-send-btn');
    const raw = input ? input.value.trim() : '';
    if (!raw) {
        setPanelMessage(msgId, 'Type your account email or username first.');
        return;
    }
    if (typeof window.requestPasswordReset !== 'function') {
        setPanelMessage(msgId, 'Password reset is not connected. Refresh the page and try again.');
        return;
    }
    if (btn) btn.disabled = true;
    setPanelMessage(msgId, '');
    try {
        const res = await window.requestPasswordReset(raw);
        setPanelMessage(msgId, `Reset link sent to ${res.email}. Open the link in that email to choose a new password. Check the spam folder too.`, 'success');
    } catch (err) {
        setPanelMessage(msgId, friendlyAuthError(err));
    } finally {
        if (btn) btn.disabled = false;
    }
}

function sendGatePasswordReset() { return sendPasswordResetFromPanel('gate'); }
function sendSettingsPasswordReset() { return sendPasswordResetFromPanel('settings'); }

function setGateAppealPanel(open) {
    const panel = document.getElementById('gate-appeal-panel');
    if (!panel) return;
    const form = document.getElementById('gate-auth-form');
    const seg = document.getElementById('gate-auth-seg');
    const resend = document.getElementById('gate-resend-btn');
    const resetPanel = document.getElementById('gate-reset-panel');
    panel.classList.toggle('hidden', !open);
    if (form) form.classList.toggle('hidden', open);
    if (seg) seg.classList.toggle('hidden', open);
    if (resend && open) resend.classList.add('hidden');
    if (resetPanel) resetPanel.classList.add('hidden');
    setPanelMessage('gate-appeal-msg', '');
    if (open) {
        const typed = (document.getElementById('gate-identifier')?.value || '').trim();
        const box = document.getElementById('gate-appeal-identifier');
        if (box && typed && !box.value.trim()) box.value = typed;
        const msg = document.getElementById('gate-appeal-message');
        if (msg) setTimeout(() => { try { msg.focus(); } catch (_) {} }, 60);
        setGateMessage('');
    } else {
        setGateAuthMode(gateAuthMode || 'signin');
    }
}
function showGateBanAppeal() { playUiTap(); setGateAppealPanel(true); }
function hideGateBanAppeal() { playUiTap(); setGateAppealPanel(false); }
async function sendGateBanAppeal() {
    playUiTap();
    const ident = (document.getElementById('gate-appeal-identifier')?.value || '').trim();
    const message = (document.getElementById('gate-appeal-message')?.value || '').trim();
    const contact = (document.getElementById('gate-appeal-contact')?.value || '').trim();
    const btn = document.getElementById('gate-appeal-send-btn');
    if (!ident) { setPanelMessage('gate-appeal-msg', 'Type your username or the email on your account first.'); return; }
    if (message.length < 5) { setPanelMessage('gate-appeal-msg', 'Write a short message for the staff (at least 5 characters).'); return; }
    if (typeof window.submitBanAppeal !== 'function') { setPanelMessage('gate-appeal-msg', 'Ban appeals are not connected. Refresh the page and try again.'); return; }
    if (btn) btn.disabled = true;
    setPanelMessage('gate-appeal-msg', '');
    try {
        await window.submitBanAppeal({ identifier: ident, message: message, contact: contact });
        setPanelMessage('gate-appeal-msg', 'Appeal sent to the staff team. They will review it in the Staff Desk.', 'success');
        const msgEl = document.getElementById('gate-appeal-message');
        if (msgEl) msgEl.value = '';
    } catch (err) {
        setPanelMessage('gate-appeal-msg', String((err && err.message) || 'Could not send the appeal. Try again.'));
    } finally {
        if (btn) btn.disabled = false;
    }
}

function showResetPasswordScreen() {
    const modal = document.getElementById('reset-password-modal');
    if (!modal) return;
    ['reset-password-new', 'reset-password-confirm'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const msg = document.getElementById('reset-password-msg');
    if (msg) {
        msg.textContent = '';
        msg.classList.add('hidden');
    }
    modal.classList.remove('hidden');
    setTimeout(() => {
        const el = document.getElementById('reset-password-new');
        if (el) { try { el.focus(); } catch (_) {} }
    }, 80);
}

function hideResetPasswordScreen() {
    const modal = document.getElementById('reset-password-modal');
    if (modal) modal.classList.add('hidden');
}

async function submitResetPassword() {
    playUiTap();
    const np = document.getElementById('reset-password-new').value;
    const cp = document.getElementById('reset-password-confirm').value;
    const msg = document.getElementById('reset-password-msg');
    const btn = document.getElementById('reset-password-save');
    const setMsg = (text, kind = 'error') => {
        if (!msg) return;
        msg.textContent = text || '';
        msg.classList.toggle('hidden', !text);
        msg.classList.toggle('success', kind === 'success');
    };
    if (np.length < 6) { setMsg('Password must have at least 6 characters.'); return; }
    if (np !== cp) { setMsg('The two passwords do not match.'); return; }
    if (typeof sbClient === 'undefined' || !sbClient) { setMsg('Sign-in service is not connected.'); return; }
    setMsg('');
    if (btn) btn.disabled = true;
    try {
        const { error } = await sbClient.auth.updateUser({ password: np });
        if (error) throw error;
        hideResetPasswordScreen();
        setForgotPanel('gate', false);
        if (typeof window.supabaseSignOutAction === 'function') await window.supabaseSignOutAction();
        sessionStorage.removeItem('zynkos_pending_email');
        sessionStorage.removeItem('zynkos_reset_pending');
        setGateMessage('Password changed. Sign in with your new password.', 'success');
    } catch (err) {
        setMsg(friendlyAuthError(err));
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function cancelResetPassword() {
    playUiTap();
    hideResetPasswordScreen();
    sessionStorage.removeItem('zynkos_reset_pending');
    if (typeof window.supabaseSignOutAction === 'function') await window.supabaseSignOutAction();
}

window.showResetPasswordScreen = showResetPasswordScreen;
window.submitResetPassword = submitResetPassword;
window.cancelResetPassword = cancelResetPassword;
window.showGateForgotPassword = showGateForgotPassword;
window.hideGateForgotPassword = hideGateForgotPassword;
window.showSettingsForgotPassword = showSettingsForgotPassword;
window.hideSettingsForgotPassword = hideSettingsForgotPassword;
window.sendGatePasswordReset = sendGatePasswordReset;
window.sendSettingsPasswordReset = sendSettingsPasswordReset;
window.showGateBanAppeal = showGateBanAppeal;
window.hideGateBanAppeal = hideGateBanAppeal;
window.sendGateBanAppeal = sendGateBanAppeal;

async function saveProfileDetails() {
    playUiTap();
    const newName = document.getElementById('edit-display-name').value.trim();
    if (!newName || !currentUser) return;
    currentUser.display_name = newName;
    localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
    syncAccountAndSecurityUI();
    let saveErr = null;
    if (typeof window.syncProfileSettingsToCloud === 'function') {
        const r = await window.syncProfileSettingsToCloud({ display_name: newName });
        if (r && r.error) saveErr = r.error;
    }
    if (typeof refreshAfterAvatarChange === 'function') refreshAfterAvatarChange();
    if (saveErr) triggerNotification('Name saved on this device only', 'Could not update your account. Check your connection and try again.', 'settings');
    else triggerNotification('ZynkOS ID', 'Profile saved', 'settings');
}

async function deleteMyAccount() {
    playUiTap();
    if (!currentUser) return;
    const typed = await uiPrompt({ title: 'Delete Account', message: 'This permanently deletes your account, messages and mail. Type DELETE to confirm.', placeholder: 'Type DELETE', okText: 'Delete', danger: true });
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

async function saveNewPasscode() {
    playUiTap();
    const val = document.getElementById('new-passcode-input').value.trim();
    if (!/^\d{4}$/.test(val)) {
        triggerNotification('Security', 'Passcode must be 4 digits', 'settings');
        return;
    }
    const changing = Boolean(savedPasscode);
    if (changing) {
        if (!currentUser) {
            triggerNotification('Security', 'Sign in to change your passcode', 'settings');
            return;
        }
        const pw = await uiPrompt({ title: 'Verify Password', message: 'Enter your account password to change your passcode.', placeholder: 'Account password', okText: 'Verify', password: true });
        if (!pw) return;
        if (typeof window.verifyAccountPassword !== 'function') {
            triggerNotification('Security', 'Password check is not connected', 'settings');
            return;
        }
        const check = await window.verifyAccountPassword(pw);
        if (!check.ok) {
            triggerNotification('Security', check.error || 'Wrong password', 'settings');
            return;
        }
    }
    savedPasscode = val;
    localStorage.setItem('zynkos_passcode', val);
    document.getElementById('new-passcode-input').value = '';
    syncAccountAndSecurityUI();
    openApp('settings');
    triggerNotification('Security', changing ? 'Passcode changed' : 'Passcode Lock enabled', 'settings');
}

async function forgotPasscode() {
    playUiTap();
    if (!savedPasscode) return;
    if (!currentUser) {
        triggerNotification('Security', 'Sign in again to reset your passcode', 'settings');
        return;
    }
    const pw = await uiPrompt({ title: 'Forgot Passcode', message: 'Enter the password for your account to reset your passcode.', placeholder: 'Account password', okText: 'Verify', password: true });
    if (!pw) return;
    if (typeof window.verifyAccountPassword !== 'function') {
        triggerNotification('Security', 'Password check is not connected', 'settings');
        return;
    }
    const check = await window.verifyAccountPassword(pw);
    if (!check.ok) {
        triggerNotification('Security', check.error || 'Wrong password', 'settings');
        return;
    }
    savedPasscode = '';
    localStorage.removeItem('zynkos_passcode');
    sessionStorage.setItem('zynkos_unlocked', '1');
    enteredPin = '';
    updateLockDots();
    syncAccountAndSecurityUI();
    const lockScreen = document.getElementById('lock-screen');
    if (lockScreen) {
        lockScreen.classList.add('unlocked');
        setTimeout(() => lockScreen.classList.add('hidden'), 320);
    }
    triggerNotification('Security', 'Passcode reset. Set a new passcode in Settings.', 'settings');
    setTimeout(() => { if (typeof openSettingsSub === 'function') openSettingsSub('passcode'); }, 360);
}

window.forgotPasscode = forgotPasscode;

function removePasscode() {
    playUiTap();
    savedPasscode = '';
    localStorage.removeItem('zynkos_passcode');
    syncAccountAndSecurityUI();
    openApp('settings');
    triggerNotification('Security', 'Passcode Lock turned off', 'settings');
}

function lockSystemNow() {
    if (document.body.classList.contains('auth-locked')) return;
    closeApp();
    closeAppSwitcher();
    enteredPin = '';
    updateLockDots();
    const lockScreen = document.getElementById('lock-screen');
    if (!lockScreen) return;
    lockScreen.classList.remove('hidden', 'unlocked');
    const noPass = !savedPasscode;
    lockScreen.classList.toggle('no-passcode', noPass);
    const tapBtn = document.getElementById('ls-tap-unlock');
    if (tapBtn) tapBtn.classList.toggle('hidden', !noPass);
    const prompt = document.getElementById('ls-prompt');
    if (prompt) prompt.textContent = 'Enter ZynkOS Passcode';
    if (typeof renderLockNotifs === 'function') renderLockNotifs();
}

function unlockLockScreen() {
    if (savedPasscode) return;
    playUiTap();
    sessionStorage.setItem('zynkos_unlocked', '1');
    const lockScreen = document.getElementById('lock-screen');
    if (!lockScreen) return;
    lockScreen.classList.add('unlocked');
    setTimeout(() => lockScreen.classList.add('hidden'), 320);
    enteredPin = '';
    updateLockDots();
}

function refreshLockScreenNotifs() { if (typeof renderLockNotifs === 'function') renderLockNotifs(); }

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
    const ccLpm = document.getElementById('cc-lpm');
    if (ccLpm) ccLpm.classList.toggle('active', lowPowerMode);
    const batFill = document.getElementById('battery-fill');
    if (batFill) batFill.classList.toggle('lpm', lowPowerMode);
    const range = document.getElementById('set-brightness-range');
    if (range) range.value = currentBrightness;
    const volFill = document.getElementById('cc-vol-fill');
    if (volFill) volFill.style.height = Math.round(masterVolume * 100) + '%';
    if (typeof setSystemVolume === 'function') setSystemVolume(masterVolume * 100);
    if (typeof setScreenBrightness === 'function') setScreenBrightness(currentBrightness);
}
initUiState();

camUpdateThumb();
syncAccountAndSecurityUI();
setGateAuthMode('signin');

function isLikelyEmbeddedPage() {
    if (window.self !== window.top) return true;
    const path = window.location.pathname.toLowerCase();
    return /https?:|%3a%2f|%2f%2f/.test(path) || /[?&](url|dest|target)=/i.test(window.location.search);
}
if ('serviceWorker' in navigator && !isLikelyEmbeddedPage()) {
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

function syncPageHiddenClass() {
    try { document.body.classList.toggle('page-hidden', Boolean(document.hidden)); } catch (_) {}
}
document.addEventListener('visibilitychange', syncPageHiddenClass);
syncPageHiddenClass();

let screenCoverEnabled = true;
try { screenCoverEnabled = localStorage.getItem('zynkos_cover') !== 'off'; } catch (_) {}
function applyScreenCoverSetting() {
    const on = screenCoverEnabled !== false;
    document.body.classList.toggle('cover-invisible', !on);
    const lbl = document.getElementById('cover-status-lbl');
    if (lbl) { lbl.textContent = on ? 'On' : 'Off'; lbl.style.color = on ? '#34d399' : 'var(--text-secondary)'; }
}
function toggleScreenCover() {
    playUiTap();
    screenCoverEnabled = !(screenCoverEnabled !== false);
    try { localStorage.setItem('zynkos_cover', screenCoverEnabled ? 'on' : 'off'); } catch (_) {}
    applyScreenCoverSetting();
    triggerNotification('Privacy Cover', screenCoverEnabled ? 'On. The glass cover shows when the window loses focus.' : 'Off. The cover stays there but is invisible.', 'settings');
}
applyScreenCoverSetting();

function openChangelog() {
    playUiTap();
    const modal = document.getElementById('changelog-modal');
    if (modal) modal.classList.remove('hidden');
    if (window.ZynkUpdates && typeof window.ZynkUpdates.refresh === 'function') { try { window.ZynkUpdates.refresh(); } catch (_) {} }
}

function closeChangelog() {
    playUiTap();
    const modal = document.getElementById('changelog-modal');
    if (modal) modal.classList.add('hidden');
}

function showBanScreen(info) {
    const data = info || {};
    let when = 'Your account is banned.';
    if (data.permanent) when = 'Your account is banned permanently.';
    else if (data.until) when = 'Your account is banned until ' + new Date(data.until).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + '.';
    const cleanReason = String(data.reason || '').trim().replace(/\.+$/, '');
    const reason = cleanReason ? ' Reason: ' + cleanReason + '.' : '';
    gateBanNotice = when + reason + ' Use "Appeal a ban" to ask the staff to review it.';
    const appealPanel = document.getElementById('gate-appeal-panel');
    if (appealPanel && !appealPanel.classList.contains('hidden')) setGateAppealPanel(false);
    const typed = (document.getElementById('gate-identifier')?.value || '').trim();
    const box = document.getElementById('gate-appeal-identifier');
    if (box && typed && !box.value.trim()) box.value = typed;
    setGateAuthMode('signin');
    if (typeof window.setGateMessage === 'function') window.setGateMessage(gateBanNotice);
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


(function siteShield() {
    const cover = document.getElementById('screen-cover');
    const showCover = () => { if (cover) cover.classList.add('show'); };
    const hideCover = () => { if (cover) cover.classList.remove('show'); };
    document.addEventListener('copy', (e) => { e.preventDefault(); }, true);
    document.addEventListener('cut', (e) => { e.preventDefault(); }, true);
    document.addEventListener('selectstart', (e) => {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        e.preventDefault();
    }, true);
    document.addEventListener('dragstart', (e) => {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        e.preventDefault();
    }, true);
    document.addEventListener('contextmenu', (e) => { e.preventDefault(); }, true);
    document.addEventListener('keydown', (e) => {
        const k = String(e.key || '').toLowerCase();
        if (k === 'f12' || e.keyCode === 123) { e.preventDefault(); e.stopPropagation(); return; }
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k')) { e.preventDefault(); e.stopPropagation(); return; }
        if (mod && (k === 'u' || k === 's' || k === 'p')) { e.preventDefault(); e.stopPropagation(); return; }
        if (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c' || k === 'u')) { e.preventDefault(); e.stopPropagation(); return; }
    }, true);
    let blurTimer = null;
    const focusIsInPage = () => {
        if (document.hasFocus()) return true;
        const a = document.activeElement;
        if (a && a.tagName === 'IFRAME') {
            try {
                const d = a.contentDocument;
                if (d && d.hasFocus()) return true;
            } catch (_) {}
        }
        return false;
    };
    const syncCover = () => {
        if (!document.hidden && focusIsInPage()) hideCover();
        else showCover();
    };
    const scheduleSync = (delay) => {
        clearTimeout(blurTimer);
        blurTimer = setTimeout(syncCover, delay == null ? 120 : delay);
    };
    document.addEventListener('pointerdown', hideCover, true);
    window.addEventListener('focus', syncCover);
    window.addEventListener('blur', () => scheduleSync(120));
    document.addEventListener('visibilitychange', syncCover);
    setInterval(syncCover, 350);
    syncCover();
})();

window.finishBoot = function() {
    document.body.classList.remove('booting');
    const b = document.getElementById('boot-screen');
    if (b) b.style.display = 'none';
};
setTimeout(function() { if (typeof window.finishBoot === 'function') window.finishBoot(); }, 12000);

function updateFullscreenUi() {
    const on = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    const lbl = document.getElementById('fullscreen-status-lbl');
    if (lbl) lbl.textContent = on ? 'On' : 'Off';
    const cc = document.getElementById('cc-fullscreen');
    if (cc) cc.classList.toggle('active', on);
}
async function toggleFullscreen() {
    playUiTap();
    const el = document.documentElement;
    try {
        const active = document.fullscreenElement || document.webkitFullscreenElement;
        if (active) {
            if (document.exitFullscreen) await document.exitFullscreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } else if (el.requestFullscreen) {
            await el.requestFullscreen({ navigationUI: 'hide' });
        } else if (el.webkitRequestFullscreen) {
            el.webkitRequestFullscreen();
        } else {
            triggerNotification('Fullscreen', 'This browser blocks fullscreen. On iPhone, use Share then Add to Home Screen.', 'settings');
            return;
        }
    } catch (_) {
        triggerNotification('Fullscreen', 'This browser blocked fullscreen.', 'settings');
    }
    updateFullscreenUi();
}
document.addEventListener('fullscreenchange', updateFullscreenUi);
document.addEventListener('webkitfullscreenchange', updateFullscreenUi);
window.toggleFullscreen = toggleFullscreen;

let zynkSwRegistration = null;
if ('serviceWorker' in navigator) {
    try { navigator.serviceWorker.ready.then(function(r) { zynkSwRegistration = r; }).catch(function() {}); } catch (_) {}
    try {
        navigator.serviceWorker.addEventListener('message', function(ev) {
            if (ev.data && ev.data.type === 'zynkos-release-applied') return;
            if (!ev.data || ev.data.type !== 'zynkos-notif-click') return;
            window.focus();
            if (!document.body.classList.contains('auth-locked') && typeof openApp === 'function') openApp(ev.data.app || 'messages');
        });
    } catch (_) {}
}

window.notifyDevice = function(title, body, targetApp, force) {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    if (typeof getPref === 'function' && !getPref('deviceNotifs')) return;
    if (doNotDisturb) return;
    if (!force && !document.hidden && document.hasFocus()) return;
    const app = targetApp || 'messages';
    const opts = {
        body: String(body || '').slice(0, 180),
        icon: 'icon.svg',
        badge: 'icon.svg',
        tag: 'zynkos-' + app,
        renotify: true,
        data: { app: app, at: Date.now() }
    };
    try {
        if (zynkSwRegistration && typeof zynkSwRegistration.showNotification === 'function') {
            zynkSwRegistration.showNotification(String(title || 'ZynkOS'), opts);
            return;
        }
        const n = new Notification(String(title || 'ZynkOS'), opts);
        n.onclick = function() {
            window.focus();
            n.close();
            if (!document.body.classList.contains('auth-locked') && typeof openApp === 'function') openApp(app);
        };
    } catch (_) {
        try { new Notification(String(title || 'ZynkOS'), { body: opts.body }); } catch (_) {}
    }
};

window.toggleDeviceNotifs = async function() {
    playUiTap();
    if (!('Notification' in window)) {
        triggerNotification('Device Notifications', 'This browser does not support device notifications.', 'settings');
        return;
    }
    const currentlyOn = Boolean(getPref('deviceNotifs')) && Notification.permission === 'granted';
    const want = !currentlyOn;
    if (want) {
        let perm = Notification.permission;
        if (perm !== 'granted') {
            try { perm = await Notification.requestPermission(); } catch (_) { perm = Notification.permission; }
        }
        if (perm !== 'granted') {
            setPref('deviceNotifs', false);
            triggerNotification('Device Notifications', perm === 'denied' ? 'Notifications are blocked. Allow them in your browser site settings.' : 'Permission was not given.', 'settings');
            if (typeof renderNotifSettings === 'function') renderNotifSettings();
            return;
        }
        setPref('deviceNotifs', true);
        try {
            if (zynkSwRegistration) await zynkSwRegistration.showNotification('ZynkOS notifications are on', { body: 'You will get device alerts for pings, replies and calls.', icon: 'icon.svg', tag: 'zynkos-test' });
        } catch (_) {}
    } else {
        setPref('deviceNotifs', false);
    }
    if (typeof renderNotifSettings === 'function') renderNotifSettings();
};
