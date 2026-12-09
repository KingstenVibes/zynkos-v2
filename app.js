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
let audioCtx = null;
let musicInterval = null;
let trackSeconds = 0;
let systemTimezone = localStorage.getItem('zynkos_tz') || 'auto';

const tracks = [
    { title: 'Midnight Glass', artist: 'ZynkOS Ambient', chords: [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 196, 246.94]] },
    { title: 'Liquid Horizon', artist: 'Spatial Synth', chords: [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 392]] },
    { title: 'Cupertino Drift', artist: 'System Audio', chords: [[293.66, 349.23, 440], [220, 261.63, 329.63], [246.94, 293.66, 369.99], [196, 246.94, 293.66]] }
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

function initDeviceBattery() {
    const pctEl = document.getElementById('bat-pct');
    const fillEl = document.getElementById('battery-fill');
    const setEl = document.getElementById('set-bat-pct');
    const detailPct = document.getElementById('bat-detail-pct');
    const detailState = document.getElementById('bat-detail-state');

    function applyBattery(level, charging) {
        const pct = Math.round(level * 100);
        pctEl.textContent = pct + '%';
        fillEl.style.width = pct + '%';
        fillEl.classList.toggle('charging', charging);
        fillEl.classList.toggle('low', !charging && !lowPowerMode && pct <= 20);
        if (setEl) setEl.textContent = pct + '%';
        if (detailPct) detailPct.textContent = pct + '%';
        if (detailState) detailState.textContent = charging ? 'Charging via Power Adapter' : 'On Battery Power';
    }

    if ('getBattery' in navigator) {
        navigator.getBattery().then((battery) => {
            applyBattery(battery.level, battery.charging);
            battery.addEventListener('levelchange', () => applyBattery(battery.level, battery.charging));
            battery.addEventListener('chargingchange', () => applyBattery(battery.level, battery.charging));
        }).catch(() => applyBattery(1, false));
    } else {
        applyBattery(1, false);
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
    if (typeof forceState === 'boolean') {
        cc.classList.toggle('hidden', !forceState);
    } else {
        cc.classList.toggle('hidden');
    }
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

    document.getElementById('di-notif-title').textContent = title;
    document.getElementById('di-notif-body').textContent = body;
    document.getElementById('di-notif-kicker').textContent = targetApp === 'mail' ? 'ZYNKMAIL • NOW' : 'ZYNKOS • NOW';

    const badge = document.getElementById('di-notif-badge');
    badge.className = 'di-app-badge ' + (targetApp === 'mail' ? 'mail-grad' : 'msg-grad');

    island.classList.remove('music-open', 'live-pill');
    island.classList.add('notif-open');

    notifTimeout = setTimeout(() => {
        resetIsland();
    }, 5000);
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

function playAmbientStep(stepIdx) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const chords = tracks[currentTrackIndex].chords;
    const chord = chords[stepIdx % chords.length];
    chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 0.6);
        gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 3.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 3.9);
    });
}

function syncTrackUI() {
    const track = tracks[currentTrackIndex];
    document.getElementById('di-track-title').textContent = track.title;
    document.getElementById('di-track-artist').textContent = track.artist;
    document.getElementById('player-title').textContent = track.title;
    document.getElementById('player-artist').textContent = track.artist;
    document.getElementById('w-track-name').textContent = track.title;
    document.getElementById('cc-track-title').textContent = track.title;
    document.getElementById('w-track-status').textContent = isPlaying ? 'Playing in Dynamic Island' : 'Paused';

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
        let step = Math.floor(trackSeconds / 4);
        playAmbientStep(step);
        musicInterval = setInterval(() => {
            trackSeconds = (trackSeconds + 1) % 120;
            if (trackSeconds % 4 === 0) {
                step++;
                playAmbientStep(step);
            }
            const mins = Math.floor(trackSeconds / 60);
            const secs = String(trackSeconds % 60).padStart(2, '0');
            const rem = 120 - trackSeconds;
            const rMins = Math.floor(rem / 60);
            const rSecs = String(rem % 60).padStart(2, '0');
            document.getElementById('di-time-cur').textContent = `${mins}:${secs}`;
            document.getElementById('di-time-rem').textContent = `-${rMins}:${rSecs}`;
            document.getElementById('di-progress-fill').style.width = `${(trackSeconds / 120) * 100}%`;
        }, 1000);
    }
    syncTrackUI();
}

function nextTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
    trackSeconds = 0;
    if (!isPlaying) {
        togglePlay();
    } else {
        playAmbientStep(0);
        syncTrackUI();
    }
}

function prevTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    trackSeconds = 0;
    if (!isPlaying) {
        togglePlay();
    } else {
        playAmbientStep(0);
        syncTrackUI();
    }
}
let openAppsStack = [];
const appMetaMap = {
    messages: { name: 'zMessages', grad: 'msg-grad' },
    mail: { name: 'ZynkMail', grad: 'mail-grad' },
    notes: { name: 'Notes', grad: 'notes-grad' },
    calculator: { name: 'Calculator', grad: 'calc-grad' },
    calendar: { name: 'Calendar', grad: 'cal-grad' },
    clock: { name: 'Clock', grad: 'clock-grad' },
    music: { name: 'Music', grad: 'music-grad' },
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

function setZoomOriginFromEl(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    document.documentElement.style.setProperty('--zoom-x', Math.round(rect.left + rect.width / 2) + 'px');
    document.documentElement.style.setProperty('--zoom-y', Math.round(rect.top + rect.height / 2) + 'px');
}

function openApp(appId, triggerEl) {
    playUiTap();
    closeAppSwitcher();
    if (triggerEl) setZoomOriginFromEl(triggerEl);

    if (appMetaMap[appId] && !openAppsStack.includes(appId)) {
        openAppsStack.unshift(appId);
    }

    document.querySelectorAll('.app-window').forEach(win => {
        win.classList.add('hidden');
        win.classList.remove('closing');
    });

    const target = document.getElementById('app-' + appId);
    if (target) {
        target.classList.remove('hidden');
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
    }
}

function openSettingsSub(subId, triggerEl) {
    playUiTap();
    if (triggerEl) setZoomOriginFromEl(triggerEl);
    if (!openAppsStack.includes('settings')) openAppsStack.unshift('settings');
    document.querySelectorAll('.app-window').forEach(win => win.classList.add('hidden'));
    const target = document.getElementById('app-settings-' + subId);
    if (target) {
        target.classList.remove('hidden');
        document.body.classList.add('app-open');
    }
}

function closeApp() {
    const activeWin = document.querySelector('.app-window:not(.hidden)');
    if (!activeWin) return;
    playUiTap();
    activeWin.classList.add('closing');
    document.body.classList.remove('app-open');
    setTimeout(() => {
        activeWin.classList.add('hidden');
        activeWin.classList.remove('closing');
    }, 240);
}

function openAppSwitcher() {
    playUiTap();
    closeApp();
    const switcher = document.getElementById('app-switcher');
    const track = document.getElementById('switcher-track');
    track.innerHTML = '';

    if (openAppsStack.length === 0) {
        track.innerHTML = '<div class="dim-text" style="margin:auto;">No Recently Opened Apps</div>';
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
                <div class="dim-text" style="font-size:12px;">Tap to open • Drag up to close</div>
            `;
            card.onclick = () => openApp(appId, card);

            let startY = 0;
            card.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
            card.addEventListener('touchmove', (e) => {
                const dy = e.touches[0].clientY - startY;
                if (dy < 0) {
                    card.style.transform = `translateY(${dy}px)`;
                    card.style.opacity = Math.max(0.2, 1 + dy / 220);
                }
            }, { passive: true });
            card.addEventListener('touchend', (e) => {
                const dy = e.changedTouches[0].clientY - startY;
                if (dy < -85) terminateAppFromSwitcher(null, appId);
                else { card.style.transform = ''; card.style.opacity = ''; }
            });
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
let barTouchY = 0;
homeBar.addEventListener('touchstart', (e) => { barTouchY = e.touches[0].clientY; }, { passive: true });
homeBar.addEventListener('touchend', (e) => {
    const dy = e.changedTouches[0].clientY - barTouchY;
    if (dy < -30) {
        const hasOpenApp = Boolean(document.querySelector('.app-window:not(.hidden)'));
        if (hasOpenApp) closeApp();
        else openAppSwitcher();
    } else {
        closeApp();
    }
});
homeBar.addEventListener('click', () => {
    const hasOpenApp = Boolean(document.querySelector('.app-window:not(.hidden)'));
    if (hasOpenApp) closeApp();
    else openAppSwitcher();
});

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

let calcCurrent = '0';
let calcPrev = null;
let calcOperator = null;
let calcResetNext = false;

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
    calcOperator = null;
    calcPrev = null;
    calcResetNext = true;
    updateCalcDisplay();
}
let calEvents = JSON.parse(localStorage.getItem('zynkos_events') || '[]');

function renderCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();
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
        row.onclick = () => {
            calEvents.splice(idx, 1);
            localStorage.setItem('zynkos_events', JSON.stringify(calEvents));
            renderCalendar();
        };
        evList.appendChild(row);
    });

    document.getElementById('w-cal-sub').textContent = calEvents.length
        ? `${calEvents.length} Event${calEvents.length > 1 ? 's' : ''} Saved`
        : 'No Events Today';
}

function addCalendarEvent() {
    const input = document.getElementById('cal-event-input');
    const val = input.value.trim();
    if (!val) return;
    playUiTap();
    calEvents.push(val);
    localStorage.setItem('zynkos_events', JSON.stringify(calEvents));
    input.value = '';
    renderCalendar();
}
renderCalendar();

const worldCities = [
    { name: 'New York', tz: 'America/New_York' },
    { name: 'Chicago', tz: 'America/Chicago' },
    { name: 'Los Angeles', tz: 'America/Los_Angeles' },
    { name: 'London', tz: 'Europe/London' },
    { name: 'Paris', tz: 'Europe/Paris' },
    { name: 'Dubai', tz: 'Asia/Dubai' },
    { name: 'Tokyo', tz: 'Asia/Tokyo' },
    { name: 'Sydney', tz: 'Australia/Sydney' }
];

function renderWorldClocks() {
    const list = document.getElementById('world-clocks-list');
    if (!list) return;
    const now = new Date();
    list.innerHTML = '';
    worldCities.forEach(city => {
        const t = now.toLocaleTimeString([], { timeZone: city.tz, hour: 'numeric', minute: '2-digit' });
        const row = document.createElement('div');
        row.className = 'list-row dim';
        row.innerHTML = `<span>${city.name}</span><span style="color:#fff;font-weight:600;font-size:18px;">${t}</span>`;
        list.appendChild(row);
    });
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

let swRunning = false;
let swElapsedMs = 0;
let swInterval = null;
let swLaps = [];

function formatStopwatch(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, '0');
    return `${m}:${s}.${cs}`;
}

function toggleStopwatch() {
    playUiTap();
    if (swRunning) {
        clearInterval(swInterval);
        swRunning = false;
        document.getElementById('sw-toggle-btn').textContent = 'Start';
        document.getElementById('sw-lap-btn').textContent = 'Reset';
    } else {
        swRunning = true;
        const start = Date.now() - swElapsedMs;
        document.getElementById('sw-toggle-btn').textContent = 'Stop';
        document.getElementById('sw-lap-btn').textContent = 'Lap';
        swInterval = setInterval(() => {
            swElapsedMs = Date.now() - start;
            document.getElementById('sw-readout').textContent = formatStopwatch(swElapsedMs);
        }, 30);
    }
}

function lapOrResetStopwatch() {
    playUiTap();
    if (swRunning) {
        swLaps.unshift(formatStopwatch(swElapsedMs));
        const list = document.getElementById('sw-laps-list');
        list.innerHTML = swLaps.map((l, i) => `<div class="list-row dim"><span>Lap ${swLaps.length - i}</span><span style="color:#fff;">${l}</span></div>`).join('');
    } else {
        swElapsedMs = 0;
        swLaps = [];
        document.getElementById('sw-readout').textContent = '00:00.00';
        document.getElementById('sw-laps-list').innerHTML = '';
    }
}

let timerSeconds = 60;
let timerRunning = false;
let timerInterval = null;

function formatTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
}

function setTimerSeconds(sec) {
    playUiTap();
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = sec;
    document.getElementById('timer-readout').textContent = formatTimer(timerSeconds);
    document.getElementById('timer-toggle-btn').textContent = 'Start';
    updateIdlePillState();
}

function resetTimer() { setTimerSeconds(60); }

function toggleTimer() {
    playUiTap();
    if (timerRunning) {
        clearInterval(timerInterval);
        timerRunning = false;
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
                clearInterval(timerInterval);
                timerRunning = false;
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
