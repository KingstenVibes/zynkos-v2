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
let zynkCloudConnected = true;
let audioCtx = null;
let musicInterval = null;
let trackSeconds = 0;
let systemTimezone = localStorage.getItem('zynkos_tz') || 'auto';
let notifHistory = JSON.parse(localStorage.getItem('zynkos_notifs') || '[]');

const tracks = [
    { title: 'Midnight Glass', artist: 'ZynkOS Ambient', bass: 110, chords: [[220, 261.63, 329.63, 392], [174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392], [164.81, 196, 246.94, 329.63]], lead: [659.25, 587.33, 523.25, 493.88, 523.25, 659.25, 783.99, 659.25] },
    { title: 'Liquid Horizon', artist: 'Spatial Synth', bass: 130.81, chords: [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 440], [174.61, 220, 261.63, 349.23], [196, 246.94, 392, 493.88]], lead: [783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 880, 783.99] },
    { title: 'Cupertino Drift', artist: 'System Audio', bass: 146.83, chords: [[293.66, 349.23, 440, 523.25], [220, 261.63, 329.63, 392], [246.94, 293.66, 369.99, 440], [196, 246.94, 293.66, 392]], lead: [880, 783.99, 659.25, 587.33, 659.25, 783.99, 987.77, 880] }
];

function getAudioContext() {
    if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function playUiTap() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.04);
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
}

function playChime() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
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
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(523.25, now);
    osc1.frequency.setValueAtTime(783.99, now + 0.12);
    osc2.frequency.setValueAtTime(1046.5, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.56);
    osc2.stop(now + 0.56);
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
    const darkness = ((100 - num) / 100) * 0.72;
    document.getElementById('brightness-overlay').style.opacity = darkness.toFixed(2);
    document.getElementById('cc-brightness-range').value = num;
    document.getElementById('set-brightness-range').value = num;
}

function openAboutBlankCloak() {
    playUiTap();
    const win = window.open('about:blank', '_blank');
    if (!win) {
        triggerNotification('Privacy', 'Allow pop-ups to open in about:blank', 'settings');
        return;
    }
    const doc = win.document;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><title>New Tab</title><style>html,body,iframe{margin:0;padding:0;width:100%;height:100%;border:none;overflow:hidden;background:#090d16;}</style></head><body><iframe src="${window.location.href}"></iframe></body></html>`);
    doc.close();
}

function renderNotifHistory() {
    const box = document.getElementById('notif-history-list');
    if (!box) return;
    if (!notifHistory.length) {
        box.innerHTML = '<div class="list-row dim"><span>No Recent Notifications</span></div>';
        return;
    }
    box.innerHTML = notifHistory.map(n => `<div class="list-row" style="flex-direction:column;align-items:flex-start;gap:2px;"><div style="font-weight:700;font-size:14px;">${n.title}</div><div class="dim-text">${n.body}</div></div>`).join('');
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
function playAmbientPad(chordIdx) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const tr = tracks[currentTrackIndex];
    const chord = tr.chords[chordIdx % tr.chords.length];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, ctx.currentTime);
    filter.connect(ctx.destination);

    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(tr.bass, ctx.currentTime);
    bassGain.gain.setValueAtTime(0.001, ctx.currentTime);
    bassGain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 0.8);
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
        gain.gain.linearRampToValueAtTime(0.022, ctx.currentTime + 0.9);
        gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 3.9);
        osc.connect(gain);
        gain.connect(filter);
        osc.start();
        osc.stop(ctx.currentTime + 4.0);
    });
}

function playAmbientLead(secIdx) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const tr = tracks[currentTrackIndex];
    const note = tr.lead[secIdx % tr.lead.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 1.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.45);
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
}

