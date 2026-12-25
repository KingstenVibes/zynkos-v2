const ZYNKOS_VERSION = '3.0.0';
let zynkosCurrentVersion = ZYNKOS_VERSION;
const ZYNKOS_RELEASE_SEEN_KEY = 'zynkos_release_seen';
const ZYNKOS_RELEASE_PENDING_KEY = 'zynkos_release_pending';
let zynkosSiteRelease = null;
const ZYNKOS_SITE_SETTINGS_DEFAULT = { channels: { announcements: true, general: true, 'off-topic': true }, dms: true, shop: true, mail: true };
let zynkosSiteSettings = JSON.parse(JSON.stringify(ZYNKOS_SITE_SETTINGS_DEFAULT));
function normalizeSiteSettings(raw) {
    const out = JSON.parse(JSON.stringify(ZYNKOS_SITE_SETTINGS_DEFAULT));
    if (raw && typeof raw === 'object') {
        if (raw.channels && typeof raw.channels === 'object') {
            Object.keys(out.channels).forEach(k => { if (k in raw.channels) out.channels[k] = raw.channels[k] !== false; });
        }
        ['dms', 'shop', 'mail'].forEach(k => { if (k in raw) out[k] = raw[k] !== false; });
    }
    return out;
}
function applySiteSettings(raw) {
    zynkosSiteSettings = normalizeSiteSettings(raw);
    window.ZYNKOS_SITE_SETTINGS = zynkosSiteSettings;
    try { localStorage.setItem('zynkos_site_settings', JSON.stringify(zynkosSiteSettings)); } catch (_) {}
    try {
        if (typeof renderChatThreadList === 'function') renderChatThreadList();
        if (typeof renderShopIfOpen === 'function') renderShopIfOpen();
    } catch (_) {}
}
function isSiteChannelEnabled(ch) {
    const c = zynkosSiteSettings.channels || {};
    return c[ch] !== false;
}
function isSiteFeatureEnabled(key) {
    if (key === 'dms') return zynkosSiteSettings.dms !== false;
    if (key === 'shop') return zynkosSiteSettings.shop !== false;
    if (key === 'mail') return zynkosSiteSettings.mail !== false;
    return true;
}
window.isSiteChannelEnabled = isSiteChannelEnabled;
window.isSiteFeatureEnabled = isSiteFeatureEnabled;
try {
    const cachedSettings = localStorage.getItem('zynkos_site_settings');
    if (cachedSettings) zynkosSiteSettings = normalizeSiteSettings(JSON.parse(cachedSettings));
} catch (_) {}
let zynkosCustomLog = [];
const zynkosDefaultIcons = ['fi-rr-sparkles', 'fi-rr-star', 'fi-rr-rocket-lunch', 'fi-rr-bolt', 'fi-rr-palette', 'fi-rr-shield-check', 'fi-rr-gamepad', 'fi-rr-browser', 'fi-rr-bug', 'fi-rr-gift'];
const osGB = 1024 * 1024 * 1024;
const OS_DEFAULT_PREFS = { clock24: false, showBatPct: true, deviceInfo: true, chargingSound: true, haptics: true, reduceMotion: false, reduceGlass: false, highContrast: false, showFps: false, deviceNotifs: true };
let osPrefs = {};
try { osPrefs = Object.assign({}, OS_DEFAULT_PREFS, JSON.parse(localStorage.getItem('zynkos_prefs') || '{}') || {}); } catch (_) { osPrefs = Object.assign({}, OS_DEFAULT_PREFS); }

function getPref(key) { return Boolean(osPrefs[key]); }
function setPref(key, val) {
    osPrefs[key] = Boolean(val);
    try { localStorage.setItem('zynkos_prefs', JSON.stringify(osPrefs)); } catch (_) {}
    applyPrefs();
}
function togglePref(key) {
    playUiTap();
    setPref(key, !getPref(key));
    if (key === 'deviceInfo') renderAboutDevice();
}
function hapticTap() {
    if (!getPref('haptics')) return;
    if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }
}

let fpsRaf = null, fpsLast = 0, fpsCount = 0;
function setFpsMeter(on) {
    const pill = document.getElementById('fps-pill');
    if (!pill) return;
    pill.classList.toggle('hidden', !on);
    if (!on) {
        if (fpsRaf) cancelAnimationFrame(fpsRaf);
        fpsRaf = null;
        pill.textContent = '60 FPS';
        return;
    }
    if (fpsRaf) return;
    fpsLast = performance.now();
    fpsCount = 0;
    const tick = (now) => {
        fpsCount++;
        if (now - fpsLast >= 500) {
            pill.textContent = Math.round((fpsCount * 1000) / (now - fpsLast)) + ' FPS';
            fpsLast = now;
            fpsCount = 0;
        }
        fpsRaf = requestAnimationFrame(tick);
    };
    fpsRaf = requestAnimationFrame(tick);
}

function applyPrefs() {
    document.body.classList.toggle('hide-bat-pct', !getPref('showBatPct'));
    document.body.classList.toggle('reduce-motion', getPref('reduceMotion'));
    document.body.classList.toggle('reduce-glass', getPref('reduceGlass'));
    document.body.classList.toggle('high-contrast', getPref('highContrast'));
    setFpsMeter(getPref('showFps'));
    if (typeof updateSystemClock === 'function') updateSystemClock();
    renderPrefUi();
}

function renderPrefUi() {
    const more = document.getElementById('more-settings-list');
    if (more) {
        more.innerHTML = `
            <button class="list-row" onclick="togglePref('clock24')"><span><b style="font-weight:600;">24-Hour Time</b><br><span class="mini-note">Show 18:05 instead of 6:05 PM</span></span><span class="toggle-pill ${getPref('clock24') ? 'on' : ''}"></span></button>
            <button class="list-row" onclick="togglePref('showBatPct')"><span><b style="font-weight:600;">Battery Percentage</b><br><span class="mini-note">Show the number next to the battery</span></span><span class="toggle-pill ${getPref('showBatPct') ? 'on' : ''}"></span></button>
            <button class="list-row" onclick="togglePref('reduceMotion')"><span><b style="font-weight:600;">Reduce Motion</b><br><span class="mini-note">Turn off extra animations</span></span><span class="toggle-pill ${getPref('reduceMotion') ? 'on' : ''}"></span></button>
            <button class="list-row" onclick="togglePref('reduceGlass')"><span><b style="font-weight:600;">Reduce Transparency</b><br><span class="mini-note">Solid panels instead of glass blur. Helpful on slow phones</span></span><span class="toggle-pill ${getPref('reduceGlass') ? 'on' : ''}"></span></button>
            <button class="list-row" onclick="togglePref('highContrast')"><span><b style="font-weight:600;">High Contrast</b><br><span class="mini-note">Stronger borders and brighter text</span></span><span class="toggle-pill ${getPref('highContrast') ? 'on' : ''}"></span></button>
            <button class="list-row" onclick="togglePref('showFps')"><span><b style="font-weight:600;">Show FPS</b><br><span class="mini-note">Show the live frame rate at the top of the screen</span></span><span class="toggle-pill ${getPref('showFps') ? 'on' : ''}"></span></button>
            <button class="list-row" onclick="togglePref('haptics')"><span><b style="font-weight:600;">Haptics</b><br><span class="mini-note">Small vibration on taps when supported</span></span><span class="toggle-pill ${getPref('haptics') ? 'on' : ''}"></span></button>`;
    }
    const snd = document.getElementById('sound-extra-list');
    if (snd) {
        snd.innerHTML = `<button class="list-row" onclick="togglePref('chargingSound')"><span><b style="font-weight:600;">Charging Ring</b><br><span class="mini-note">Play the charging ring when power is plugged in</span></span><span class="toggle-pill ${getPref('chargingSound') ? 'on' : ''}"></span></button>`;
    }
}

function isTouchDevice() { return (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window; }
function isDesktopDevice() {
    const ua = navigator.userAgent || '';
    return !/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua);
}
function applyDeviceClass() { document.body.classList.toggle('is-pc', isDesktopDevice()); }
function deviceInfo() {
    const ua = navigator.userAgent || '';
    let os = 'Unknown';
    if (/Windows/i.test(ua)) os = 'Windows PC';
    else if (/CrOS/i.test(ua)) os = 'Chromebook';
    else if (/Macintosh|Mac OS X/i.test(ua)) os = 'Mac';
    else if (/Linux/i.test(ua)) os = 'Linux PC';
    else if (/Android/i.test(ua)) os = 'Android device';
    else if (/iPhone/i.test(ua)) os = 'iPhone';
    else if (/iPad/i.test(ua)) os = 'iPad';
    let browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
    else if (/OPR\//i.test(ua)) browser = 'Opera';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua)) browser = 'Safari';
    return {
        os, browser,
        type: isDesktopDevice() ? 'PC / Desktop' : (isTouchDevice() ? 'Touch device' : 'Computer'),
        touch: isTouchDevice(),
        screen: `${window.innerWidth} x ${window.innerHeight}`,
        lang: navigator.language || 'en',
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
    };
}

function renderAboutDevice() {
    const root = document.getElementById('about-root');
    if (!root) return;
    const allowed = getPref('deviceInfo');
    const d = deviceInfo();
    const rows = allowed ? [
        ['Device Type', d.type],
        ['Operating System', d.os],
        ['Browser', d.browser],
        ['Screen', d.screen],
        ['Language', d.lang],
        ['Timezone', d.tz],
        ['Touch Screen', d.touch ? 'Yes' : 'No']
    ] : [['Device Details', 'Not allowed']];
    root.innerHTML = `
        <div class="glass-card storage-hero" style="text-align:center;">
            <div class="hero-icon-box grad-blue" style="margin:0 auto 10px;"><i class="fi fi-rr-mobile-notch" style="font-size:30px;color:#fff;"></i></div>
            <div id="about-version-hero" style="font-size:22px;font-weight:800;">ZynkOS ${zynkosCurrentVersion}</div>
            <div class="mini-note">Beta v0.2 • ${escapeHtml(d.type)}</div>
        </div>
        <div class="settings-group-title">DEVICE INFO PERMISSION</div>
        <div class="glass-list">
            <button class="list-row" onclick="togglePref('deviceInfo')"><span><b style="font-weight:600;">Allow device info</b><br><span class="mini-note">Let ZynkOS show your device type, browser and screen</span></span><span class="toggle-pill ${allowed ? 'on' : ''}"></span></button>
        </div>
        <div class="mini-note" style="margin:0 4px 12px;text-align:left;">${allowed ? 'Device details below come from your browser. ZynkOS does not send them anywhere.' : 'Device details are hidden. Turn the switch on to show them.'}</div>
        <div class="settings-group-title">THIS DEVICE</div>
        <div class="glass-list">${rows.map(r => `<div class="list-row dim"><span>${escapeHtml(r[0])}</span><span>${escapeHtml(r[1])}</span></div>`).join('')}</div>
        <div class="settings-group-title">SOFTWARE</div>
        <div class="glass-list">
            <div class="list-row dim"><span>Site Version</span><span class="zynkos-ver">ZynkOS ${zynkosCurrentVersion}</span></div>
            <div class="list-row dim"><span>Build Channel</span><span>Beta v0.2</span></div>
            <div class="list-row dim"><span>Domain</span><span>${escapeHtml(window.location.hostname || 'zynkos.linkpc.net')}</span></div>
            <div class="list-row dim"><span>Network</span><span>${navigator.onLine ? 'Online' : 'Offline'}</span></div>
            <div class="list-row dim"><span>Mode</span><span>${window.matchMedia && window.matchMedia('(display-mode: standalone)').matches ? 'Installed app' : 'Web browser'}</span></div>
        </div>`;
    applySiteVersion(zynkosCurrentVersion);
}

function applySiteVersion(v) {
    const raw = String(v || '').trim().replace(/^v/i, '');
    const clean = /^[0-9]{1,3}(\.[0-9]{1,3}){1,3}$/.test(raw) ? raw : ZYNKOS_VERSION;
    zynkosCurrentVersion = clean;
    document.querySelectorAll('.zynkos-ver').forEach(el => { el.textContent = 'ZynkOS ' + clean; });
    const sum = document.getElementById('set-about-summary');
    if (sum) sum.textContent = 'ZynkOS ' + clean;
    const hero = document.getElementById('about-version-hero');
    if (hero) hero.textContent = 'ZynkOS ' + clean;
    const note = document.getElementById('changelog-version-note');
    if (note) {
        const top = zynkosCustomLog.find(e => e.version === clean) || zynkosCustomLog[0];
        note.textContent = 'Updated ' + (top && top.date ? top.date : 'December 23, 2026') + ' • ZynkOS ' + clean;
    }
}

function normalizeUpdateLog(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(e => e && typeof e === 'object' && e.title && e.text).map(e => ({
        id: String(e.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6))),
        title: String(e.title).slice(0, 80),
        text: String(e.text).slice(0, 900),
        version: String(e.version || '').slice(0, 12),
        date: String(e.date || '').slice(0, 40),
        icon: zynkosDefaultIcons.includes(String(e.icon || '')) ? String(e.icon) : 'fi-rr-sparkles'
    })).slice(0, 40);
}

