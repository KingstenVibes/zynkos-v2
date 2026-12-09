const island = document.getElementById('dynamic-island');
const diMiniArt = document.getElementById('di-mini-art');
const diLens = document.getElementById('di-lens');
const diMiniEq = document.getElementById('di-mini-eq');

const playSvg = '<svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24"><path d="M8 5v14l11-7z"/></svg>';
const pauseSvg = '<svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';

let isPlaying = false;
let currentTrackIndex = 0;
let notifTimeout = null;

const tracks = [
    { title: 'Midnight Glass', artist: 'ZynkOS Ambient' },
    { title: 'Liquid Horizon', artist: 'Spatial Synth' },
    { title: 'Cupertino Drift', artist: 'System Audio' }
];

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

function updateIdlePillState() {
    if (isPlaying) {
        island.classList.add('live-pill');
        diMiniArt.classList.remove('hidden');
        diMiniEq.classList.remove('hidden');
        diLens.classList.add('hidden');
    } else {
        island.classList.remove('live-pill');
        diMiniArt.classList.add('hidden');
        diMiniEq.classList.add('hidden');
        diLens.classList.remove('hidden');
    }
}

function resetIsland() {
    island.classList.remove('notif-open', 'music-open');
    updateIdlePillState();
}

function triggerNotification(title, body) {
    clearTimeout(notifTimeout);
    document.getElementById('di-notif-title').textContent = title;
    document.getElementById('di-notif-body').textContent = body;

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
        isPlaying = true;
        syncTrackUI();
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
        openApp('messages');
    } else {
        expandMusicIsland();
    }
});

function syncTrackUI() {
    const track = tracks[currentTrackIndex];
    document.getElementById('di-track-title').textContent = track.title;
    document.getElementById('di-track-artist').textContent = track.artist;
    document.getElementById('player-title').textContent = track.title;
    document.getElementById('player-artist').textContent = track.artist;
    document.getElementById('w-track-name').textContent = track.title;
    document.getElementById('w-track-status').textContent = isPlaying ? 'Playing in Dynamic Island' : 'Paused';

    const activeIcon = isPlaying ? pauseSvg : playSvg;
    document.getElementById('di-play-btn').innerHTML = activeIcon;
    document.getElementById('app-play-btn').innerHTML = activeIcon;

    if (!island.classList.contains('notif-open') && !island.classList.contains('music-open')) {
        updateIdlePillState();
    }
}

function togglePlay(e) {
    if (e) e.stopPropagation();
    isPlaying = !isPlaying;
    syncTrackUI();
}

function nextTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
    isPlaying = true;
    syncTrackUI();
}

function prevTrack(e) {
    if (e) e.stopPropagation();
    currentTrackIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    isPlaying = true;
    syncTrackUI();
}
function openApp(appId) {
    closeApp();
    const target = document.getElementById('app-' + appId);
    if (target) {
        target.classList.remove('hidden');
        if (appId === 'messages') {
            document.getElementById('msg-badge').classList.add('hidden');
        }
    }
}

function openSettingsSub(subId) {
    closeApp();
    const target = document.getElementById('app-settings-' + subId);
    if (target) {
        target.classList.remove('hidden');
    }
}

function closeApp() {
    document.querySelectorAll('.app-window').forEach(win => win.classList.add('hidden'));
}

function setWallpaper(wallClass) {
    document.body.className = wallClass;
    localStorage.setItem('zynkos_wall', wallClass);
}