function togglePlay(e) {
    if (e) e.stopPropagation();
    isPlaying = !isPlaying;
    clearInterval(musicInterval);
    if (isPlaying) {
        let chordStep = Math.floor(trackSeconds / 4);
        playAmbientPad(chordStep);
        playAmbientLead(trackSeconds);
        musicInterval = setInterval(() => {
            trackSeconds = (trackSeconds + 1) % 120;
            if (trackSeconds % 4 === 0) {
                chordStep++;
                playAmbientPad(chordStep);
            }
            if (trackSeconds % 2 === 0) playAmbientLead(trackSeconds / 2);
            const mins = Math.floor(trackSeconds / 60);
            const secs = String(trackSeconds % 60).padStart(2, '0');
            const rem = 120 - trackSeconds;
            document.getElementById('di-time-cur').textContent = `${mins}:${secs}`;
            document.getElementById('di-time-rem').textContent = `-${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`;
            document.getElementById('di-progress-fill').style.width = `${(trackSeconds / 120) * 100}%`;
        }, 1000);
    }
    syncTrackUI();
}

function nextTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
    trackSeconds = 0;
    if (!isPlaying) togglePlay();
    else { playAmbientPad(0); syncTrackUI(); }
}

function prevTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    trackSeconds = 0;
    if (!isPlaying) togglePlay();
    else { playAmbientPad(0); syncTrackUI(); }
}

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
                    fetch(`https://open-meteo.com{lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph`),
                    fetch(`https://openstreetmap.org{lat}&lon=${lon}`)
                ]);
                const wData = await wRes.json();
                const gData = await gRes.json();
                const city = gData?.address?.city || gData?.address?.town || gData?.address?.village || 'Local Area';
                const cur = wData.current;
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
requestLiveWeather(false);
let openAppsStack = [];
const appMetaMap = {
    messages: { name: 'zMessages', grad: 'msg-grad' },
    mail: { name: 'ZynkMail', grad: 'mail-grad' },
    browser: { name: 'Browser', grad: 'safari-grad' },
    weather: { name: 'Weather', grad: 'weather-grad' },
    notes: { name: 'Notes', grad: 'notes-grad' },
    calculator: { name: 'Calculator', grad: 'calc-grad' },
    calendar: { name: 'Calendar', grad: 'cal-grad' },
    clock: { name: 'Clock', grad: 'clock-grad' },
    music: { name: 'Music', grad: 'music-grad' },
    camera: { name: 'Camera', grad: 'cam-grad' },
    photos: { name: 'Photos', grad: 'photos-grad' },
    voicememos: { name: 'Voice Memos', grad: 'voice-grad' },
    terminal: { name: 'Terminal', grad: 'term-grad' },
    sketch: { name: 'Sketchpad', grad: 'sketch-grad' },
    settings: { name: 'Settings', grad: 'settings-grad' }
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
        if (q && !meta.name.toLowerCase().includes(q)) return;
        const btn = document.createElement('button');
        btn.className = 'app-item';
        btn.innerHTML = `<div class="app-squircle ${meta.grad}"></div><span class="app-label">${meta.name}</span>`;
        btn.onclick = () => openApp(id);
        grid.appendChild(btn);
    });
}
filterAppLibrary('');

function openApp(appId) {
    playUiTap();
    closeAppSwitcher();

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

        if (appId === 'messages') {
            document.getElementById('msg-badge').classList.add('hidden');
            if (typeof unreadCount !== 'undefined') unreadCount = 0;
        }
        if (appId === 'mail') {
            document.getElementById('mail-badge').classList.add('hidden');
            if (typeof unreadMailCount !== 'undefined') unreadMailCount = 0;
        }
        if (appId === 'settings') {
            document.getElementById('about-res-val').textContent = `${window.innerWidth}x${window.innerHeight}`;
        }
        if (appId === 'photos') renderPhotosGallery();
    }
}

function openSettingsSub(subId) {
    playUiTap();
    closeAppSwitcher();
    if (!openAppsStack.includes('settings')) openAppsStack.unshift('settings');
    document.querySelectorAll('.app-window').forEach(win => {
        win.classList.add('hidden');
        win.classList.remove('closing');
    });
    const target = document.getElementById('app-settings-' + subId);
    if (target) {
        target.classList.remove('hidden', 'closing');
        document.body.classList.add('app-open');
    }
}