function renderCustomUpdateLog() {
    const list = document.getElementById('changelog-custom-list');
    if (list) {
        list.innerHTML = zynkosCustomLog.map(e => `<li data-log-id="${escapeHtml(String(e.id || ''))}"><i class="fi ${escapeHtml(e.icon || 'fi-rr-sparkles')}"></i> <b>${escapeHtml(e.title || 'Update')}</b>${e.version ? ' • ZynkOS ' + escapeHtml(String(e.version)) : ''}${e.date ? ' • ' + escapeHtml(e.date) : ''}<br>${escapeHtml(e.text || '')}</li>`).join('');
        list.classList.toggle('hidden', !zynkosCustomLog.length);
    }
    applySiteVersion(zynkosCurrentVersion);
}

window.ZynkUpdates = {
    get version() { return zynkosCurrentVersion; },
    get entries() { return zynkosCustomLog.slice(); },
    icons: zynkosDefaultIcons,
    async fetchServerEntries() {
        if (typeof sbClient === 'undefined' || !sbClient) return { ok: false, rows: [], error: 'Sign-in service is not connected.' };
        try {
            const { data, error } = await sbClient.from('site_updates').select('id, title, body, version, date_text, icon, created_at').order('created_at', { ascending: false }).limit(40);
            if (error) return { ok: false, rows: [], error: error.message || 'Could not load the update log.' };
            return { ok: true, rows: Array.isArray(data) ? data : [], error: '' };
        } catch (e) {
            return { ok: false, rows: [], error: (e && e.message) || 'Could not load the update log.' };
        }
    },
    async refresh() {
        let any = false;
        let entriesFromTable = false;
        try {
            const got = await this.fetchServerEntries();
            if (got.ok) {
                any = true;
                if (got.rows.length) {
                    zynkosCustomLog = normalizeUpdateLog(got.rows.map(r => ({ id: r.id, title: r.title, text: r.body, version: r.version, date: r.date_text, icon: r.icon })));
                    try { localStorage.setItem('zynkos_update_log', JSON.stringify(zynkosCustomLog)); } catch (_) {}
                    entriesFromTable = true;
                }
                renderCustomUpdateLog();
            }
        } catch (_) {}
        try {
            if (typeof sbClient !== 'undefined' && sbClient && typeof sbClient.rpc === 'function') {
                const { data, error } = await sbClient.rpc('site_config_get');
                if (!error && data && typeof data === 'object') {
                    any = true;
                    if (data.site_version) {
                        applySiteVersion(String(data.site_version));
                        try { localStorage.setItem('zynkos_site_version', zynkosCurrentVersion); } catch (_) {}
                    }
                    if (data.site_release) {
                        try {
                            const rel = JSON.parse(String(data.site_release));
                            if (rel && typeof rel === 'object' && rel.id) { zynkosSiteRelease = rel; handleReleaseState(rel); }
                        } catch (_) {}
                    }
                    if (data.site_settings) {
                        try { applySiteSettings(JSON.parse(String(data.site_settings))); } catch (_) {}
                    }
                    if (!entriesFromTable && data.update_log) {
                        try {
                            const legacy = normalizeUpdateLog(JSON.parse(String(data.update_log)));
                            if (legacy.length) {
                                zynkosCustomLog = legacy;
                                renderCustomUpdateLog();
                                try { localStorage.setItem('zynkos_update_log', JSON.stringify(zynkosCustomLog)); } catch (_) {}
                            }
                        } catch (_) {}
                    }
                }
            }
        } catch (_) {}
        return any;
    },
    async saveConfig(key, value) {
        try {
            if (typeof sbClient !== 'undefined' && sbClient && typeof sbClient.rpc === 'function') {
                const { error } = await sbClient.rpc('owner_set_site_config', { p_key: key, p_value: value });
                if (!error) return { ok: true, error: '' };
                return { ok: false, error: (error && error.message) || 'Could not save.' };
            }
        } catch (e) { return { ok: false, error: (e && e.message) || 'Could not save.' }; }
        return { ok: false, error: 'Sign-in service is not connected.' };
    },
    async setVersion(v) {
        const clean = String(v || '').trim().replace(/^v/i, '');
        if (!/^[0-9]{1,3}(\.[0-9]{1,3}){1,3}$/.test(clean)) return { ok: false, message: 'Use a version like 2.8.1 or 3.0.0.' };
        const r = await this.saveConfig('site_version', clean);
        if (!r.ok) return { ok: false, shared: false, message: (r.error || 'Could not save the version.') + ' Run the latest supabase-setup.sql in Supabase and try again.' };
        applySiteVersion(clean);
        try { localStorage.setItem('zynkos_site_version', clean); } catch (_) {}
        return { ok: true, shared: true, version: clean };
    },
    async addEntry(entry) {
        const clean = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            title: String(entry.title || '').trim().slice(0, 80),
            text: String(entry.text || '').trim().slice(0, 900),
            version: String(entry.version || zynkosCurrentVersion).trim().replace(/^v/i, '').slice(0, 12),
            date: entry.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            icon: zynkosDefaultIcons.includes(String(entry.icon || '')) ? String(entry.icon) : 'fi-rr-sparkles'
        };
        if (!clean.title || !clean.text) return { ok: false, message: 'Add a title and a message.' };
        zynkosCustomLog = normalizeUpdateLog([clean, ...zynkosCustomLog]);
        renderCustomUpdateLog();
        try { localStorage.setItem('zynkos_update_log', JSON.stringify(zynkosCustomLog)); } catch (_) {}
        let shared = false;
        let errMsg = '';
        try {
            if (typeof sbClient !== 'undefined' && sbClient) {
                const { error } = await sbClient.from('site_updates').insert({
                    id: clean.id,
                    title: clean.title,
                    body: clean.text,
                    version: clean.version,
                    date_text: clean.date,
                    icon: clean.icon
                });
                if (!error) shared = true;
                else errMsg = error.message || '';
            }
        } catch (e) { errMsg = (e && e.message) || errMsg; }
        if (!shared) {
            const r = await this.saveConfig('update_log', JSON.stringify(zynkosCustomLog));
            if (r.ok) shared = true;
            else errMsg = r.error || errMsg;
        }
        return { ok: true, shared: shared, message: shared ? '' : (errMsg || 'Run the latest supabase-setup.sql in Supabase.'), entry: clean };
    },
    async removeEntry(id) {
        zynkosCustomLog = zynkosCustomLog.filter(e => String(e.id) !== String(id));
        renderCustomUpdateLog();
        try { localStorage.setItem('zynkos_update_log', JSON.stringify(zynkosCustomLog)); } catch (_) {}
        let shared = false;
        let errMsg = '';
        try {
            if (typeof sbClient !== 'undefined' && sbClient) {
                const del = await sbClient.from('site_updates').delete().eq('id', String(id));
                if (!del.error) shared = true;
                else errMsg = del.error.message || '';
            }
        } catch (e) { errMsg = (e && e.message) || errMsg; }
        const r = await this.saveConfig('update_log', JSON.stringify(zynkosCustomLog));
        if (r.ok) shared = true;
        else if (!shared) errMsg = r.error || errMsg;
        return { ok: true, shared: shared, message: shared ? '' : (errMsg || 'Could not remove the entry.') };
    },
    get release() { return zynkosSiteRelease; },
    get settings() { return zynkosSiteSettings; },
    async saveSettings(next) {
        const clean = normalizeSiteSettings(Object.assign({}, zynkosSiteSettings, next || {}));
        const r = await this.saveConfig('site_settings', JSON.stringify(clean));
        if (!r.ok) return { ok: false, message: (r.error || 'Could not save settings.') + ' Run the latest supabase-setup.sql in Supabase and try again.' };
        applySiteSettings(clean);
        return { ok: true, settings: clean };
    },
    async notifyRelease(info) {
        try { if (typeof sendSiteReleaseBroadcast === 'function') sendSiteReleaseBroadcast(info); } catch (_) {}
    },
    async releaseUpdate(opts) {
        const o = opts || {};
        const clean = String(o.version || '').trim().replace(/^v/i, '');
        if (!/^[0-9]{1,3}(\.[0-9]{1,3}){1,3}$/.test(clean)) return { ok: false, message: 'Use a version like 2.9.1 or 3.0.0.' };
        const title = String(o.title || '').trim().slice(0, 80) || ('ZynkOS ' + clean + ' is out');
        const notes = String(o.notes || '').trim().slice(0, 900);
        const info = {
            id: clean + '-' + Date.now(),
            version: clean,
            title: title,
            notes: notes || 'Refresh to load the newest ZynkOS build.',
            at: new Date().toISOString()
        };
        const savedRelease = await this.saveConfig('site_release', JSON.stringify(info));
        if (!savedRelease.ok) return { ok: false, message: (savedRelease.error || 'Could not save the release.') + ' Run the latest supabase-setup.sql in Supabase and try again.' };
        const verRes = await this.setVersion(clean);
        if (!verRes.ok) return { ok: false, message: verRes.message || 'Could not set the version.' };
        zynkosSiteRelease = info;
        try { localStorage.setItem(ZYNKOS_RELEASE_PENDING_KEY, JSON.stringify(info)); } catch (_) {}
        try { if (typeof showUpdateBanner === 'function') showUpdateBanner(info); } catch (_) {}
        if (o.logEntry !== false) {
            try { await this.addEntry({ title: title, text: notes || title, version: clean, icon: o.icon || 'fi-rr-rocket' }); } catch (_) {}
        }
        try { if (typeof sendSiteReleaseBroadcast === 'function') sendSiteReleaseBroadcast(info); } catch (_) {}
        return { ok: true, release: info };
    }
};

function handleReleaseState(info) {
    if (!info || !info.id) return;
    let seen = '';
    try { seen = localStorage.getItem(ZYNKOS_RELEASE_SEEN_KEY) || ''; } catch (_) {}
    if (!seen) {
        try { localStorage.setItem(ZYNKOS_RELEASE_SEEN_KEY, info.id); } catch (_) {}
        return;
    }
    if (seen !== info.id) {
        try { localStorage.setItem(ZYNKOS_RELEASE_PENDING_KEY, JSON.stringify(info)); } catch (_) {}
        showUpdateBanner(info);
    }
}

function handleSiteReleaseBroadcast(payload) {
    const info = payload && typeof payload === 'object' ? payload : null;
    if (!info || !info.id) return;
    if (currentUser && info.by && currentUser.id === info.by) return;
    zynkosSiteRelease = info;
    let seen = '';
    try { seen = localStorage.getItem(ZYNKOS_RELEASE_SEEN_KEY) || ''; } catch (_) {}
    if (seen === info.id) return;
    try { localStorage.setItem(ZYNKOS_RELEASE_PENDING_KEY, JSON.stringify(info)); } catch (_) {}
    showUpdateBanner(info);
}
window.handleSiteReleaseBroadcast = handleSiteReleaseBroadcast;
window.handleReleaseState = handleReleaseState;

function showUpdateBanner(info) {
    const d = info || {};
    try {
        if (typeof triggerNotification === 'function') triggerNotification('Update Available', `ZynkOS ${d.version || ''} is ready. Tap Refresh to Update.`, 'settings', true);
    } catch (_) {}
    let bar = document.getElementById('zynkos-update-banner');
    if (!bar) {
        bar = document.createElement('div');
        bar.id = 'zynkos-update-banner';
        bar.className = 'update-banner';
        document.body.appendChild(bar);
    }
    bar.innerHTML = `<div class="update-banner-ico"><i class="fi fi-rr-rocket"></i></div>
        <div class="update-banner-text"><b>ZynkOS ${escapeHtml(d.version || zynkosCurrentVersion)} is ready</b><span>${escapeHtml(d.title || 'A new update is live.')}</span></div>
        <button class="ios-btn update-banner-btn" onclick="applySiteRelease()">Refresh to Update</button>`;
    bar.classList.remove('hidden');
}
window.showUpdateBanner = showUpdateBanner;

