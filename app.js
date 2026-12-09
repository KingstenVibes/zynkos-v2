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

    const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    document.getElementById('w-day').textContent = days[now.getDay()];
    document.getElementById('w-date').textContent = now.getDate();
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