function closeApp() {
    const activeWin = document.querySelector('.app-window:not(.hidden)');
    document.body.classList.remove('app-open');
    if (!activeWin) return;
    playUiTap();
    activeWin.classList.add('closing');
    setTimeout(() => {
        activeWin.classList.add('hidden');
        activeWin.classList.remove('closing');
    }, 220);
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
                <div class="app-squircle ${meta.grad}"></div>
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
            window.addEventListener('mousemove', (e) => onMove(e.clientY));
            window.addEventListener('mouseup', (e) => onEnd(e.clientY));

            track.appendChild(card);
        });
    }
    switcher.classList.remove('hidden');
}

function closeAppSwitcher() { document.getElementById('app-switcher').classList.add('hidden'); }
function terminateAppFromSwitcher(e, appId) {
    if (e) e.stopPropagation();
    playUiTap();
    openAppsStack = openAppsStack.filter(id => id !== appId);
    openAppSwitcher();
}
function closeAllRunningApps() { playUiTap(); openAppsStack = []; closeAppSwitcher(); }
const homeBar = document.getElementById('home-indicator-area');
let barStartY = 0;
let barActive = false;

function handleHomeBarStart(y) { barStartY = y; barActive = true; }
function handleHomeBarEnd(y) {
    if (!barActive) return;
    barActive = false;
    const dy = y - barStartY;
    const switcherOpen = !document.getElementById('app-switcher').classList.contains('hidden');
    if (switcherOpen) {
        closeAppSwitcher();
        return;
    }
    if (dy < -24) {
        openAppSwitcher();
    } else {
        closeApp();
    }
}

homeBar.addEventListener('touchstart', (e) => handleHomeBarStart(e.touches[0].clientY), { passive: true });
homeBar.addEventListener('touchend', (e) => handleHomeBarEnd(e.changedTouches[0].clientY));
homeBar.addEventListener('mousedown', (e) => handleHomeBarStart(e.clientY));
window.addEventListener('mouseup', (e) => { if (barActive) handleHomeBarEnd(e.clientY); });

function setWallpaper(wallClass) {
    playUiTap();
    document.body.className = wallClass;
    localStorage.setItem('zynkos_wall', wallClass);
    if (typeof window.syncProfileSettingsToCloud === 'function') {
        window.syncProfileSettingsToCloud({ wallpaper: wallClass });
    }
}
const savedWall = localStorage.getItem('zynkos_wall');
if (savedWall) document.body.className = savedWall;

function loadBrowserUrl(url) {
    playUiTap();
    document.getElementById('browser-url-input').value = url;
    document.getElementById('browser-frame').src = url;
}

function navigateZynkBrowser(e) {
    e.preventDefault();
    let val = document.getElementById('browser-url-input').value.trim();
    if (!val) return;
    if (!val.startsWith('http://') && !val.startsWith('https://')) {
        val = val.includes('.') ? 'https://' + val : 'https://wikipedia.org' + encodeURIComponent(val);
    }
    loadBrowserUrl(val);
}

let camStream = null;
async function startCameraStream() {
    playUiTap();
    try {
        camStream = await navigator.mediaDevices.getUserMedia({ video: true });
        document.getElementById('camera-video').srcObject = camStream;
    } catch (e) {
        triggerNotification('Camera', 'Camera permission denied or unavailable', 'camera');
    }
}

function stopCameraStream() {
    if (camStream) {
        camStream.getTracks().forEach(t => t.stop());
        camStream = null;
    }
}