async function applySiteRelease() {
    playUiTap();
    let pending = null;
    try { pending = JSON.parse(localStorage.getItem(ZYNKOS_RELEASE_PENDING_KEY) || 'null'); } catch (_) {}
    if (!pending || !pending.id) pending = zynkosSiteRelease;
    if (pending && pending.id) { try { localStorage.setItem(ZYNKOS_RELEASE_SEEN_KEY, pending.id); } catch (_) {} }
    try { localStorage.removeItem(ZYNKOS_RELEASE_PENDING_KEY); } catch (_) {}
    try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            await new Promise((resolve) => {
                let done = false;
                const finish = () => { if (done) return; done = true; resolve(); };
                const timer = setTimeout(finish, 2200);
                try {
                    const ch = new MessageChannel();
                    ch.port1.onmessage = () => { clearTimeout(timer); finish(); };
                    navigator.serviceWorker.controller.postMessage({ type: 'zynkos-apply-release', version: pending ? pending.version : zynkosCurrentVersion }, [ch.port2]);
                } catch (_) { clearTimeout(timer); finish(); }
            });
        }
    } catch (_) {}
    try { sessionStorage.setItem('zynkos_just_updated', String(Date.now())); } catch (_) {}
    window.location.reload();
}
window.applySiteRelease = applySiteRelease;

async function renderCreditsPage(force) {
    const root = document.getElementById('credits-root');
    if (!root) return;
    if (!force && root.dataset.loaded === '1') return;
    root.dataset.loaded = '1';
    root.innerHTML = '<div class="mini-note">Loading credits...</div>';
    let rows = [];
    try {
        if (typeof sbClient !== 'undefined' && sbClient) {
            const { data, error } = await sbClient.from('site_credits').select('id, name, role_text, description, image_url, profile_user_id, profile_username, sort_order').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
            if (!error && Array.isArray(data)) rows = data;
        }
    } catch (_) {}
    if (!rows.length) {
        rows = [
            { name: 'KingstenVibes', role_text: 'Founder & Main Developer', description: 'Built most of the apps, the panels, the browser, and messages and calls. Runs ZynkOS.' },
            { name: 'quazyyyyyx', role_text: 'Official Game Developer', description: 'Built FPS and helped with the arcade.' },
            { name: 'AlexMercer12', role_text: 'Main Developer', description: 'Built the Dynamic Island, notifications, camera zoom and the store design.' },
            { name: 'entraptadoeztechnology', role_text: 'Helper', description: 'The best helper anyone could ask for.' }
        ];
    }
    const cards = rows.map(c => {
        const initial = String(c.name || '?').trim().charAt(0).toUpperCase() || '?';
        const name = escapeHtml(c.name || 'Team Member');
        const role = escapeHtml(c.role_text || 'Contributor');
        const desc = escapeHtml(c.description || '');
        const img = c.image_url ? `<img class="credit-img" src="${escapeHtml(c.image_url)}" alt="${name}">` : `<div class="credit-img credit-img-fallback">${escapeHtml(initial)}</div>`;
        const linked = c.profile_user_id ? `<button class="ios-btn secondary credit-profile-btn" onclick="closeApp(); openUserProfile('${escapeHtml(String(c.profile_user_id))}')"><i class="fi fi-rr-user"></i> View @${escapeHtml(c.profile_username || 'profile')}</button>` : '';
        return `<div class="credit-card">${img}<div class="credit-body"><div class="credit-name">${name}</div><div class="credit-role">${role}</div><div class="credit-desc">${desc}</div>${linked}</div></div>`;
    }).join('');
    root.innerHTML = `<div class="credits-hero"><div class="shop-hero-kicker">THANK YOU</div><div class="credits-title">The people behind ZynkOS</div><p class="credits-sub">ZynkOS is a small team project. These people make it happen.</p></div>
        <div class="credits-list">${cards}</div>
        <div class="shop-foot-note">Made with care by the ZynkOS team.</div>`;
}
window.renderCreditsPage = renderCreditsPage;

let osDialogResolve = null;
function uiDialogOpen(opts) {
    return new Promise((resolve) => {
        const modal = document.getElementById('ui-dialog');
        if (!modal) { resolve(null); return; }
        osDialogResolve = resolve;
        const title = document.getElementById('ui-dialog-title');
        const msg = document.getElementById('ui-dialog-msg');
        const input = document.getElementById('ui-dialog-input');
        const ok = document.getElementById('ui-dialog-ok');
        const cancel = document.getElementById('ui-dialog-cancel');
        title.textContent = opts.title || 'Confirm';
        msg.textContent = opts.message || '';
        ok.textContent = opts.okText || 'OK';
        ok.className = 'ios-btn' + (opts.danger ? ' danger' : '');
        cancel.textContent = opts.cancelText || 'Cancel';
        if (opts.prompt) {
            input.type = opts.password ? 'password' : 'text';
            input.autocomplete = opts.password ? 'current-password' : 'off';
            input.classList.remove('hidden');
            input.value = opts.value || '';
            input.placeholder = opts.placeholder || '';
        } else {
            input.type = 'text';
            input.autocomplete = 'off';
            input.classList.add('hidden');
            input.value = '';
        }
        modal.classList.remove('hidden');
        if (opts.prompt) setTimeout(() => { try { input.focus(); input.select(); } catch (_) {} }, 60);
    });
}
function uiDialogClose(result) {
    const modal = document.getElementById('ui-dialog');
    if (modal) modal.classList.add('hidden');
    const r = osDialogResolve;
    osDialogResolve = null;
    if (r) r(result);
}
function uiDialogOk() {
    const modal = document.getElementById('ui-dialog');
    if (!modal) return;
    playUiTap();
    const input = document.getElementById('ui-dialog-input');
    uiDialogClose(input && !input.classList.contains('hidden') ? input.value : true);
}
function uiDialogCancel() {
    playUiTap();
    uiDialogClose(null);
}
function uiConfirm(opts) {
    const o = typeof opts === 'string' ? { message: opts } : (opts || {});
    return uiDialogOpen(Object.assign({}, o, { prompt: false })).then(v => Boolean(v));
}
function uiPrompt(opts) {
    const o = typeof opts === 'string' ? { message: opts } : (opts || {});
    return uiDialogOpen(Object.assign({}, o, { prompt: true })).then(v => (v === true ? '' : v));
}
function uiAlert(opts) {
    return uiDialogOpen(Object.assign({}, typeof opts === 'string' ? { message: opts } : opts, { prompt: false, cancelText: 'Close' })).then(() => true);
}

const OS_NOTIF_CATS = [
    { key: 'messages', label: 'Messages', desc: 'DMs, channels and group chats', icon: 'fi-rr-comment', grad: 'msg-grad' },
    { key: 'mail', label: 'ZynkMail', desc: 'New mail in your inbox', icon: 'fi-rr-envelope', grad: 'mail-grad' },
    { key: 'phone', label: 'Calls', desc: 'Incoming and missed calls', icon: 'fi-rr-phone-call', grad: 'phone-grad' },
    { key: 'arcade', label: 'Arcade & Games', desc: 'Game reports and arcade alerts', icon: 'fi-rr-gamepad', grad: 'arcade-grad' },
    { key: 'profile', label: 'ZynkID & Cosmetics', desc: 'Quests, shop, levels and profile', icon: 'fi-rr-star', grad: 'cosmetics-grad' },
    { key: 'settings', label: 'System, Files & Storage', desc: 'Battery, network, security, zCloud and Files', icon: 'fi-rr-settings', grad: 'settings-grad' },
    { key: 'admin', label: 'Staff & Admin', desc: 'Staff Desk, Admin Panel and reports', icon: 'fi-rr-shield', grad: 'admin-grad' },
    { key: 'beta', label: 'Beta Lab', desc: 'Beta feedback updates', icon: 'fi-rr-test-tube', grad: 'beta-grad' }
];
let osNotifPrefs = {};
try { osNotifPrefs = JSON.parse(localStorage.getItem('zynkos_notif_prefs') || '{}') || {}; } catch (_) { osNotifPrefs = {}; }
function isNotifAllowed(targetApp) {
    const key = targetApp === 'reports' ? 'admin' : targetApp;
    return osNotifPrefs[key] !== false;
}
function toggleNotifPref(key) {
    playUiTap();
    osNotifPrefs[key] = osNotifPrefs[key] === false;
    try { localStorage.setItem('zynkos_notif_prefs', JSON.stringify(osNotifPrefs)); } catch (_) {}
    renderNotifSettings();
}
function deviceNotifStatus() {
    if (!('Notification' in window)) return { supported: false, perm: 'unsupported', on: false };
    const perm = Notification.permission;
    const on = perm === 'granted' && getPref('deviceNotifs');
    return { supported: true, perm: perm, on: on };
}
function renderNotifSettings() {
    const box = document.getElementById('notif-prefs-list');
    if (!box) return;
    const dn = deviceNotifStatus();
    const dnNote = !dn.supported ? 'This browser does not support device notifications' : dn.perm === 'denied' ? 'Blocked in your browser site settings' : dn.on ? 'On. Pings, replies and calls alert your device' : 'Tap to allow device alerts like a ping';
    const dnRow = `<button class="list-row" onclick="toggleDeviceNotifs()">
        <span class="row-left"><span class="set-icon red" style="width:30px;height:30px;border-radius:8px;"><i class="fi fi-rr-bell" style="color:#fff;font-size:14px;"></i></span><span><b style="font-weight:600;">Device Notifications</b><br><span class="mini-note">${dnNote}</span></span></span>
        ${dn.supported ? `<span class="toggle-pill ${dn.on ? 'on' : ''}"></span>` : '<span class="mini-note">N/A</span>'}
    </button>`;
    box.innerHTML = dnRow + OS_NOTIF_CATS.map(c => `<button class="list-row" onclick="toggleNotifPref('${c.key}')">
        <span class="row-left"><span class="set-icon ${c.grad}" style="width:30px;height:30px;border-radius:8px;"><i class="fi ${c.icon}" style="color:#fff;font-size:14px;"></i></span><span><b style="font-weight:600;">${c.label}</b><br><span class="mini-note">${c.desc}</span></span></span>
        <span class="toggle-pill ${isNotifAllowed(c.key) ? 'on' : ''}"></span>
    </button>`).join('');
}

function renderLockNotifs() {
    const box = document.getElementById('ls-notifs');
    if (!box) return;
    const list = (typeof notifHistory !== 'undefined' ? notifHistory : []).slice(0, 4);
    if (!list.length) { box.innerHTML = ''; return; }
    const grad = (app) => app === 'mail' ? 'mail-grad' : app === 'phone' ? 'phone-grad' : app === 'arcade' ? 'arcade-grad' : app === 'profile' ? 'cosmetics-grad' : app === 'settings' ? 'settings-grad' : 'msg-grad';
    const ico = (app) => app === 'mail' ? 'fi-rr-envelope' : app === 'phone' ? 'fi-rr-phone-call' : app === 'arcade' ? 'fi-rr-gamepad' : app === 'profile' ? 'fi-rr-star' : app === 'settings' ? 'fi-rr-settings' : 'fi-rr-comment';
    box.innerHTML = list.map(n => `<div class="ls-notif" onclick="unlockFromNotif('${escapeHtml(n.app || 'messages')}')">
        <div class="ls-notif-icon ${grad(n.app)}"><i class="fi ${ico(n.app)}"></i></div>
        <div class="ls-notif-body"><b>${escapeHtml(n.title || 'ZynkOS')}</b><span>${escapeHtml(n.body || '')}</span><small>${escapeHtml(new Date(n.time || Date.now()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}</small></div>
    </div>`).join('');
}
function unlockFromNotif(app) {
    if (typeof savedPasscode !== 'undefined' && savedPasscode) return;
    playUiTap();
    const lock = document.getElementById('lock-screen');
    if (lock) {
        lock.classList.add('unlocked');
        setTimeout(() => lock.classList.add('hidden'), 320);
    }
    sessionStorage.setItem('zynkos_unlocked', '1');
    setTimeout(() => { openApp(app || 'messages'); }, 300);
}

const OS_STORAGE_TIERS = [
    { gb: 20, price: 0, label: '20 GB', note: 'Starter plan' },
    { gb: 50, price: 15000, label: '50 GB', note: 'More photos and files' },
    { gb: 100, price: 40000, label: '100 GB', note: 'For heavy users' },
    { gb: 250, price: 120000, label: '250 GB', note: 'Creator size' },
    { gb: 500, price: 300000, label: '500 GB', note: 'Half a terabyte' },
    { gb: 1024, price: 750000, label: '1 TB', note: 'One terabyte' },
    { gb: 2048, price: 1500000, label: '2 TB', note: 'Two terabytes' },
    { gb: 3072, price: 2200000, label: '3 TB', note: 'Power user plan' },
    { gb: 5120, price: 3500000, label: '5 TB', note: 'Studio plan' },
    { gb: 10240, price: 6000000, label: '10 TB', note: 'Mega plan' }
];

