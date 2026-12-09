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
let audioCtx = null;
let musicInterval = null;
let trackSeconds = 0;

const tracks = [
    { title: 'Midnight Glass', artist: 'ZynkOS Ambient', freq: 220 },
    { title: 'Liquid Horizon', artist: 'Spatial Synth', freq: 261.63 },
    { title: 'Cupertino Drift', artist: 'System Audio', freq: 293.66 }
];

function getAudioContext() {
    if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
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
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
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

function initDeviceBattery() {
    const pctEl = document.getElementById('bat-pct');
    const fillEl = document.getElementById('battery-fill');
    const aboutEl = document.getElementById('about-bat-val');

    function applyBattery(level, charging) {
        const pct = Math.round(level * 100);
        pctEl.textContent = pct + '%';
        fillEl.style.width = pct + '%';
        fillEl.classList.toggle('charging', charging);
        fillEl.classList.toggle('low', !charging && pct <= 20);
        if (aboutEl) {
            aboutEl.textContent = charging ? `${pct}% (Charging)` : `${pct}%`;
        }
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

function updateSystemClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    document.getElementById('sb-time').textContent = timeStr;
    document.getElementById('ls-time').textContent = timeStr;

    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const fullDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    document.getElementById('w-day').textContent = days[now.getDay()];
    document.getElementById('w-date').textContent = now.getDate();
    document.getElementById('ls-date').textContent = `${fullDays[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;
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
    }, 4200);
}

function expandMusicIsland() {
    clearTimeout(notifTimeout);
    island.classList.remove('notif-open', 'live-pill');
    island.classList.add('music-open');
}

function minimizeMusicToIsland() {
    closeApp();
    if (!isPlaying) {
        togglePlay();
    }
    expandMusicIsland();
}

island.addEventListener('click', (e) => {
    if (island.classList.contains('music-open')) {
        if (!e.target.closest('button')) {
            resetIsland();
        }
    } else if (island.classList.contains('notif-open')) {
        resetIsland();
        openApp(lastNotifApp);
    } else if (timerRunning && !isPlaying) {
        openApp('clock');
    } else {
        expandMusicIsland();
    }
});

function playAmbientChord(freq) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    [freq, freq * 1.25, freq * 1.5].forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        gain.gain.setValueAtTime(0.025, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 1.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.85);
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
        playAmbientChord(tracks[currentTrackIndex].freq);
        musicInterval = setInterval(() => {
            trackSeconds = (trackSeconds + 1) % 120;
            if (trackSeconds % 4 === 0) playAmbientChord(tracks[currentTrackIndex].freq);
            const mins = Math.floor(trackSeconds / 60);
            const secs = String(trackSeconds % 60).padStart(2, '0');
            document.getElementById('di-time-cur').textContent = `${mins}:${secs}`;
            document.getElementById('di-progress-fill').style.width = `${(trackSeconds / 120) * 100}%`;
        }, 1000);
    }
    syncTrackUI();
}

function nextTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
    trackSeconds = 0;
    if (!isPlaying) isPlaying = true;
    playAmbientChord(tracks[currentTrackIndex].freq);
    syncTrackUI();
}

function prevTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    trackSeconds = 0;
    if (!isPlaying) isPlaying = true;
    playAmbientChord(tracks[currentTrackIndex].freq);
    syncTrackUI();
}
function setZoomOriginFromEl(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);
    document.documentElement.style.setProperty('--zoom-x', cx + 'px');
    document.documentElement.style.setProperty('--zoom-y', cy + 'px');
}

function openApp(appId, triggerEl) {
    playUiTap();
    if (triggerEl) setZoomOriginFromEl(triggerEl);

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
        if (appId === 'general' || appId === 'settings') {
            document.getElementById('about-res-val').textContent = `${window.innerWidth}x${window.innerHeight}`;
        }
    }
}

function openSettingsSub(subId) {
    playUiTap();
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
    }, 260);
}

function setWallpaper(wallClass) {
    playUiTap();
    document.body.className = wallClass;
    localStorage.setItem('zynkos_wall', wallClass);
    if (typeof window.syncProfileSettingsToCloud === 'function') {
        window.syncProfileSettingsToCloud({ wallpaper: wallClass });
    }
}

const savedWall = localStorage.getItem('zynkos_wall');
if (savedWall) {
    document.body.className = savedWall;
}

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

function updateCalcDisplay() {
    document.getElementById('calc-display').textContent = calcCurrent;
}

function calcDigit(d) {
    playUiTap();
    if (calcResetNext || calcCurrent === '0') {
        calcCurrent = d;
        calcResetNext = false;
    } else if (calcCurrent.length < 11) {
        calcCurrent += d;
    }
    updateCalcDisplay();
}

function calcDot() {
    playUiTap();
    if (calcResetNext) {
        calcCurrent = '0.';
        calcResetNext = false;
    } else if (!calcCurrent.includes('.')) {
        calcCurrent += '.';
    }
    updateCalcDisplay();
}

function calcClear() {
    playUiTap();
    calcCurrent = '0';
    calcPrev = null;
    calcOperator = null;
    updateCalcDisplay();
}

function calcSign() {
    playUiTap();
    calcCurrent = String(parseFloat(calcCurrent) * -1);
    updateCalcDisplay();
}

function calcPercent() {
    playUiTap();
    calcCurrent = String(parseFloat(calcCurrent) / 100);
    updateCalcDisplay();
}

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

    for (let i = 0; i < firstDay; i++) {
        grid.appendChild(document.createElement('div'));
    }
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

function resetTimer() {
    setTimerSeconds(60);
}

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

function syncAccountAndSecurityUI() {
    const setDisplayName = document.getElementById('set-display-name');
    const setSubText = document.getElementById('set-sub-text');
    const setAvatar = document.getElementById('set-avatar');
    const authLoggedOut = document.getElementById('auth-logged-out');
    const authLoggedIn = document.getElementById('auth-logged-in');
    const passcodeLbl = document.getElementById('passcode-status-lbl');
    const lockNowBtn = document.getElementById('lock-now-btn');
    const removePassBtn = document.getElementById('remove-passcode-btn');

    if (currentUser) {
        const name = currentUser.display_name || currentUser.username || 'ZynkOS User';
        const zynkMail = currentUser.zynk_email || `${(currentUser.username || 'user').toLowerCase()}@zynkos.me`;
        const initial = name[0].toUpperCase();

        setDisplayName.textContent = name;
        setSubText.textContent = zynkMail;
        setAvatar.textContent = initial;
        document.getElementById('acct-avatar').textContent = initial;
        document.getElementById('acct-name').textContent = name;
        document.getElementById('acct-zynk-email').textContent = zynkMail;
        document.getElementById('acct-email').textContent = currentUser.email || '';
        document.getElementById('edit-display-name').value = name;

        authLoggedOut.classList.add('hidden');
        authLoggedIn.classList.remove('hidden');
    } else {
        setDisplayName.textContent = 'Sign in to ZynkOS';
        setSubText.textContent = 'ZynkOS ID, @zynkos.me, & Cloud Sync';
        setAvatar.textContent = 'Z';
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
    triggerNotification('ZynkOS ID', 'Profile updated', 'settings');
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
                setTimeout(() => lockScreen.classList.add('hidden'), 360);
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

syncAccountAndSecurityUI();
if (currentUser && savedPasscode) {
    lockSystemNow();
}