function capturePhotoToGallery() {
    playUiTap();
    const video = document.getElementById('camera-video');
    if (!video.srcObject) return;
    const canvas = document.getElementById('camera-canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    photos.unshift(dataUrl);
    localStorage.setItem('zynkos_photos', JSON.stringify(photos.slice(0, 12)));
    triggerNotification('Photos', 'Photo saved to gallery', 'photos');
}

function renderPhotosGallery() {
    const grid = document.getElementById('photos-grid');
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    if (!photos.length) {
        grid.innerHTML = '<div class="dim-text">No photos yet. Open Camera or Sketchpad to save one!</div>';
        return;
    }
    grid.innerHTML = photos.map(src => `<img src="${src}" style="width:100%;border-radius:14px;border:1px solid rgba(255,255,255,0.2);">`).join('');
}

function clearPhotosGallery() {
    playUiTap();
    localStorage.removeItem('zynkos_photos');
    renderPhotosGallery();
}

let mediaRec = null;
let audioChunks = [];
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
    if (low === 'help') reply = 'Commands: help, whoami, status, date, clear, open [app]';
    else if (low === 'whoami') reply = currentUser ? `${currentUser.username} (${currentUser.zynk_email})` : 'guest@zynkos.me';
    else if (low === 'status') reply = `ZynkOS 2.0.6 • Cloud: ${zynkCloudConnected ? 'Online' : 'Offline'}`;
    else if (low === 'date') reply = new Date().toString();
    else if (low === 'clear') { out.innerHTML = ''; return; }
    else if (low.startsWith('open ')) {
        const appName = low.slice(5).trim();
        if (appMetaMap[appName]) { openApp(appName); reply = `Launching ${appName}...`; }
    }
    out.innerHTML += `<div style="margin-top:6px;color:#fff;">zynk@os:~$ ${cmd}</div><div>${reply}</div>`;
    out.scrollTop = out.scrollHeight;
}