function formatStorageSize(gb) {
    const n = Math.max(0, Number(gb) || 0);
    if (n >= 1024) {
        const tb = n / 1024;
        const txt = Math.abs(tb - Math.round(tb)) < 0.01 ? String(Math.round(tb)) : tb.toFixed(tb < 10 ? 1 : 0);
        return txt.replace(/\.0$/, '') + ' TB';
    }
    return Math.round(n) + ' GB';
}
window.formatStorageSize = formatStorageSize;

function getStorageLimitGB() {
    const fromUser = (typeof currentUser !== 'undefined' && currentUser && currentUser.storage_gb) ? Number(currentUser.storage_gb) : 0;
    const fromLocal = Number(localStorage.getItem('zynkos_storage_gb') || 0);
    return Math.max(20, Math.floor(fromUser || fromLocal || 20));
}
const FILES_SYNC_KEY = 'zynkos_files_sync_at';
let filesCloudPullBusy = false;
let filesCloudPushTimer = null;
let filesCloudApplying = false;
function readFilesStore() {
    try {
        const s = JSON.parse(localStorage.getItem('zynkos_files_v1') || '{"folders":[],"files":[]}') || { folders: [], files: [] };
        if (!Array.isArray(s.folders)) s.folders = [];
        if (!Array.isArray(s.files)) s.files = [];
        return s;
    } catch (_) { return { folders: [], files: [] }; }
}
function writeFilesStore(store) {
    const clean = { folders: Array.isArray(store.folders) ? store.folders : [], files: Array.isArray(store.files) ? store.files : [] };
    localStorage.setItem('zynkos_files_v1', JSON.stringify(clean));
    if (filesCloudApplying) return;
    try { localStorage.setItem(FILES_SYNC_KEY, String(Date.now())); } catch (_) {}
    scheduleFilesCloudPush();
}
function filesCanSync() {
    return typeof currentUser !== 'undefined' && currentUser && currentUser.id && typeof sbClient !== 'undefined' && sbClient && (typeof zynkCloudConnected === 'undefined' || zynkCloudConnected);
}
function filesLocalSyncAt() { return Number(localStorage.getItem(FILES_SYNC_KEY) || 0) || 0; }
function scheduleFilesCloudPush() {
    if (!filesCanSync()) return;
    clearTimeout(filesCloudPushTimer);
    filesCloudPushTimer = setTimeout(function() { pushFilesToCloud(); }, 900);
}
async function pushFilesToCloud() {
    if (!filesCanSync()) return false;
    const store = readFilesStore();
    const nowMs = Date.now();
    try {
        const { error } = await sbClient.from('zcloud_stores').upsert({ user_id: currentUser.id, data: store, updated_at: new Date(nowMs).toISOString() });
        if (error) return false;
        try { localStorage.setItem(FILES_SYNC_KEY, String(nowMs)); } catch (_) {}
        return true;
    } catch (_) { return false; }
}
async function pullFilesFromCloud() {
    if (!filesCanSync() || filesCloudPullBusy) return false;
    filesCloudPullBusy = true;
    try {
        const { data, error } = await sbClient.from('zcloud_stores').select('data, updated_at').eq('user_id', currentUser.id).maybeSingle();
        if (error) return false;
        if (!data || !data.data) {
            const local = readFilesStore();
            if (local.files.length || local.folders.length) await pushFilesToCloud();
            return true;
        }
        const cloudAt = new Date(data.updated_at || 0).getTime() || 0;
        const localAt = filesLocalSyncAt();
        const local = readFilesStore();
        const localEmpty = !local.files.length && !local.folders.length;
        if (localAt > cloudAt && !localEmpty) {
            await pushFilesToCloud();
            return true;
        }
        if (cloudAt !== localAt || localEmpty) {
            const cloud = data.data || {};
            const clean = { folders: Array.isArray(cloud.folders) ? cloud.folders : [], files: Array.isArray(cloud.files) ? cloud.files : [] };
            filesCloudApplying = true;
            try {
                localStorage.setItem('zynkos_files_v1', JSON.stringify(clean));
                localStorage.setItem(FILES_SYNC_KEY, String(cloudAt));
            } catch (_) {
                filesCloudApplying = false;
                return false;
            }
            filesCloudApplying = false;
            renderStorageSettings();
            renderStorageSummary();
            const filesWin = document.getElementById('app-files');
            if (filesWin && !filesWin.classList.contains('hidden')) renderFilesList();
            renderFilesApp();
        }
        return true;
    } catch (_) { return false; } finally { filesCloudPullBusy = false; }
}
async function syncZCloudNow(showToast) {
    if (showToast) playUiTap();
    if (!filesCanSync()) {
        if (showToast) triggerNotification('zCloud', 'Sign in and turn on ZynkOS Cloud Sync to sync files.', 'settings');
        return false;
    }
    const ok = await pullFilesFromCloud();
    if (showToast) triggerNotification('zCloud', ok ? 'zCloud Drive is in sync.' : 'Could not sync zCloud. Run the latest supabase-setup.sql in Supabase, then try again.', 'settings');
    return ok;
}
window.syncZCloudNow = syncZCloudNow;
window.pullFilesFromCloud = pullFilesFromCloud;
if (typeof window !== 'undefined') {
    window.addEventListener('focus', function() { if (filesCanSync()) pullFilesFromCloud(); });
    document.addEventListener('visibilitychange', function() { if (!document.hidden && filesCanSync()) pullFilesFromCloud(); });
}
function bytesOfString(s) { return new Blob([String(s || '')]).size; }
function bytesOfDataUrl(d) {
    const str = String(d || '');
    const i = str.indexOf(',');
    return i < 0 ? 0 : Math.round((str.length - i - 1) * 0.75);
}
function osFormatSize(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b >= osGB) return (b / osGB).toFixed(2) + ' GB';
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + ' MB';
    if (b >= 1024) return Math.round(b / 1024) + ' KB';
    return Math.round(b) + ' B';
}
function osFormatGB(bytes) { return (Math.max(0, Number(bytes) || 0) / osGB).toFixed(2) + ' GB'; }
function getPhotosList() {
    try { return JSON.parse(localStorage.getItem('zynkos_photos') || '[]') || []; } catch (_) { return []; }
}
function appStorageBytes(id) {
    let h = 0;
    const s = String(id || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
    return Math.round((0.18 + (h % 1200) / 1000) * osGB);
}
function computeStorageUsage() {
    const apps = typeof installedAppIds === 'function' ? installedAppIds() : [];
    const appBytes = apps.reduce((sum, id) => sum + appStorageBytes(id), 0);
    const photos = getPhotosList();
    const photoBytes = photos.reduce((sum, p) => sum + bytesOfDataUrl(p), 0);
    const store = readFilesStore();
    const fileBytes = store.files.reduce((sum, f) => sum + (Number(f.size) || bytesOfDataUrl(f.data) || 0), 0);
    let notesBytes = 0;
    try { notesBytes = bytesOfString(localStorage.getItem('zynkos_notes') || '') + 28 * 1024 * 1024; } catch (_) {}
    const cats = [
        { key: 'apps', name: 'Apps', color: '#0a84ff', bytes: appBytes, icon: 'fi-rr-apps', detail: `${apps.length} apps` },
        { key: 'photos', name: 'Photos', color: '#ff9f0a', bytes: photoBytes, icon: 'fi-rr-picture', detail: `${photos.length} photos` },
        { key: 'files', name: 'Files', color: '#30d158', bytes: fileBytes, icon: 'fi-rr-folder', detail: `${store.files.length} files • ${store.folders.length} folders` },
        { key: 'other', name: 'Notes & Other', color: '#8e8e93', bytes: notesBytes, icon: 'fi-rr-note', detail: 'Notes, settings and cache' }
    ];
    const totalBytes = cats.reduce((s, c) => s + c.bytes, 0);
    return { totalBytes, cats, limitBytes: getStorageLimitGB() * osGB };
}
function hasStorageRoom(extraBytes) {
    const u = computeStorageUsage();
    if (u.totalBytes + (Number(extraBytes) || 0) > u.limitBytes) {
        triggerNotification('zCloud', 'Storage is full. Free space or upgrade in Settings > zCloud.', 'settings');
        return false;
    }
    return true;
}
function renderStorageSummary() {
    const sum = document.getElementById('set-storage-summary');
    if (!sum) return;
    const u = computeStorageUsage();
    sum.textContent = `${(u.totalBytes / osGB).toFixed(1)} / ${formatStorageSize(getStorageLimitGB())}`;
}
function renderStorageSettings() {
    const root = document.getElementById('storage-root');
    if (!root) return;
    renderStorageSummary();
    const u = computeStorageUsage();
    const pct = Math.min(100, Math.round((u.totalBytes / u.limitBytes) * 100));
    const apps = typeof installedAppIds === 'function' ? installedAppIds() : [];
    const appList = apps.map(id => {
        const m = appMetaMap[id];
        if (!m) return '';
        const size = appStorageBytes(id);
        return `<div class="storage-row"><span class="storage-row-ico ${m.grad}" style="border-radius:9px;"><svg viewBox="0 0 24 24" fill="white" width="18" height="18">${m.svg}</svg></span><span class="storage-row-text"><b>${escapeHtml(m.name)}</b><small>${isRequiredApp(id) ? 'Required by ZynkOS' : 'App data and zCloud backup'}</small></span><span class="storage-row-val">${osFormatSize(size)}</span></div>`;
    }).join('');
    const curGB = getStorageLimitGB();
    const tiers = OS_STORAGE_TIERS.map(t => {
        const cur = t.gb === curGB;
        const can = !cur && (typeof currentUser !== 'undefined' && currentUser ? (currentUser.z_credits || 0) >= t.price : false);
        let action = '';
        if (cur) action = '<button class="ios-btn secondary" disabled>Current</button>';
        else if (t.price) action = `<button class="ios-btn" ${can ? '' : 'disabled'} onclick="buyStorageTier(${t.gb})">${can ? 'Buy' : 'Not enough Z'}</button>`;
        return `<div class="tier-card ${cur ? 'current' : ''}"><b>${t.label}</b><small>${cur ? 'Current plan' : t.note}</small>${t.price ? `<span class="shop-price">${t.price.toLocaleString()} Z</span>` : '<span class="owned-tag">FREE</span>'}${action}</div>`;
    }).join('');
    root.innerHTML = `
        <div class="storage-hero">
            <div class="storage-hero-top"><div><div class="dim-text" style="font-size:11px;font-weight:700;letter-spacing:.6px;">ZCLOUD STORAGE</div><b>${osFormatGB(u.totalBytes)}</b><span> of ${formatStorageSize(curGB)} used</span></div><span class="zynk-mail-pill"><i class="fi fi-rr-cloud"></i> ${pct}%</span></div>
            <div class="storage-bar">${u.cats.map(c => `<div class="storage-seg" style="width:${Math.max(2, Math.min(100, (c.bytes / u.limitBytes) * 100))}%;background:${c.color};"></div>`).join('')}</div>
            <div class="storage-legend">${u.cats.map(c => `<span><i class="storage-dot" style="background:${c.color};"></i>${escapeHtml(c.name)} ${osFormatSize(c.bytes)}</span>`).join('')}</div>
        </div>
        <div class="mini-note" style="margin:0 4px 12px;text-align:left;">Every ZynkOS account starts with 20 GB in zCloud. Photos, saved files, apps and backups use space. Upgrades cost Z-credits.</div>
        <div class="settings-group-title">USED BY CATEGORY</div>
        <div class="glass-list">${u.cats.map(c => `<div class="storage-row"><span class="storage-row-ico" style="background:${c.color};"><i class="fi ${c.icon}"></i></span><span class="storage-row-text"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.detail)}</small></span><span class="storage-row-val">${osFormatSize(c.bytes)}</span></div>`).join('')}</div>
        <div class="settings-group-title">UPGRADE STORAGE</div>
        <div class="tier-grid">${tiers}</div>
        <div class="mini-note" style="margin:10px 4px;text-align:left;">Plan prices are one-time Z-credit payments. ${typeof currentUser !== 'undefined' && currentUser ? `You have ${(currentUser.z_credits || 0).toLocaleString()} Z.` : 'Sign in with ZynkOS ID to buy a plan.'}</div>
        <div class="settings-group-title">APPS ON THIS DEVICE</div>
        <div class="glass-list">${appList || '<div class="list-row dim"><span>No apps installed</span></div>'}</div>
        <div class="mini-note" style="margin:0 4px 10px;text-align:left;">To free space, long-press an app on the home screen and delete it, or clear Photos. Deleted apps can be reinstalled from the App Store.</div>`;
}