const savedWall = localStorage.getItem('zynkos_wall');
if (savedWall) {
    document.body.className = savedWall;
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
    const lockNowRow = document.getElementById('lock-now-row');
    const removePassBtn = document.getElementById('remove-passcode-btn');

    if (currentUser) {
        const initial = (currentUser.username || currentUser.email || 'Z')[0].toUpperCase();
        setDisplayName.textContent = currentUser.username || currentUser.email;
        setSubText.textContent = currentUser.email;
        setAvatar.textContent = initial;
        document.getElementById('acct-avatar').textContent = initial;
        document.getElementById('acct-name').textContent = currentUser.username || 'ZynkOS User';
        document.getElementById('acct-email').textContent = currentUser.email;
        authLoggedOut.classList.add('hidden');
        authLoggedIn.classList.remove('hidden');
    } else {
        setDisplayName.textContent = 'Sign in to ZynkOS';
        setSubText.textContent = 'Account, Passcode, & Cloud Sync';
        setAvatar.textContent = 'Z';
        authLoggedOut.classList.remove('hidden');
        authLoggedIn.classList.add('hidden');
    }

    if (savedPasscode) {
        passcodeLbl.textContent = 'On';
        removePassBtn.classList.remove('hidden');
        if (currentUser) {
            lockNowRow.classList.remove('hidden');
        } else {
            lockNowRow.classList.add('hidden');
        }
    } else {
        passcodeLbl.textContent = 'Off';
        removePassBtn.classList.add('hidden');
        lockNowRow.classList.add('hidden');
    }
}

function toggleAuthMode() {
    isSignUpMode = !isSignUpMode;
    document.getElementById('auth-username').classList.toggle('hidden', !isSignUpMode);
    document.getElementById('auth-mode-title').textContent = isSignUpMode ? 'Create ZynkOS ID' : 'Sign In to ZynkOS';
    document.getElementById('auth-submit-btn').textContent = isSignUpMode ? 'Create Account' : 'Sign In';
    document.getElementById('auth-toggle-btn').textContent = isSignUpMode
        ? 'Already have a ZynkOS ID? Sign In'
        : "Don't have a ZynkOS ID? Create one";
    document.getElementById('auth-error').classList.add('hidden');
}

async function handleAuthSubmit() {
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value.trim();
    const username = document.getElementById('auth-username').value.trim();
    const errBox = document.getElementById('auth-error');

    if (!email || !password || (isSignUpMode && !username)) {
        errBox.textContent = 'Please fill in all fields.';
        errBox.classList.remove('hidden');
        return;
    }

    errBox.classList.add('hidden');

    if (typeof window.supabaseAuthAction === 'function') {
        await window.supabaseAuthAction(isSignUpMode, email, password, username);
        return;
    }

    currentUser = {
        email,
        username: isSignUpMode ? username : email.split('@')[0]
    };
    localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
    syncAccountAndSecurityUI();
    triggerNotification('ZynkOS ID', `Signed in as ${currentUser.username}`);
}

async function handleSignOut() {
    if (typeof window.supabaseSignOutAction === 'function') {
        await window.supabaseSignOutAction();
    }
    currentUser = null;
    localStorage.removeItem('zynkos_user');
    syncAccountAndSecurityUI();
    triggerNotification('ZynkOS ID', 'Signed out');
}

function saveNewPasscode() {
    const val = document.getElementById('new-passcode-input').value.trim();
    if (!/^\d{4}$/.test(val)) {
        triggerNotification('Security', 'Passcode must be exactly 4 digits');
        return;
    }
    savedPasscode = val;
    localStorage.setItem('zynkos_passcode', val);
    document.getElementById('new-passcode-input').value = '';
    syncAccountAndSecurityUI();
    openApp('settings');
    triggerNotification('Security', 'Passcode Lock enabled');
}

function removePasscode() {
    savedPasscode = '';
    localStorage.removeItem('zynkos_passcode');
    syncAccountAndSecurityUI();
    openApp('settings');
    triggerNotification('Security', 'Passcode Lock turned off');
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
    const dots = document.querySelectorAll('#ls-dots span');
    dots.forEach((dot, idx) => {
        dot.classList.toggle('filled', idx < enteredPin.length);
    });
}

function pressLockKey(digit) {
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
    if (enteredPin.length > 0) {
        enteredPin = enteredPin.slice(0, -1);
        updateLockDots();
    }
}

syncAccountAndSecurityUI();
if (currentUser && savedPasscode) {
    lockSystemNow();
}