let sketchColor = '#ffffff';
let sketchDrawing = false;
function setSketchColor(c) { playUiTap(); sketchColor = c; }
function clearSketchCanvas() {
    playUiTap();
    const cvs = document.getElementById('sketch-canvas');
    if (cvs) cvs.getContext('2d').clearRect(0, 0, cvs.width, cvs.height);
}
function saveSketchToPhotos() {
    playUiTap();
    const cvs = document.getElementById('sketch-canvas');
    if (!cvs) return;
    const photos = JSON.parse(localStorage.getItem('zynkos_photos') || '[]');
    photos.unshift(cvs.toDataURL('image/png'));
    localStorage.setItem('zynkos_photos', JSON.stringify(photos.slice(0, 12)));
    triggerNotification('Photos', 'Drawing saved to Photos', 'photos');
}
(function initSketchPad() {
    const cvs = document.getElementById('sketch-canvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const pos = (e) => {
        const r = cvs.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        return { x: (t.clientX - r.left) * (cvs.width / r.width), y: (t.clientY - r.top) * (cvs.height / r.height) };
    };
    const start = (e) => { sketchDrawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (e) => { if (!sketchDrawing) return; const p = pos(e); ctx.strokeStyle = sketchColor; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const end = () => { sketchDrawing = false; };
    cvs.addEventListener('mousedown', start);
    cvs.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    cvs.addEventListener('touchstart', start, { passive: true });
    cvs.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', end);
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
        btn.innerHTML = `<span>${note.title || 'Untitled Note'}</span><span class="dim-text">${(note.body || '').slice(0, 22)}</span>`;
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
function updateCalcDisplay() { document.getElementById('calc-display').textContent = calcCurrent; }
function calcDigit(d) {
    playUiTap();
    if (calcResetNext || calcCurrent === '0') { calcCurrent = d; calcResetNext = false; }
    else if (calcCurrent.length < 11) { calcCurrent += d; }
    updateCalcDisplay();
}
function calcDot() {
    playUiTap();
    if (calcResetNext) { calcCurrent = '0.'; calcResetNext = false; }
    else if (!calcCurrent.includes('.')) { calcCurrent += '.'; }
    updateCalcDisplay();
}
function calcClear() { playUiTap(); calcCurrent = '0'; calcPrev = null; calcOperator = null; updateCalcDisplay(); }
function calcSign() { playUiTap(); calcCurrent = String(parseFloat(calcCurrent) * -1); updateCalcDisplay(); }
function calcPercent() { playUiTap(); calcCurrent = String(parseFloat(calcCurrent) / 100); updateCalcDisplay(); }
function calcOp(op) {
    playUiTap();
    if (calcOperator && !calcResetNext) calcEquals();
    calcPrev = parseFloat(calcCurrent);
    calcOperator = op;
    calcResetNext = true;
}
function calcEquals() {
    playUiTap();
    if (calcOperator === null || calcPrev === null) return;
    const curr = parseFloat(calcCurrent);
    let res = 0;
    if (calcOperator === '+') res = calcPrev + curr;
    if (calcOperator === '-') res = calcPrev - curr;
    if (calcOperator === '*') res = calcPrev * curr;
    if (calcOperator === '/') res = curr === 0 ? 'Error' : calcPrev / curr;
    calcCurrent = typeof res === 'number' ? String(Number(res.toFixed(8))) : res;
    calcOperator = null; calcPrev = null; calcResetNext = true;
    updateCalcDisplay();
}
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
        row.innerHTML = `<span>${ev}</span><span class="dim-text">Remove</span>`;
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
    el.className = el.className.replace(/\bgrad-\S+/g, '').trim() + ' ' + (preset || 'grad-blue');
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
        const preset = currentUser.avatar_preset || 'grad-blue';
        const initial = name[0].toUpperCase();

        setDisplayName.textContent = name;
        setSubText.textContent = zynkMail;
        setAvatar.textContent = initial;
        acctAvatar.textContent = initial;
        applyAvatarClass(setAvatar, preset);
        applyAvatarClass(acctAvatar, preset);

        document.getElementById('acct-name').textContent = name;
        document.getElementById('acct-zynk-email').textContent = zynkMail;
        document.getElementById('acct-email').textContent = currentUser.email || '';
        document.getElementById('edit-display-name').value = name;

        authLoggedOut.classList.add('hidden');
        authLoggedIn.classList.remove('hidden');
    } else {
        setDisplayName.textContent = 'Sign in to ZynkOS';
        setSubText.textContent = 'ZynkOS ID, @zynkos.me, & Profile';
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
}

async function selectAvatarPreset(preset) {
    playUiTap();
    if (!currentUser) return;
    currentUser.avatar_preset = preset;
    localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
    syncAccountAndSecurityUI();
    if (typeof window.syncProfileSettingsToCloud === 'function') {
        await window.syncProfileSettingsToCloud({ avatar_preset: preset });
    }
    triggerNotification('ZynkOS ID', 'Profile avatar updated', 'settings');
}

function toggleAuthMode() {
    playUiTap();
    isSignUpMode = !isSignUpMode;
    document.getElementById('auth-username').classList.toggle('hidden', !isSignUpMode);
    document.getElementById('auth-email').placeholder = isSignUpMode
        ? 'Your real email (for account recovery)'
        : 'Username, @zynkos.me, or Email';
    document.getElementById('auth-mode-title').textContent = isSignUpMode ? 'Create ZynkOS ID' : 'Sign In to ZynkOS';
    document.getElementById('auth-submit-btn').textContent = isSignUpMode ? 'Create ZynkOS ID' : 'Sign In';
    document.getElementById('auth-toggle-btn').textContent = isSignUpMode
        ? 'Already have a ZynkOS ID? Sign In'
        : 'Create a ZynkOS ID & @zynkos.me Email';
    document.getElementById('auth-error').classList.add('hidden');
}

async function handleAuthSubmit() {
    playUiTap();
    const identifier = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value.trim();
    const username = document.getElementById('auth-username').value.trim();
    const errBox = document.getElementById('auth-error');

    if (!identifier || !password || (isSignUpMode && !username)) {
        errBox.textContent = 'Please fill in all fields.';
        errBox.classList.remove('hidden');
        return;
    }
    errBox.classList.add('hidden');

    if (typeof window.supabaseAuthAction === 'function') {
        await window.supabaseAuthAction(isSignUpMode, identifier, password, username);
    }
}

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

async function handleSignOut() {
    playUiTap();
    if (typeof window.supabaseSignOutAction === 'function') {
        await window.supabaseSignOutAction();
    }
    currentUser = null;
    localStorage.removeItem('zynkos_user');
    syncAccountAndSecurityUI();
    triggerNotification('ZynkOS ID', 'Signed out', 'settings');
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

syncAccountAndSecurityUI();
if (currentUser && savedPasscode) {
    lockSystemNow();
}