async function buyStorageTier(gb) {
    if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
        triggerNotification('zCloud', 'Sign in to ZynkOS ID to upgrade storage', 'settings');
        return;
    }
    const tier = OS_STORAGE_TIERS.find(t => t.gb === Number(gb));
    if (!tier) return;
    const cur = getStorageLimitGB();
    if (tier.gb <= cur) { triggerNotification('zCloud', `You already have ${formatStorageSize(cur)} or more`, 'settings'); return; }
    if ((currentUser.z_credits || 0) < tier.price) { triggerNotification('zCloud', `You need ${tier.price.toLocaleString()} Z-credits for ${tier.label}`, 'settings'); return; }
    const ok = await uiConfirm({ title: 'Upgrade zCloud', message: `Spend ${tier.price.toLocaleString()} Z-credits to raise your storage from ${formatStorageSize(cur)} to ${tier.label}?`, okText: 'Buy ' + tier.label });
    if (!ok) return;
    playUiTap();
    let saved = false;
    try {
        const rpc = await sbClient.rpc('buy_storage', { p_gb: tier.gb, p_cost: tier.price });
        if (!rpc.error) {
            saved = true;
            if (rpc.data && rpc.data.z_credits != null) currentUser.z_credits = Number(rpc.data.z_credits);
        }
    } catch (_) {}
    if (!saved) {
        currentUser.z_credits = Math.max(0, (currentUser.z_credits || 0) - tier.price);
        const upd = await sbClient.from('profiles').update({ storage_gb: tier.gb }).eq('id', currentUser.id);
        if (upd.error) {
            currentUser.z_credits = Math.max(0, (currentUser.z_credits || 0) + tier.price);
            triggerNotification('zCloud', 'Could not save the upgrade. Run the latest SQL patch first.', 'settings');
            return;
        }
        if (typeof persistProfile === 'function') persistProfile();
    }
    currentUser.storage_gb = tier.gb;
    try { localStorage.setItem('zynkos_storage_gb', String(tier.gb)); } catch (_) {}
    triggerNotification('zCloud', `Storage upgraded to ${tier.label}!`, 'settings');
    if (typeof updateBalanceLabels === 'function') updateBalanceLabels();
    renderStorageSettings();
    if (typeof renderProfileAppIfOpen === 'function') renderProfileAppIfOpen();
}

let osFilesLoc = 'zcloud';
let osFilesFolder = null;
let osFilesQuery = '';

function filesSetSearch(q) { osFilesQuery = q || ''; renderFilesList(); }
function filesOpenLoc(loc) {
    playUiTap();
    osFilesLoc = loc;
    osFilesFolder = null;
    renderFilesApp();
}
function filesOpenFolder(id) {
    playUiTap();
    osFilesFolder = id;
    osFilesLoc = 'zcloud';
    renderFilesApp();
}
function filesCrumbRoot() {
    playUiTap();
    osFilesFolder = null;
    renderFilesApp();
}

function renderFilesApp() {
    if (!document.getElementById('files-list')) return;
    if (typeof filesCanSync === 'function' && filesCanSync()) pullFilesFromCloud();
    const locs = document.getElementById('files-locations');
    if (locs) {
        const locDefs = [
            ['zcloud', 'zCloud Drive', 'fi-rr-cloud'],
            ['recents', 'Recents', 'fi-rr-clock'],
            ['photos', 'Photos', 'fi-rr-picture'],
            ['apps', 'Apps', 'fi-rr-cube']
        ];
        locs.innerHTML = locDefs.map(l => `<button class="file-loc ${osFilesLoc === l[0] ? 'active' : ''}" onclick="filesOpenLoc('${l[0]}')"><i class="fi ${l[2]}"></i> ${l[1]}</button>`).join('');
    }
    renderFilesList();
}

function renderFilesList() {
    const host = document.getElementById('files-list');
    if (!host) return;
    const crumbs = document.getElementById('files-crumbs');
    const q = osFilesQuery.trim().toLowerCase();
    const match = (name) => !q || String(name || '').toLowerCase().includes(q);
    const store = readFilesStore();
    let html = '';
    if (osFilesLoc === 'photos') {
        if (crumbs) crumbs.innerHTML = '<span>Photos</span>';
        const photos = getPhotosList();
        const rows = photos.map((p, i) => ({ p, i })).filter(x => match('Photo ' + (x.i + 1))).map(({ p, i }) => `<div class="file-row">
            <img class="file-thumb" src="${p}" alt="Photo ${i + 1}">
            <div class="file-info"><b>Photo ${i + 1}</b><small>Image • ${osFormatSize(bytesOfDataUrl(p))}</small></div>
            <div class="file-actions">
                <button class="file-act" title="Open" onclick="filesPreviewPhoto(${i})"><i class="fi fi-rr-eye"></i></button>
                <button class="file-act" title="Download" onclick="filesDownloadPhoto(${i})"><i class="fi fi-rr-download"></i></button>
                <button class="file-act" title="Delete" onclick="filesDeletePhoto(${i})"><i class="fi fi-rr-trash"></i></button>
            </div>
        </div>`).join('');
        host.innerHTML = rows || '<div class="file-empty">No photos yet. Take a photo in Camera or save a drawing from Sketchpad.</div>';
        return;
    }
    if (osFilesLoc === 'recents') {
        if (crumbs) crumbs.innerHTML = '<span>Recents</span>';
        const files = store.files.slice().filter(f => f.kind !== 'app' || !f.appId || isAppAllowed(f.appId)).sort((a, b) => (b.date || 0) - (a.date || 0)).filter(f => match(f.name));
        host.innerHTML = files.map(fileRowHtml).join('') || '<div class="file-empty">No recent files. Save an image or an app and it shows here.</div>';
        return;
    }
    if (osFilesLoc === 'apps') {
        if (crumbs) crumbs.innerHTML = '<span>Apps</span>';
        const files = store.files.filter(f => f.kind === 'app' && (!f.appId || isAppAllowed(f.appId)) && match(f.name));
        host.innerHTML = files.map(fileRowHtml).join('') || '<div class="file-empty">No saved apps. In the App Store, tap the folder button next to an app to save it to Files.</div>';
        return;
    }
    const folders = store.folders || [];
    const curFolder = osFilesFolder ? folders.find(f => f.id === osFilesFolder) : null;
    if (osFilesFolder && !curFolder) osFilesFolder = null;
    if (crumbs) {
        crumbs.innerHTML = curFolder
            ? `<button onclick="filesCrumbRoot()"><i class="fi fi-rr-cloud"></i> zCloud Drive</button><span>/</span><span>${escapeHtml(curFolder.name)}</span>`
            : '<span><i class="fi fi-rr-cloud"></i> zCloud Drive</span>';
    }
    const childFolders = curFolder ? folders.filter(f => f.parent === curFolder.id) : folders.filter(f => !f.parent);
    const childFiles = curFolder ? store.files.filter(f => f.folder === curFolder.id) : store.files.filter(f => !f.folder);
    const folderRows = childFolders.filter(f => match(f.name)).map(f => `<div class="file-row folder" onclick="filesOpenFolder('${escapeHtml(f.id)}')">
        <span class="file-icon folder-ico"><i class="fi fi-rr-folder"></i></span>
        <div class="file-info"><b>${escapeHtml(f.name)}</b><small>Folder • ${new Date(f.date || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric' })}</small></div>
        <div class="file-actions"><button class="file-act" title="Delete folder" onclick="event.stopPropagation(); filesDeleteFolder('${escapeHtml(f.id)}')"><i class="fi fi-rr-trash"></i></button></div>
    </div>`).join('');
    const fileRows = childFiles.filter(f => match(f.name)).map(fileRowHtml).join('');
    host.innerHTML = (folderRows + fileRows) || `<div class="file-empty">${q ? 'Nothing matches your search.' : 'This folder is empty. Tap Upload, or save a photo, drawing or app to Files.'}</div>`;
}

function fileRowHtml(f) {
    const when = new Date(f.date || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric' });
    const thumb = f.kind === 'image' && f.data
        ? `<img class="file-thumb" src="${escapeHtml(f.data)}" alt="">`
        : f.kind === 'app'
            ? `<span class="file-icon app-ico"><i class="fi fi-rr-cube"></i></span>`
            : `<span class="file-icon"><i class="fi fi-rr-document"></i></span>`;
    const kindLabel = f.kind === 'app' ? 'App package' : f.kind === 'image' ? 'Image' : 'File';
    return `<div class="file-row">
        ${thumb}
        <div class="file-info"><b>${escapeHtml(f.name)}</b><small>${kindLabel} • ${osFormatSize(Number(f.size) || bytesOfDataUrl(f.data))} • ${escapeHtml(when)}</small></div>
        <div class="file-actions">
            ${f.kind === 'image' && f.data ? `<button class="file-act" title="Open" onclick="filesPreview('${escapeHtml(f.id)}')"><i class="fi fi-rr-eye"></i></button>` : ''}
            <button class="file-act" title="Download" onclick="filesDownload('${escapeHtml(f.id)}')"><i class="fi fi-rr-download"></i></button>
            <button class="file-act" title="Delete" onclick="filesDelete('${escapeHtml(f.id)}')"><i class="fi fi-rr-trash"></i></button>
        </div>
    </div>`;
}

async function filesNewFolder() {
    if (!document.getElementById('files-list')) return;
    const name = await uiPrompt({ title: 'New Folder', message: 'Where should this folder go? It is created in the folder you see now.', placeholder: 'Folder name', okText: 'Create' });
    if (name == null) return;
    const clean = String(name).trim().slice(0, 40);
    if (!clean) { triggerNotification('Files', 'Type a folder name first', 'settings'); return; }
    playUiTap();
    const store = readFilesStore();
    store.folders = store.folders || [];
    store.folders.push({ id: 'd' + Date.now() + Math.floor(Math.random() * 1000), name: clean, parent: osFilesLoc === 'zcloud' ? osFilesFolder : null, date: Date.now() });
    writeFilesStore(store);
    filesOpenLoc('zcloud');
    osFilesFolder = store.folders[store.folders.length - 1].parent || null;
    renderFilesApp();
    triggerNotification('Files', `Folder "${clean}" created`, 'settings');
}

function filesUpload() {
    const input = document.getElementById('files-upload-input');
    if (input) { input.value = ''; input.click(); }
}

function filesHandleUpload(e) {
    const file = e.target && e.target.files ? e.target.files[0] : null;
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
        triggerNotification('Files', 'File is too large. Pick a file under 3 MB.', 'settings');
        return;
    }
    if (!hasStorageRoom(file.size)) return;
    const reader = new FileReader();
    reader.onload = () => {
        const store = readFilesStore();
        store.files = store.files || [];
        store.files.unshift({
            id: 'f' + Date.now() + Math.floor(Math.random() * 1000),
            name: file.name,
            folder: osFilesLoc === 'zcloud' ? osFilesFolder : null,
            kind: /^image\//.test(file.type) ? 'image' : 'file',
            data: reader.result,
            mime: file.type || 'application/octet-stream',
            size: file.size,
            date: Date.now()
        });
        try { writeFilesStore(store); } catch (_) { triggerNotification('Files', 'Not enough local space on this device', 'settings'); return; }
        osFilesLoc = 'zcloud';
        renderFilesApp();
        renderStorageSettings();
        renderStorageSummary();
        triggerNotification('Files', `${file.name} uploaded`, 'settings');
    };
    reader.readAsDataURL(file);
}

async function filesDelete(id) {
    const store = readFilesStore();
    const f = (store.files || []).find(x => x.id === id);
    if (!f) return;
    const ok = await uiConfirm({ title: 'Delete File', message: `Delete "${f.name}"? This cannot be undone.`, okText: 'Delete', danger: true });
    if (!ok) return;
    playUiTap();
    store.files = store.files.filter(x => x.id !== id);
    writeFilesStore(store);
    renderFilesApp();
    renderStorageSettings();
    renderStorageSummary();
}

async function filesDeleteFolder(id) {
    const store = readFilesStore();
    const folder = (store.folders || []).find(x => x.id === id);
    if (!folder) return;
    const ok = await uiConfirm({ title: 'Delete Folder', message: `Delete "${folder.name}" and the files inside it?`, okText: 'Delete', danger: true });
    if (!ok) return;
    playUiTap();
    const inside = (store.folders || []).filter(f => f.parent === id).map(f => f.id);
    store.folders = (store.folders || []).filter(f => f.id !== id && f.parent !== id);
    store.files = (store.files || []).filter(f => f.folder !== id && !inside.includes(f.folder));
    writeFilesStore(store);
    renderFilesApp();
    renderStorageSettings();
    renderStorageSummary();
}

function filesDownload(id) {
    const store = readFilesStore();
    const f = (store.files || []).find(x => x.id === id);
    if (!f) return;
    playUiTap();
    const a = document.createElement('a');
    if (f.kind === 'app') {
        const blob = new Blob([JSON.stringify({ name: f.name, appId: f.appId, savedAt: f.date, zynkos: ZYNKOS_VERSION }, null, 2)], { type: 'application/json' });
        a.href = URL.createObjectURL(blob);
        a.download = f.name.replace(/[^a-z0-9._-]+/gi, '_') + '.zynkapp.json';
        setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (_) {} }, 4000);
    } else {
        a.href = f.data;
        a.download = f.name || 'download';
    }
    document.body.appendChild(a);
    a.click();
    a.remove();
    triggerNotification('Files', `Downloading ${f.name}`, 'settings');
}

function filesDownloadPhoto(index) {
    const photos = getPhotosList();
    if (!photos[index]) return;
    playUiTap();
    const a = document.createElement('a');
    a.href = photos[index];
    a.download = `ZynkOS-Photo-${index + 1}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    triggerNotification('Files', `Downloading Photo ${index + 1}`, 'settings');
}

async function filesDeletePhoto(index) {
    const ok = await uiConfirm({ title: 'Delete Photo', message: 'Delete this photo from Photos and Files?', okText: 'Delete', danger: true });
    if (!ok) return;
    playUiTap();
    const photos = getPhotosList();
    photos.splice(index, 1);
    try { localStorage.setItem('zynkos_photos', JSON.stringify(photos)); } catch (_) {}
    renderFilesApp();
    renderStorageSettings();
    renderStorageSummary();
    if (typeof renderPhotosGallery === 'function') renderPhotosGallery();
}

function osFilePreview(dataUrl, title) {
    const old = document.getElementById('file-preview-overlay');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.className = 'file-preview';
    ov.id = 'file-preview-overlay';
    ov.innerHTML = `<div style="font-weight:700;font-size:15px;">${escapeHtml(title || 'Preview')}</div><img src="${dataUrl}" alt=""><button class="ios-btn secondary" onclick="document.getElementById('file-preview-overlay').remove()">Close</button>`;
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
}
function filesPreview(id) {
    const store = readFilesStore();
    const f = (store.files || []).find(x => x.id === id);
    if (!f || !f.data) return;
    playUiTap();
    osFilePreview(f.data, f.name);
}
function filesPreviewPhoto(index) {
    const photos = getPhotosList();
    if (!photos[index]) return;
    playUiTap();
    osFilePreview(photos[index], 'Photo ' + (index + 1));
}

function saveImageToFiles(dataUrl, name) {
    if (!dataUrl) return false;
    const size = bytesOfDataUrl(dataUrl);
    if (!hasStorageRoom(size)) return false;
    const store = readFilesStore();
    store.files = store.files || [];
    store.files.unshift({
        id: 'f' + Date.now() + Math.floor(Math.random() * 1000),
        name: name || ('Image ' + new Date().toLocaleString() + '.png'),
        folder: null,
        kind: 'image',
        data: dataUrl,
        mime: 'image/png',
        size,
        date: Date.now()
    });
    try { writeFilesStore(store); } catch (_) { triggerNotification('Files', 'Not enough local space on this device', 'settings'); return false; }
    triggerNotification('Files', 'Saved to zCloud Drive', 'settings');
    renderStorageSettings();
    renderStorageSummary();
    if (document.getElementById('app-files') && !document.getElementById('app-files').classList.contains('hidden')) renderFilesApp();
    return true;
}

function saveSelectedPhotoToFiles() {
    const photos = getPhotosList();
    const idx = (typeof selectedPhotoIndex === 'number' && selectedPhotoIndex >= 0) ? selectedPhotoIndex : 0;
    if (!photos[idx]) { triggerNotification('Photos', 'Open a photo first', 'settings'); return; }
    if (saveImageToFiles(photos[idx], `Photo ${idx + 1} - ${new Date().toLocaleDateString()}.png`)) {
        triggerNotification('Photos', 'Photo saved to Files', 'settings');
    }
}

function saveSketchToFiles() {
    playUiTap();
    const cvs = document.getElementById('sketch-canvas');
    if (!cvs) return;
    if (saveImageToFiles(cvs.toDataURL('image/png'), `Sketch - ${new Date().toLocaleDateString()}.png`)) {
        triggerNotification('Sketchpad', 'Drawing saved to Files', 'settings');
    }
}

function saveAppToFiles(appId) {
    const meta = appMetaMap[appId];
    if (!meta || !isAppAllowed(appId)) return;
    const size = Math.round(appStorageBytes(appId) * 0.35 + 40 * 1024 * 1024);
    if (!hasStorageRoom(size)) return;
    const store = readFilesStore();
    store.files = store.files || [];
    let data = '';
    try {
        data = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#0a84ff"/><g fill="white" transform="translate(2 2)">' + meta.svg + '</g></svg>');
    } catch (_) { data = ''; }
    const existing = store.files.find(f => f.kind === 'app' && f.appId === appId);
    if (existing) {
        existing.date = Date.now();
        existing.size = size;
        existing.data = data;
        existing.name = meta.name + ' - ZynkOS App';
    } else {
        store.files.unshift({
            id: 'a' + Date.now() + Math.floor(Math.random() * 1000),
            name: meta.name + ' - ZynkOS App',
            folder: null,
            kind: 'app',
            data,
            mime: 'image/svg+xml',
            size,
            date: Date.now(),
            appId
        });
    }
    try { writeFilesStore(store); } catch (_) { triggerNotification('Files', 'Not enough local space on this device', 'settings'); return; }
    playUiTap();
    triggerNotification('Files', `${meta.name} saved to zCloud Drive > Apps`, 'settings');
    renderStorageSettings();
    renderStorageSummary();
    if (document.getElementById('app-files') && !document.getElementById('app-files').classList.contains('hidden')) renderFilesApp();
}

let osNotesView = 'list';
let osNotesQuery = '';
let osNotesTimer = null;

function normalizeNotes() {
    if (!Array.isArray(notesData)) notesData = [];
    let changed = false;
    notesData.forEach(n => {
        if (n.id == null) { n.id = Date.now() + Math.floor(Math.random() * 1000); changed = true; }
        if (n.title == null) { n.title = ''; changed = true; }
        if (n.body == null) { n.body = ''; changed = true; }
        if (n.pinned == null) { n.pinned = false; changed = true; }
        if (!n.createdAt) { n.createdAt = Date.now(); changed = true; }
        if (!n.updatedAt) { n.updatedAt = n.createdAt; changed = true; }
    });
    if (changed) { try { localStorage.setItem('zynkos_notes', JSON.stringify(notesData)); } catch (_) {} }
}

function notesSetQuery(q) {
    osNotesQuery = q || '';
    renderNotes();
}
function openNotesApp() {
    osNotesView = 'list';
    osNotesQuery = '';
    const s = document.getElementById('notes-search');
    if (s) s.value = '';
    renderNotes();
}
function closeNoteEditor() {
    playUiTap();
    saveNotesNow();
    osNotesView = 'list';
    renderNotes();
}
function openNote(id) {
    playUiTap();
    activeNoteId = id;
    osNotesView = 'editor';
    renderNotes();
    const n = notesData.find(x => x.id === id);
    const b = document.getElementById('note-body-input');
    if (b && n && !n.body) setTimeout(() => { try { b.focus(); } catch (_) {} }, 80);
}
function noteDisplayDate(ts) {
    const d = new Date(ts || Date.now());
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}
function noteGroupLabel(ts) {
    const d = new Date(ts || Date.now());
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return 'Today';
    if ((now - d) / 86400000 < 7) return 'Previous 7 Days';
    return 'Older';
}
function noteCardHtml(n) {
    const title = (n.title || '').trim() || (n.body || '').split('\n')[0].trim().slice(0, 40) || 'New Note';
    const snippet = (n.body || '').replace(/\n+/g, ' ').slice(0, 120) || 'No additional text';
    return `<button class="note-card" onclick="openNote(${Number(n.id)})">
        <div class="note-card-title">${n.pinned ? '<i class="fi fi-rr-thumbtack"></i>' : ''}${escapeHtml(title)}</div>
        <div class="note-card-snippet">${escapeHtml(snippet)}</div>
        <div class="note-card-date">${escapeHtml(noteDisplayDate(n.updatedAt))}</div>
    </button>`;
}
function renderNotes() {
    normalizeNotes();
    const dummy = document.getElementById('note-editor-card');
    if (dummy) dummy.classList.add('hidden');
    const listView = document.getElementById('notes-list-view');
    const editorView = document.getElementById('notes-editor-view');
    const list = document.getElementById('notes-list');
    if (!listView || !editorView || !list) return;
    const newBtn = document.getElementById('notes-new-btn');
    if (newBtn) newBtn.classList.toggle('hidden', osNotesView === 'editor');
    listView.classList.toggle('hidden', osNotesView === 'editor');
    editorView.classList.toggle('hidden', osNotesView !== 'editor');
    if (osNotesView === 'editor') {
        const n = notesData.find(x => x.id === activeNoteId);
        if (!n) {
            osNotesView = 'list';
            listView.classList.remove('hidden');
            editorView.classList.add('hidden');
            if (newBtn) newBtn.classList.remove('hidden');
            return;
        }
        const ti = document.getElementById('note-title-input');
        const bi = document.getElementById('note-body-input');
        if (ti && document.activeElement !== ti) ti.value = n.title || '';
        if (bi && document.activeElement !== bi) bi.value = n.body || '';
        const d = document.getElementById('note-date');
        if (d) d.textContent = noteDisplayDate(n.updatedAt);
        const pin = document.getElementById('note-pin-btn');
        if (pin) pin.innerHTML = `<i class="fi fi-rr-thumbtack"></i> ${n.pinned ? 'Pinned' : 'Pin'}`;
        return;
    }
    const q = osNotesQuery.trim().toLowerCase();
    const shown = notesData.filter(n => !q || ((n.title || '') + ' ' + (n.body || '')).toLowerCase().includes(q));
    shown.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || ((b.updatedAt || 0) - (a.updatedAt || 0)));
    if (!shown.length) {
        list.innerHTML = `<div class="file-empty">${q ? 'No notes match your search.' : 'No notes yet. Tap New to write one.'}</div>`;
        return;
    }
    const pinned = shown.filter(n => n.pinned);
    const rest = shown.filter(n => !n.pinned);
    let html = '';
    if (pinned.length) html += '<div class="notes-section-title">PINNED</div>' + pinned.map(noteCardHtml).join('');
    let lastGroup = '';
    rest.forEach(n => {
        const g = q ? 'NOTES' : noteGroupLabel(n.updatedAt).toUpperCase();
        if (g !== lastGroup) { html += `<div class="notes-section-title">${g}</div>`; lastGroup = g; }
        html += noteCardHtml(n);
    });
    list.innerHTML = html;
}
function saveNotesNow() {
    clearTimeout(osNotesTimer);
    try { localStorage.setItem('zynkos_notes', JSON.stringify(notesData)); } catch (_) {}
}
function createNewNote() {
    playUiTap();
    normalizeNotes();
    const now = Date.now();
    const n = { id: now + Math.floor(Math.random() * 1000), title: '', body: '', pinned: false, createdAt: now, updatedAt: now };
    notesData.unshift(n);
    activeNoteId = n.id;
    osNotesView = 'editor';
    saveNotesNow();
    renderNotes();
    const b = document.getElementById('note-body-input');
    if (b) setTimeout(() => { try { b.focus(); } catch (_) {} }, 80);
}
function saveCurrentNote() {
    const n = notesData.find(x => x.id === activeNoteId);
    if (!n) return;
    const ti = document.getElementById('note-title-input');
    const bi = document.getElementById('note-body-input');
    if (ti) n.title = ti.value;
    if (bi) n.body = bi.value;
    n.updatedAt = Date.now();
    clearTimeout(osNotesTimer);
    osNotesTimer = setTimeout(saveNotesNow, 250);
    const d = document.getElementById('note-date');
    if (d) d.textContent = noteDisplayDate(n.updatedAt);
}
async function deleteCurrentNote() {
    const n = notesData.find(x => x.id === activeNoteId);
    if (!n) return;
    const label = (n.title || n.body || 'this note').trim().slice(0, 40) || 'this note';
    const ok = await uiConfirm({ title: 'Delete Note', message: `Delete "${label}"? This cannot be undone.`, okText: 'Delete', danger: true });
    if (!ok) return;
    playUiTap();
    notesData = notesData.filter(x => x.id !== activeNoteId);
    activeNoteId = notesData[0] ? notesData[0].id : null;
    osNotesView = 'list';
    saveNotesNow();
    renderNotes();
    triggerNotification('Notes', 'Note deleted', 'settings');
}
function toggleNotePin() {
    const n = notesData.find(x => x.id === activeNoteId);
    if (!n) return;
    playUiTap();
    n.pinned = !n.pinned;
    n.updatedAt = Date.now();
    saveNotesNow();
    renderNotes();
}
function noteFormat(before, after, mode) {
    const ta = document.getElementById('note-body-input');
    if (!ta) return;
    playUiTap();
    const start = ta.selectionStart || 0;
    const end = ta.selectionEnd || 0;
    const val = ta.value;
    if (mode === 'line') {
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        ta.value = val.slice(0, lineStart) + before + val.slice(lineStart);
        ta.selectionStart = ta.selectionEnd = start + before.length;
    } else {
        const sel = val.slice(start, end) || 'text';
        ta.value = val.slice(0, start) + before + sel + after + val.slice(end);
        ta.selectionStart = start + before.length;
        ta.selectionEnd = start + before.length + sel.length;
    }
    ta.focus();
    saveCurrentNote();
}

const OS_REQUIRED_APPS = ['appstore', 'settings'];
let osHomeLayout = null;
const osHomeNodes = {};
let osHomeEditing = false;
let osDragState = null;

function loadUninstalled() {
    try { return JSON.parse(localStorage.getItem('zynkos_uninstalled') || '[]') || []; } catch (_) { return []; }
}
function saveUninstalled(list) { try { localStorage.setItem('zynkos_uninstalled', JSON.stringify(list)); } catch (_) {} }
function isRequiredApp(id) { return OS_REQUIRED_APPS.includes(id); }
function isAppInstalled(id) {
    if (!appMetaMap[id]) return false;
    if (isRequiredApp(id)) return true;
    return !loadUninstalled().includes(id);
}
function isAppAllowed(id) {
    if (typeof canSeeAppId === 'function') return canSeeAppId(id);
    if (id === 'admin') return typeof canUseAdminPanel === 'function' && canUseAdminPanel();
    if (id === 'reports') return typeof isStaffUser === 'function' && isStaffUser();
    if (id === 'beta') return typeof canUseBetaLab === 'function' && canUseBetaLab();
    return true;
}
function installedAppIds() {
    return Object.keys(appMetaMap).filter(id => isAppInstalled(id) && isAppAllowed(id));
}
function appIdFromNode(node) {
    const m = /openApp\('([a-z]+)'\)/.exec(node.getAttribute('onclick') || '');
    return m ? m[1] : null;
}
function defaultHomeLayout() {
    const pages = [[], []];
    const dock = [];
    ['home-grid-1', 'home-grid-2'].forEach((gridId, idx) => {
        const grid = document.getElementById(gridId);
        if (!grid) return;
        grid.querySelectorAll('.app-item').forEach(node => {
            const id = appIdFromNode(node);
            if (id && !pages[idx].includes(id)) pages[idx].push(id);
        });
    });
    const dockEl = document.querySelector('.glass-dock');
    if (dockEl) dockEl.querySelectorAll('.app-item').forEach(node => {
        const id = appIdFromNode(node);
        if (id && !dock.includes(id)) dock.push(id);
    });
    pages[0] = pages[0].filter(id => !dock.includes(id));
    pages[1] = pages[1].filter(id => !dock.includes(id) && !pages[0].includes(id));
    return { pages, dock };
}
function loadHomeLayout() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('zynkos_home_v1') || 'null'); } catch (_) {}
    const def = defaultHomeLayout();
    const src = (saved && Array.isArray(saved.pages)) ? saved : def;
    const pages = [Array.isArray(src.pages[0]) ? src.pages[0] : [], Array.isArray(src.pages[1]) ? src.pages[1] : []];
    const dock = Array.isArray(src.dock) ? src.dock : def.dock;
    const known = Object.keys(appMetaMap);
    const cleanDock = Array.from(new Set(dock.filter(id => known.includes(id))));
    const p1 = Array.from(new Set(pages[0].filter(id => known.includes(id) && !cleanDock.includes(id))));
    const p2 = Array.from(new Set(pages[1].filter(id => known.includes(id) && !cleanDock.includes(id) && !p1.includes(id))));
    return { pages: [p1, p2], dock: cleanDock };
}
function saveHomeLayout() {
    if (!osHomeLayout) return;
    try { localStorage.setItem('zynkos_home_v1', JSON.stringify(osHomeLayout)); } catch (_) {}
}
function makeHomeNode(id) {
    if (osHomeNodes[id]) return osHomeNodes[id];
    const meta = appMetaMap[id];
    if (!meta || !isAppAllowed(id)) return null;
    const btn = document.createElement('button');
    btn.className = 'app-item';
    if (id === 'admin') { btn.id = 'home-admin-btn'; btn.classList.add('hidden'); }
    if (id === 'reports') { btn.id = 'home-reports-btn'; btn.classList.add('hidden'); }
    if (id === 'beta') { btn.id = 'home-beta-btn'; btn.classList.add('hidden'); }
    btn.setAttribute('onclick', `openApp('${id}')`);
    let extra = '';
    if (id === 'messages') extra = '<span class="badge hidden" id="msg-badge">0</span>';
    if (id === 'mail') extra = '<span class="badge hidden" id="mail-badge">0</span>';
    if (id === 'reports') extra = '<span class="badge hidden" id="reports-badge">0</span>';
    btn.innerHTML = `<div class="app-squircle ${meta.grad}">${extra}<svg viewBox="0 0 24 24" fill="white">${meta.svg}</svg></div><span class="app-label">${escapeHtml(meta.name)}</span>`;
    osHomeNodes[id] = btn;
    attachLongPress(btn, id);
    return btn;
}
function renderHomeLayout() {
    if (!osHomeLayout) return;
    ['home-grid-1', 'home-grid-2'].forEach((gridId, idx) => {
        const grid = document.getElementById(gridId);
        if (!grid) return;
        grid.innerHTML = '';
        (osHomeLayout.pages[idx] || []).forEach(id => {
            if (!isAppInstalled(id)) return;
            const node = makeHomeNode(id);
            if (node) grid.appendChild(node);
        });
    });
    const dockEl = document.querySelector('.glass-dock');
    if (dockEl) {
        dockEl.querySelectorAll('.app-item').forEach(n => n.remove());
        (osHomeLayout.dock || []).forEach(id => {
            if (!isAppInstalled(id)) return;
            const node = makeHomeNode(id);
            if (node) dockEl.appendChild(node);
        });
    }
    if (osHomeEditing) refreshEditButtons();
    if (typeof initHomePageDots === 'function') initHomePageDots();
    if (typeof updateHomePageDots === 'function') updateHomePageDots();
    if (typeof updatePrivilegedEntries === 'function') updatePrivilegedEntries();
}
function initHomeLayout() {
    Object.keys(osHomeNodes).forEach(id => delete osHomeNodes[id]);
    osHomeLayout = loadHomeLayout();
    renderHomeLayout();
    filterAppLibrary('');
}
function refreshEditButtons() {
    Object.keys(osHomeNodes).forEach(id => {
        const node = osHomeNodes[id];
        if (!node) return;
        node.querySelectorAll('.he-remove, .he-more').forEach(b => b.remove());
        if (!osHomeEditing || !node.isConnected) return;
        if (!isRequiredApp(id)) {
            const rm = document.createElement('button');
            rm.className = 'he-remove';
            rm.type = 'button';
            rm.setAttribute('aria-label', 'Remove from Home Screen');
            rm.textContent = '−';
            rm.onclick = (e) => { e.stopPropagation(); removeAppFromHome(id); };
            node.appendChild(rm);
        }
        const more = document.createElement('button');
        more.className = 'he-more';
        more.type = 'button';
        more.setAttribute('aria-label', 'App options');
        more.innerHTML = '<i class="fi fi-rr-menu-dots-vertical" style="font-size:11px;"></i>';
        more.onclick = (e) => { e.stopPropagation(); openHomeAppMenu(id); };
        node.appendChild(more);
    });
}
function enterHomeEdit() {
    if (osHomeEditing) return;
    osHomeEditing = true;
    document.body.classList.add('home-editing');
    const bar = document.getElementById('home-edit-bar');
    if (bar) bar.classList.remove('hidden');
    refreshEditButtons();
    playUiTap();
}
function exitHomeEdit() {
    if (!osHomeEditing) return;
    osHomeEditing = false;
    document.body.classList.remove('home-editing');
    const bar = document.getElementById('home-edit-bar');
    if (bar) bar.classList.add('hidden');
    refreshEditButtons();
    saveHomeLayout();
    playUiTap();
}
function closeHomeAppMenu() {
    const m = document.getElementById('home-app-menu');
    if (m) m.remove();
}
function openHomeAppMenu(id) {
    const meta = appMetaMap[id];
    if (!meta) return;
    playUiTap();
    closeHomeAppMenu();
    const inDock = (osHomeLayout.dock || []).includes(id);
    const inP1 = (osHomeLayout.pages[0] || []).includes(id);
    const inP2 = (osHomeLayout.pages[1] || []).includes(id);
    const modal = document.createElement('div');
    modal.className = 'profile-modal hm-sheet-backdrop';
    modal.id = 'home-app-menu';
    modal.innerHTML = `<div class="profile-modal-card" style="max-width:340px;width:92%;"><div class="modal-body-pad hm-sheet">
        <h3><span class="app-squircle ${meta.grad}" style="width:34px;height:34px;border-radius:10px;display:inline-flex;vertical-align:middle;margin-right:8px;"><svg viewBox="0 0 24 24" fill="white" width="18" height="18">${meta.svg}</svg></span>${escapeHtml(meta.name)}</h3>
        ${!inP1 ? `<button class="ios-btn secondary full" onclick="moveAppTo('${id}','page1')">Move to Page 1</button>` : ''}
        ${!inP2 ? `<button class="ios-btn secondary full" onclick="moveAppTo('${id}','page2')">Move to Page 2</button>` : ''}
        ${!inDock ? `<button class="ios-btn secondary full" onclick="moveAppTo('${id}','dock')">Move to Dock</button>` : ''}
        ${!isRequiredApp(id) ? `<button class="ios-btn secondary full" onclick="removeAppFromHome('${id}')">Remove from Home Screen</button>` : ''}
        ${!isRequiredApp(id) ? `<button class="ios-btn danger full" onclick="uninstallApp('${id}')">Delete App (Uninstall)</button>` : '<div class="mini-note">This app is required by ZynkOS and cannot be uninstalled.</div>'}
        <button class="ios-btn full" onclick="document.getElementById(\'home-app-menu\').remove()">Cancel</button>
    </div></div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
}
function detachFromLayout(id) {
    osHomeLayout.pages = osHomeLayout.pages.map(list => list.filter(x => x !== id));
    osHomeLayout.dock = (osHomeLayout.dock || []).filter(x => x !== id);
}
function moveAppTo(id, target) {
    if (!osHomeLayout || !appMetaMap[id] || !isAppAllowed(id)) return;
    closeHomeAppMenu();
    const un = loadUninstalled().filter(x => x !== id);
    saveUninstalled(un);
    detachFromLayout(id);
    if (target === 'dock') osHomeLayout.dock.push(id);
    else if (target === 'page2') { if (!osHomeLayout.pages[1]) osHomeLayout.pages[1] = []; osHomeLayout.pages[1].push(id); }
    else osHomeLayout.pages[0].push(id);
    saveHomeLayout();
    renderHomeLayout();
    refreshEditButtons();
    playUiTap();
    triggerNotification('Home Screen', `${appMetaMap[id].name} moved`, 'settings');
}
function removeAppFromHome(id) {
    if (!osHomeLayout || isRequiredApp(id)) return;
    closeHomeAppMenu();
    detachFromLayout(id);
    saveHomeLayout();
    renderHomeLayout();
    refreshEditButtons();
    playUiTap();
    triggerNotification('Home Screen', `${appMetaMap[id].name} removed from Home Screen. It is still in the App Library and App Store.`, 'settings');
}
function uninstallApp(id) {
    if (!osHomeLayout || !appMetaMap[id] || isRequiredApp(id)) return;
    closeHomeAppMenu();
    const un = loadUninstalled();
    if (!un.includes(id)) un.push(id);
    saveUninstalled(un);
    detachFromLayout(id);
    saveHomeLayout();
    const win = document.getElementById('app-' + id);
    if (win && !win.classList.contains('hidden')) closeApp();
    renderHomeLayout();
    refreshEditButtons();
    const searchEl = document.getElementById('spotlight-input');
    filterAppLibrary(searchEl ? searchEl.value : '');
    renderAppStore();
    renderStorageSettings();
    renderStorageSummary();
    playUiTap();
    triggerNotification('App Store', `${appMetaMap[id].name} uninstalled`, 'settings');
}
function installApp(id, addToHome) {
    if (!appMetaMap[id] || !isAppAllowed(id)) return;
    saveUninstalled(loadUninstalled().filter(x => x !== id));
    playUiTap();
    if (addToHome && osHomeLayout) {
        const onHome = (osHomeLayout.pages[0] || []).includes(id) || (osHomeLayout.pages[1] || []).includes(id) || (osHomeLayout.dock || []).includes(id);
        if (!onHome) {
            if (!osHomeLayout.pages[0]) osHomeLayout.pages[0] = [];
            osHomeLayout.pages[0].push(id);
        }
        saveHomeLayout();
        renderHomeLayout();
    }
    const searchEl = document.getElementById('spotlight-input');
    filterAppLibrary(searchEl ? searchEl.value : '');
    renderAppStore();
    renderStorageSettings();
    renderStorageSummary();
    triggerNotification('App Store', `${appMetaMap[id].name} installed`, 'settings');
}
function storeOpenApp(id) {
    if (!appMetaMap[id] || !isAppAllowed(id)) return;
    if (!isAppInstalled(id)) installApp(id, true);
    openApp(id);
}
function attachLongPress(node, id) {
    let timer = null;
    let sx = 0, sy = 0;
    node.addEventListener('pointerdown', (e) => {
        if (osHomeEditing) {
            if (!e.target.closest || !e.target.closest('.he-remove, .he-more')) startHomeDrag(e, node, id);
            return;
        }
        if (e.button != null && e.button !== 0) return;
        sx = e.clientX;
        sy = e.clientY;
        clearTimeout(timer);
        timer = setTimeout(() => { timer = null; enterHomeEdit(); }, 600);
    });
    node.addEventListener('pointermove', (e) => {
        if (timer && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { clearTimeout(timer); timer = null; }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => node.addEventListener(ev, () => { if (timer) { clearTimeout(timer); timer = null; } }));
    node.addEventListener('contextmenu', (e) => { if (osHomeEditing) e.preventDefault(); });
}
function startHomeDrag(e, node, id) {
    if (e.preventDefault) e.preventDefault();
    osDragState = { node, id, moved: false, target: null, pos: 'after' };
    node.classList.add('dragging');
    try { if (node.setPointerCapture) node.setPointerCapture(e.pointerId); } catch (_) {}
    const onMove = (ev) => {
        if (!osDragState) return;
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        if (!el) return;
        document.querySelectorAll('.app-item.drop-before,.app-item.drop-after').forEach(n => n.classList.remove('drop-before', 'drop-after'));
        const over = el.closest ? el.closest('.app-item') : null;
        if (over && over !== node && over.isConnected) {
            const r = over.getBoundingClientRect();
            const before = ev.clientX < r.left + r.width / 2;
            over.classList.add(before ? 'drop-before' : 'drop-after');
            osDragState.target = over;
            osDragState.pos = before ? 'before' : 'after';
            osDragState.moved = true;
        } else if (el.closest && el.closest('.app-grid, .glass-dock')) {
            osDragState.target = el.closest('.app-grid, .glass-dock');
            osDragState.pos = 'append';
            osDragState.moved = true;
        }
    };
    const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        const st = osDragState;
        osDragState = null;
        if (!st) return;
        st.node.classList.remove('dragging');
        document.querySelectorAll('.app-item.drop-before,.app-item.drop-after').forEach(n => n.classList.remove('drop-before', 'drop-after'));
        if (st.moved && st.target) {
            if (st.target.classList && st.target.classList.contains('app-item')) {
                if (st.pos === 'before') st.target.before(st.node);
                else st.target.after(st.node);
            } else {
                st.target.appendChild(st.node);
            }
            saveLayoutFromDom();
        }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
}
function saveLayoutFromDom() {
    if (!osHomeLayout) return;
    ['home-grid-1', 'home-grid-2'].forEach((gridId, idx) => {
        const grid = document.getElementById(gridId);
        if (!grid) return;
        osHomeLayout.pages[idx] = Array.from(grid.querySelectorAll('.app-item')).map(n => appIdFromNode(n)).filter(Boolean);
    });
    const dockEl = document.querySelector('.glass-dock');
    if (dockEl) osHomeLayout.dock = Array.from(dockEl.querySelectorAll('.app-item')).map(n => appIdFromNode(n)).filter(Boolean);
    saveHomeLayout();
    playUiTap();
}

function filterAppLibrary(query) {
    const grid = document.getElementById('app-library-grid');
    if (!grid) return;
    const q = (query || '').toLowerCase().trim();
    grid.innerHTML = '';
    Object.keys(appMetaMap).forEach(id => {
        const meta = appMetaMap[id];
        if (!meta) return;
        if (!isAppAllowed(id)) return;
        if (q && !meta.name.toLowerCase().includes(q)) return;
        const installed = isAppInstalled(id);
        const wrap = document.createElement('div');
        wrap.className = 'lib-item-wrap' + (installed ? '' : ' uninstalled');
        const btn = document.createElement('button');
        btn.className = 'app-item';
        btn.innerHTML = `<div class="app-squircle ${meta.grad}"><svg viewBox="0 0 24 24" fill="white">${meta.svg}</svg></div><span class="app-label">${escapeHtml(meta.name)}</span>`;
        btn.onclick = () => { if (installed) openApp(id); else storeOpenApp(id); };
        wrap.appendChild(btn);
        if (!installed && !isRequiredApp(id)) {
            const get = document.createElement('button');
            get.className = 'lib-get-btn';
            get.textContent = 'GET';
            get.onclick = () => installApp(id, true);
            wrap.appendChild(get);
        }
        grid.appendChild(wrap);
    });
}

function renderCosmeticsApp() {
    if (typeof renderShop === 'function') renderShop();
}

const OS_FREE_WALLS = ['wall-plum', 'wall-ocean', 'wall-emerald', 'wall-sunset', 'wall-obsidian', 'wall-indigo'];
function canUseWallpaper(wallClass) {
    if (OS_FREE_WALLS.includes(wallClass)) return true;
    if (wallClass === 'wall-beta') return typeof isBetaTester === 'function' && isBetaTester();
    if (String(wallClass).startsWith('wall-')) {
        const key = 'wp-' + wallClass.slice(5);
        return Boolean(typeof currentUser !== 'undefined' && currentUser && Array.isArray(currentUser.owned_items) && currentUser.owned_items.includes(key));
    }
    return true;
}

function bindVerticalSlider(cardId, trackSelector, fillId, onChange, min, max) {
    const card = document.getElementById(cardId);
    if (!card) return;
    const track = card.querySelector(trackSelector);
    let dragging = false;
    const setFromY = (clientY) => {
        const r = (track || card).getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (r.bottom - clientY) / Math.max(1, r.height)));
        onChange(Math.round(min + ratio * (max - min)));
    };
    const down = (e) => {
        dragging = true;
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        try { if (card.setPointerCapture && e.pointerId != null) card.setPointerCapture(e.pointerId); } catch (_) {}
        setFromY(e.clientY);
    };
    const move = (e) => {
        if (!dragging) return;
        if (e.preventDefault) e.preventDefault();
        setFromY(e.clientY);
    };
    const up = (e) => {
        if (!dragging) return;
        dragging = false;
        try { if (card.releasePointerCapture && e.pointerId != null) card.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    card.style.touchAction = 'none';
    card.addEventListener('pointerdown', down);
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', up);
    card.addEventListener('pointercancel', up);
    if (!window.PointerEvent) {
        card.addEventListener('touchstart', (e) => down({ clientY: e.touches[0].clientY, preventDefault: () => e.preventDefault(), stopPropagation: () => e.stopPropagation() }), { passive: false });
        card.addEventListener('touchmove', (e) => move({ clientY: e.touches[0].clientY, preventDefault: () => e.preventDefault() }), { passive: false });
        card.addEventListener('touchend', () => up({}));
    }
    card.addEventListener('click', (e) => e.stopPropagation());
}

function initZapps() {
    applyDeviceClass();
    applyPrefs();
    window.addEventListener('resize', () => {
        applyDeviceClass();
        const res = document.getElementById('about-res-val');
        if (res) res.textContent = `${window.innerWidth}x${window.innerHeight}`;
    });
    if (typeof setScreenBrightness === 'function') setScreenBrightness(currentBrightness);
    if (typeof setSystemVolume === 'function') setSystemVolume(masterVolume * 100);
    bindVerticalSlider('cc-bright-gesture', '.cc-vert-track', 'cc-bright-fill', (v) => setScreenBrightness(v), 25, 100);
    bindVerticalSlider('cc-vol-gesture', '.cc-vert-track', 'cc-vol-fill', (v) => setSystemVolume(v), 0, 100);
    try {
        const cv = localStorage.getItem('zynkos_site_version');
        if (cv) applySiteVersion(cv);
        const cl = JSON.parse(localStorage.getItem('zynkos_update_log') || '[]');
        if (Array.isArray(cl) && cl.length) { zynkosCustomLog = normalizeUpdateLog(cl); renderCustomUpdateLog(); }
    } catch (_) {}
    applySiteVersion(zynkosCurrentVersion);
    if (window.ZynkUpdates && typeof window.ZynkUpdates.refresh === 'function') { try { window.ZynkUpdates.refresh(); } catch (_) {} }
    renderAboutDevice();
    renderNotifSettings();
    renderLockNotifs();
    if (typeof renderNotifHistory === 'function') renderNotifHistory();
    renderStorageSettings();
    initHomeLayout();
    osNotesView = 'list';
    renderNotes();
    renderFilesApp();
    if (typeof renderAppStore === 'function') renderAppStore();
    if (typeof renderShop === 'function' && typeof renderShopIfOpen === 'function') renderShopIfOpen();
    if (typeof loadPhoneDirectory === 'function') {
        try { loadPhoneDirectory(); updateCallUI(); renderPhoneRecents(); } catch (_) {}
    }
    const dlg = document.getElementById('ui-dialog');
    if (dlg) dlg.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'ui-dialog-input') { e.preventDefault(); uiDialogOk(); }
        else if (e.key === 'Escape') uiDialogCancel();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        closeHomeAppMenu();
        const am = document.getElementById('add-members-modal');
        if (am) am.remove();
        const fp = document.getElementById('file-preview-overlay');
        if (fp) fp.remove();
        if (osHomeEditing) exitHomeEdit();
    });
    window.addEventListener('beforeunload', () => { if (osHomeEditing) saveHomeLayout(); });
}

let reactWallRaf = null;
let reactWallPoint = null;
let reactWallTimer = null;
let reactWallLastAt = 0;
const REACT_WALL_CLASSES = ['wall-react-aurora', 'wall-react-rainbow', 'wall-react-plasma', 'wall-react-candy', 'wall-react-ember', 'wall-react-ocean', 'wall-react-neon', 'wall-react-galaxy', 'wall-react-sunset'];
function setReactWallVars(el, x, y) {
    if (!el) return;
    el.style.setProperty('--px', x + '%');
    el.style.setProperty('--py', y + '%');
}
document.addEventListener('pointermove', (e) => {
    const cl = document.body.classList;
    const liveWall = REACT_WALL_CLASSES.some(c => cl.contains(c));
    const target = e.target && e.target.closest ? e.target.closest('.wp-preview') : null;
    const preview = target && /(^|\s)wp-react-/.test(target.className) ? target : null;
    if (!liveWall && !preview) return;
    const nextPoint = {
        liveWall,
        preview,
        body: { x: Math.round((e.clientX / Math.max(1, window.innerWidth)) * 100), y: Math.round((e.clientY / Math.max(1, window.innerHeight)) * 100) }
    };
    if (preview) {
        const r = preview.getBoundingClientRect();
        nextPoint.x = Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * 100);
        nextPoint.y = Math.round(((e.clientY - r.top) / Math.max(1, r.height)) * 100);
    }
    reactWallPoint = nextPoint;
    if (reactWallTimer || reactWallRaf) return;
    const wait = Math.max(0, 80 - (performance.now() - reactWallLastAt));
    reactWallTimer = setTimeout(() => {
        reactWallTimer = null;
        const p = reactWallPoint;
        if (!p) return;
        reactWallLastAt = performance.now();
        reactWallRaf = requestAnimationFrame(() => {
            reactWallRaf = null;
            if (p.liveWall) setReactWallVars(document.body, p.body.x, p.body.y);
            if (p.preview && p.preview.isConnected) setReactWallVars(p.preview, p.x, p.y);
        });
    }, wait);
}, { passive: true });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initZapps);
else initZapps();
