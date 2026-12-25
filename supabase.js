const SUPABASE_URL = 'https://ykduoizuqkdlvokczzmo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlrZHVvaXp1cWtkbHZva2N6em1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NzM4ODAsImV4cCI6MjExMjM0OTg4MH0.xbi4bb5NmQbTfWopFYfN4KDUn2P6UdVdlJXBo_7-um0';

let sbClient = (window.supabase && typeof window.supabase.createClient === 'function') ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
if (!sbClient) { console.error('ZynkOS: Supabase client library did not load yet. Trying other sources.'); }

const SUPABASE_LIB_URLS = [
    'https://fastly.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js',
    'https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'
];
let supabaseLibPromise = null;

function loadSupabaseLibrary() {
    if (sbClient) return Promise.resolve(sbClient);
    if (supabaseLibPromise) return supabaseLibPromise;
    supabaseLibPromise = (async () => {
        for (const url of SUPABASE_LIB_URLS) {
            try {
                await new Promise((resolve, reject) => {
                    const s = document.createElement('script');
                    s.src = url;
                    s.async = true;
                    s.onload = () => resolve();
                    s.onerror = () => reject(new Error('load failed'));
                    document.head.appendChild(s);
                });
                if (window.supabase && typeof window.supabase.createClient === 'function') {
                    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
                    console.log('ZynkOS: Supabase library loaded from', url);
                    return sbClient;
                }
            } catch (_) {}
        }
        return null;
    })().finally(() => { supabaseLibPromise = null; });
    return supabaseLibPromise;
}

async function ensureSupabaseClient() {
    if (sbClient) return sbClient;
    return loadSupabaseLibrary();
}

window.ensureSupabaseClient = ensureSupabaseClient;

let activeThread = 'ch:general';
let activeMailBox = 'inbox';
let chatSubscription = null;
let mailSubscription = null;
let callChannel = null;
let callChannelReady = false;
const callSignalQueue = [];
let profileEventsChannel = null;
let profileChannelReady = false;
let profileChannelQueue = [];
let unreadCount = 0;
let unreadMailCount = 0;
let lastPublicMsgTs = 0;
let lastChatSendTs = {};
let pendingChatImage = null;
let pendingMailImage = null;
let directoryUsers = [];
let userGroups = [];
let chatThreadInfo = {};
let chatThreadLast = {};
let chatChannelReady = false;
const chatBroadcastQueue = [];
const seenMessageIds = new Set();
let chatPollTimer = null;
let chatPollBusy = false;
let chatUnreadThreads = new Set();
const CHAT_PINNED_CHANNELS = ['announcements', 'general', 'off-topic'];

class HttpError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
    }
}

async function generateUniqueZynkPhone() {
    let midDigits = 3;
    for (let attempt = 0; attempt < 25; attempt++) {
        if (attempt === 15) midDigits = 4;
        const maxMid = Math.pow(10, midDigits);
        const mid = String(Math.floor(Math.random() * maxMid)).padStart(midDigits, '0');
        const end = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
        const candidate = `996567-${mid}-${end}`;
        const { data } = await sbClient.from('profiles').select('id').eq('phone_number', candidate).maybeSingle();
        if (!data) return candidate;
    }
    return `996567-${Date.now().toString().slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function compressImageFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read the image file.'));
        reader.onload = (ev) => {
            const img = new Image();
            img.onerror = () => reject(new Error('That file is not a valid image.'));
            img.onload = () => {
                const maxW = 720;
                const scale = Math.min(1, maxW / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.72));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function checkImageFile(file) {
    if (!file) return 'No file selected.';
    if (file.type && !file.type.startsWith('image/')) return 'Please pick an image file.';
    if (file.size > 10 * 1024 * 1024) return 'Image is too large. Pick one under 10 MB.';
    return '';
}

async function handleChatImagePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) {
        triggerNotification('zMessages', problem, 'messages');
        clearChatImage();
        return;
    }
    playUiTap();
    try {
        pendingChatImage = await compressImageFile(file);
        document.getElementById('chat-attach-label').textContent = `Attached: ${file.name}`;
        document.getElementById('chat-attach-preview').classList.remove('hidden');
    } catch (err) {
        clearChatImage();
        triggerNotification('zMessages', err.message || 'Could not attach image', 'messages');
    }
}

function clearChatImage() {
    pendingChatImage = null;
    document.getElementById('chat-file-input').value = '';
    document.getElementById('chat-attach-preview').classList.add('hidden');
}

async function handleMailImagePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) {
        triggerNotification('ZynkMail', problem, 'mail');
        resetMailAttach();
        return;
    }
    playUiTap();
    try {
        pendingMailImage = await compressImageFile(file);
        document.getElementById('mail-attach-btn').textContent = `Attached: ${file.name.slice(0, 14)}`;
    } catch (err) {
        resetMailAttach();
        triggerNotification('ZynkMail', err.message || 'Could not attach image', 'mail');
    }
}

function resetMailAttach() {
    pendingMailImage = null;
    const input = document.getElementById('mail-file-input');
    if (input) input.value = '';
    const btn = document.getElementById('mail-attach-btn');
    if (btn) btn.textContent = 'Attach Image';
}

function updateAppGates() {
    const loggedIn = Boolean(currentUser && currentUser.id);
    const msgApp = document.getElementById('app-messages');
    if (msgApp) {
        msgApp.classList.toggle('imsg-signed-out', !loggedIn);
        if (!loggedIn) msgApp.classList.remove('chat-open');
    }
    document.getElementById('chat-auth-gate').classList.toggle('hidden', loggedIn);
    document.getElementById('chat-stream').classList.toggle('hidden', !loggedIn);
    document.getElementById('chat-compose-form').classList.toggle('hidden', !loggedIn);
    document.getElementById('chat-threads-bar').classList.toggle('hidden', !loggedIn);
    const fmtBar = document.getElementById('chat-format-bar');
    if (fmtBar) fmtBar.classList.toggle('hidden', !loggedIn);

    document.getElementById('mail-auth-gate').classList.toggle('hidden', loggedIn);
    document.getElementById('mail-tabs-bar').classList.toggle('hidden', !loggedIn);
    document.getElementById('mail-compose-toggle').classList.toggle('hidden', !loggedIn);
    if (!loggedIn) {
        document.getElementById('mail-list-view').classList.add('hidden');
        document.getElementById('mail-compose-view').classList.add('hidden');
    } else if (document.getElementById('mail-compose-view').classList.contains('hidden')) {
        document.getElementById('mail-list-view').classList.remove('hidden');
    }
}

async function signInWithIdentifier(identifier, password) {
    const clean = identifier.trim().toLowerCase();
    const looksLikeEmail = clean.includes('@') && !clean.endsWith('@zynkos.me');
    if (looksLikeEmail) {
        return sbClient.auth.signInWithPassword({ email: clean, password });
    }
    try {
        const { data: loginEmail, error: loginErr } = await sbClient.rpc('zynkos_login', { p_identifier: clean, p_password: password });
        if (!loginErr) {
            if (!loginEmail) return { data: null, error: new Error('Invalid login credentials') };
            return sbClient.auth.signInWithPassword({ email: loginEmail, password });
        }
    } catch (_) {  }
    try {
        const { data, error } = await sbClient.functions.invoke('auth-login', {
            body: { identifier: clean, password }
        });
        if (error) {
            let msg = 'Sign-in failed. Check your username and password.';
            try {
                const ctx = error.context;
                if (ctx && typeof ctx.json === 'function') {
                    const body = await ctx.json();
                    if (body?.error) msg = body.error;
                }
            } catch (_) {  }
            return { data: null, error: new Error(msg) };
        }
        if (!data || !data.session) {
            return { data: null, error: new Error(data?.error || 'Sign-in failed. Check your username and password.') };
        }
        const { error: setErr } = await sbClient.auth.setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token
        });
        if (setErr) return { data: null, error: setErr };
        return { data: { user: data.session.user || null }, error: null };
    } catch (err) {
        return { data: null, error: new Error('Could not reach the sign-in service. Try again.') };
    }
}

window.deleteAccountOnServer = async function() {
    if (!sbClient) throw new Error('Not connected.');
    const { data: sess } = await sbClient.auth.getSession();
    const token = sess?.session?.access_token;
    if (!token) throw new Error('Sign in first.');
    const { data, error } = await sbClient.functions.invoke('delete-account', {
        headers: { Authorization: 'Bearer ' + token }
    });
    if (error) throw error;
    return data;
};

window.syncProfileSettingsToCloud = async function(updates) {
    if (!currentUser || !currentUser.id || !zynkCloudConnected) return { data: null, error: new Error('Not connected to ZynkOS Cloud') };
    try {
        return await sbClient.from('profiles').update(updates).eq('id', currentUser.id);
    } catch (err) {
        return { data: null, error: err };
    }
};

let hydratePromise = null;
let authEventsBound = false;
const STAFF_ROLES = ['owner', 'admin', 'mod', 'jrmod'];

function authRedirectUrl() {
    try {
        const u = new URL(window.location.href);
        ['code', 'token_hash', 'token', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'type', 'provider_token', 'provider_refresh_token', 'reset'].forEach(k => u.searchParams.delete(k));
        u.hash = '';
        return u.toString();
    } catch (_) {
        return window.location.origin + window.location.pathname;
    }
}

function authResetRedirectUrl() {
    try {
        const u = new URL(authRedirectUrl());
        u.searchParams.set('reset', '1');
        return u.toString();
    } catch (_) {
        return window.location.origin + window.location.pathname + '?reset=1';
    }
}

function friendlyAuthError(err) {
    const msg = String((err && err.message) || err || 'Authentication failed');
    const low = msg.toLowerCase();
    if (low.includes('database error saving new user')) {
        return 'The database could not create your account. Run the latest supabase-setup.sql in the Supabase SQL Editor, then try again.';
    }
    if (low.includes('already registered') || low.includes('already exists') || low.includes('user already')) {
        return 'This email already has an account. Sign in instead, or verify your email if you just signed up.';
    }
    if (low.includes('email not confirmed') || low.includes('not confirmed') || low.includes('not verified') || low.includes('verify your email')) {
        return 'Verify your email first. Open the link we sent to your inbox, then sign in.';
    }
    if (low.includes('failed to send a request to the edge function') || low.includes('function not found')) {
        return 'Username sign-in is not set up. Sign in with your real email and password instead.';
    }
    if (low.includes('invalid login') || low.includes('invalid credentials')) {
        return 'Wrong email, username or password.';
    }
    if (low.includes('rate limit') || low.includes('too many') || low.includes('over_email_send')) {
        return 'Too many emails or attempts. Wait a few minutes and try again.';
    }
    if (low.includes('expired') || low.includes('invalid or has expired')) {
        return 'This link is expired or was already used. Send a new reset email and open the newest link.';
    }
    if (low.includes('unable to validate email') || low.includes('invalid email') || low.includes('email address is invalid')) {
        return 'Enter a valid email address.';
    }
    if (low.includes('password should be') || low.includes('password is too short')) {
        return 'Password is too short. Use at least 6 characters.';
    }
    if (low.includes('signups not allowed') || low.includes('signup is disabled')) {
        return 'New account sign-ups are turned off in Supabase.';
    }
    if (low.includes('failed to fetch') || low.includes('networkerror') || low.includes('load failed')) {
        return 'Could not reach the server. Check your connection and try again.';
    }
    return msg;
}

function cleanAuthParamsFromUrl() {
    try {
        const url = new URL(window.location.href);
        ['code', 'token_hash', 'token', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'type', 'provider_token', 'provider_refresh_token', 'reset'].forEach(k => url.searchParams.delete(k));
        if (url.hash) {
            const hp = new URLSearchParams(url.hash.replace(/^#/, ''));
            ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'type', 'provider_token', 'provider_refresh_token', 'error', 'error_code', 'error_description'].forEach(k => hp.delete(k));
            const rest = hp.toString();
            url.hash = rest ? '#' + rest : '';
        }
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (_) {}
}

async function completeAuthRedirect() {
    try {
        const url = new URL(window.location.href);
        const hp = new URLSearchParams((url.hash || '').replace(/^#/, ''));
        const qErr = url.searchParams.get('error_description') || url.searchParams.get('error');
        const hErr = hp.get('error_description') || hp.get('error');
        const code = url.searchParams.get('code');
        const tokenHash = url.searchParams.get('token_hash');
        const otpType = url.searchParams.get('type');
        const hAccess = hp.get('access_token');
        const hRefresh = hp.get('refresh_token');
        const resetParam = url.searchParams.get('reset') === '1' || otpType === 'recovery' || hp.get('type') === 'recovery';
        const hadAuthParams = Boolean(code || tokenHash || hAccess || hRefresh || qErr || hErr || resetParam || hp.get('type'));
        let authFailed = false;
        if (qErr || hErr) {
            authFailed = true;
            const notice = String(qErr || hErr).replace(/\+/g, ' ');
            sessionStorage.setItem('zynkos_auth_notice', notice);
            if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
        } else if (tokenHash && otpType) {
            try {
                const { error } = await sbClient.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
                if (error) {
                    authFailed = true;
                    const notice = friendlyAuthError(error);
                    sessionStorage.setItem('zynkos_auth_notice', notice);
                    if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
                }
            } catch (e) {
                authFailed = true;
                const notice = 'Could not verify this email link. Open the newest link or resend the email.';
                sessionStorage.setItem('zynkos_auth_notice', notice);
                if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
            }
        } else if (code) {
            try {
                const { error } = await sbClient.auth.exchangeCodeForSession(code);
                if (error) {
                    authFailed = true;
                    const notice = friendlyAuthError(error);
                    sessionStorage.setItem('zynkos_auth_notice', notice);
                    if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
                }
            } catch (e) {
                authFailed = true;
                const notice = 'Could not verify this email link. Open the newest link or resend the email.';
                sessionStorage.setItem('zynkos_auth_notice', notice);
                if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
            }
        } else if (hAccess && hRefresh) {
            const { data: sessData } = await sbClient.auth.getSession();
            if (!sessData.session) {
                try { await sbClient.auth.setSession({ access_token: hAccess, refresh_token: hRefresh }); } catch (_) { authFailed = true; }
            }
        }
        if (!authFailed && (resetParam || hadAuthParams)) {
            try {
                const { data: sData } = await sbClient.auth.getSession();
                const u = sData && sData.session && sData.session.user;
                if (u) {
                    let isRecovery = resetParam;
                    if (!isRecovery && u.recovery_sent_at) {
                        const t = new Date(u.recovery_sent_at).getTime();
                        if (isFinite(t) && Date.now() - t < 60 * 60 * 1000) isRecovery = true;
                    }
                    if (isRecovery) sessionStorage.setItem('zynkos_reset_pending', '1');
                }
            } catch (_) {}
        }
        if (hadAuthParams) cleanAuthParamsFromUrl();
    } catch (_) {}
}

function enterSignedOutUi() {
    if (chatSubscription) { try { sbClient.removeChannel(chatSubscription); } catch (_) {} }
    if (mailSubscription) { try { sbClient.removeChannel(mailSubscription); } catch (_) {} }
    if (callChannel) { try { sbClient.removeChannel(callChannel); } catch (_) {} }
    if (profileEventsChannel) { try { sbClient.removeChannel(profileEventsChannel); } catch (_) {} }
    chatSubscription = null;
    mailSubscription = null;
    callChannel = null;
    chatChannelReady = false;
    chatBroadcastQueue.length = 0;
    callChannelReady = false;
    callSignalQueue.length = 0;
    seenMessageIds.clear();
    profileEventsChannel = null;
    profileChannelReady = false;
    profileChannelQueue = [];
    if (typeof goPresenceOffline === 'function') goPresenceOffline();
    activeThread = 'ch:general';
    unreadCount = 0;
    unreadMailCount = 0;
    chatThreadInfo = {};
    chatThreadLast = {};
    chatUnreadThreads = new Set();
    currentUser = null;
    localStorage.removeItem('zynkos_user');
    if (typeof unsubscribeReports === 'function') unsubscribeReports();
    if (typeof stopCameraStream === 'function') stopCameraStream();
    if (typeof syncAccountAndSecurityUI === 'function') syncAccountAndSecurityUI();
    if (typeof updateAppGates === 'function') updateAppGates();
    if (typeof updatePrivilegedEntries === 'function') updatePrivilegedEntries();
    if (typeof resetDashboardEntry === 'function') resetDashboardEntry();
    if (typeof setAuthGate === 'function') setAuthGate(true);
    if (typeof window.finishBoot === 'function') window.finishBoot();
}

async function hydrateSupabaseSessionInner() {
    await completeAuthRedirect();
    try {
        if (localStorage.getItem('zynkos_remember') === '0' && sessionStorage.getItem('zynkos_tab_session') !== '1') {
            await sbClient.auth.signOut({ scope: 'local' });
            localStorage.removeItem('zynkos_user');
        }
    } catch (_) {}
    const { data: { session } } = await sbClient.auth.getSession();
    if (session && session.user) {
        let prevStoredUser = null;
        try { prevStoredUser = JSON.parse(localStorage.getItem('zynkos_user') || 'null'); } catch (_) { prevStoredUser = null; }
        let profile = null;
        const fullCols = 'username, display_name, zynk_email, phone_number, wallpaper, avatar_preset, avatar_url, is_admin, xp, z_credits, bio, frame, name_color, text_color, role, quests, owned_items';
        const oldCols = 'username, display_name, zynk_email, phone_number, wallpaper, avatar_preset, is_admin';
        let res = await sbClient.from('profiles').select(fullCols).eq('id', session.user.id).maybeSingle();
        if (res.error) {
            res = await sbClient.from('profiles').select(oldCols).eq('id', session.user.id).maybeSingle();
        }
        profile = res.data;

        const metaName = session.user.user_metadata && session.user.user_metadata.username;
        const emailName = String(session.user.email || '').split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') || 'user';
        let uname = String(profile?.username || metaName || emailName).toLowerCase().replace(/[^a-z0-9_]/g, '') || 'user';
        let phone = profile?.phone_number;
        if (!phone) {
            phone = await generateUniqueZynkPhone();
            let upserted = false;
            for (let attempt = 0; attempt < 12 && !upserted; attempt++) {
                const candidate = attempt === 0 ? uname : `${uname.slice(0, 15)}_${Math.floor(1000 + Math.random() * 9000)}`;
                const { error: upsertErr } = await sbClient.from('profiles').upsert({
                    id: session.user.id,
                    username: candidate,
                    display_name: profile?.display_name || metaName || candidate,
                    zynk_email: `${candidate}@zynkos.me`,
                    phone_number: phone
                });
                if (!upsertErr) {
                    uname = candidate;
                    upserted = true;
                    const fresh = await sbClient.from('profiles').select(fullCols).eq('id', session.user.id).maybeSingle();
                    if (!fresh.error && fresh.data) profile = fresh.data;
                    else profile = { ...(profile || {}), username: candidate, phone_number: phone, zynk_email: `${candidate}@zynkos.me` };
                } else if (upsertErr.code !== '23505') {
                    break;
                } else if (String(upsertErr.message || '').toLowerCase().includes('phone')) {
                    phone = await generateUniqueZynkPhone();
                }
            }
        }

        const role = profile?.role || (profile?.is_admin ? 'admin' : 'member');
        currentUser = {
            id: session.user.id,
            email: session.user.email || '',
            username: uname,
            display_name: profile?.display_name || uname,
            zynk_email: profile?.zynk_email || `${uname.toLowerCase()}@zynkos.me`,
            phone_number: phone,
            avatar_preset: profile?.avatar_preset || 'grad-blue',
            avatar_url: profile?.avatar_url || '',
            frame: profile?.frame || profile?.avatar_preset || 'grad-blue',
            name_color: profile?.name_color || 'default',
            text_color: profile?.text_color || 'default',
            bio: profile?.bio || '',
            xp: Number(profile?.xp) || 0,
            z_credits: profile?.z_credits == null ? 100 : (Number(profile.z_credits) || 0),
            owned_items: Array.isArray(profile?.owned_items) ? profile.owned_items : [],
            quests: (profile?.quests && typeof profile.quests === 'object') ? profile.quests : {},
            role,
            is_admin: Boolean(profile?.is_admin) || STAFF_ROLES.includes(role)
        };
        try {
            let extra = await sbClient.from('profiles').select('storage_gb, custom_badges, levelup_style, banned_until, ban_permanent, banned_reason, muted_until, mute_permanent, mute_reason, warnings').eq('id', session.user.id).maybeSingle();
            if (extra.error) extra = await sbClient.from('profiles').select('storage_gb, custom_badges').eq('id', session.user.id).maybeSingle();
            if (!extra.error && extra.data) {
                currentUser.storage_gb = extra.data.storage_gb == null ? 20 : Number(extra.data.storage_gb);
                currentUser.custom_badges = Array.isArray(extra.data.custom_badges) ? extra.data.custom_badges : [];
                currentUser.levelup_style = extra.data.levelup_style || 'gold';
                currentUser.ban_permanent = Boolean(extra.data.ban_permanent);
                currentUser.banned_until = extra.data.banned_until || null;
                currentUser.banned_reason = extra.data.banned_reason || '';
                currentUser.mute_permanent = Boolean(extra.data.mute_permanent);
                currentUser.muted_until = extra.data.muted_until || null;
                currentUser.mute_reason = extra.data.mute_reason || '';
                currentUser.warnings = Array.isArray(extra.data.warnings) ? extra.data.warnings : [];
            }
        } catch (_) {}
        try {
            const dres = await sbClient.from('profiles').select('daily').eq('id', session.user.id).maybeSingle();
            if (!dres.error && dres.data && dres.data.daily && typeof dres.data.daily === 'object') currentUser.daily = dres.data.daily;
        } catch (_) {}
        currentUser.storage_gb = Math.max(20, Number(currentUser.storage_gb) || 20);
        if (!Array.isArray(currentUser.custom_badges)) currentUser.custom_badges = [];
        if (typeof currentUser.ban_permanent !== 'boolean') currentUser.ban_permanent = false;
        if (typeof currentUser.mute_permanent !== 'boolean') currentUser.mute_permanent = false;
        if (!Array.isArray(currentUser.warnings)) currentUser.warnings = [];
        if (typeof modUserActiveBan === 'function' && modUserActiveBan(currentUser)) {
            const banInfo = { permanent: Boolean(currentUser.ban_permanent), until: currentUser.banned_until || null, reason: currentUser.banned_reason || '' };
            if (typeof enforceBannedAccount === 'function') await enforceBannedAccount(banInfo);
            return;
        }
        localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
        if (profile?.wallpaper) {
            if (typeof window.applyWallpaperClass === 'function') {
                window.applyWallpaperClass(profile.wallpaper);
            } else {
                document.body.className = profile.wallpaper;
            }
            localStorage.setItem('zynkos_wall', profile.wallpaper);
        }
        if (typeof setAuthGate === 'function') setAuthGate(false);
        syncAccountAndSecurityUI();
        updateAppGates();
        if (typeof onProfileLoaded === 'function') onProfileLoaded();
        if (prevStoredUser && prevStoredUser.id === currentUser.id && typeof applyStoredProfileChanges === 'function') {
            const storedSnapshot = prevStoredUser;
            setTimeout(() => { try { applyStoredProfileChanges(storedSnapshot, currentUser); } catch (_) {} }, 700);
        }
        await loadDmDirectory();
        await loadUserGroups();
        initChatThreads();
        await loadConversations();
        selectChatThread('ch:general', '# general');
        loadZynkMail(activeMailBox);
        subscribeToRealtime();
        if (window.ZynkUpdates && typeof window.ZynkUpdates.refresh === 'function') { try { window.ZynkUpdates.refresh(); } catch (_) {} }
        if (typeof pullFilesFromCloud === 'function') { try { pullFilesFromCloud(); } catch (_) {} }
        if (sessionStorage.getItem('zynkos_reset_pending') === '1') {
            sessionStorage.removeItem('zynkos_reset_pending');
            setTimeout(() => { if (typeof window.showResetPasswordScreen === 'function') window.showResetPasswordScreen(); }, 30);
        }
    } else {
        enterSignedOutUi();
    }
}

async function hydrateSupabaseSession() {
    if (!sbClient) await ensureSupabaseClient();
    if (!sbClient) { console.error('ZynkOS: Supabase client missing; cannot hydrate session.'); return; }
    if (hydratePromise) return hydratePromise;
    hydratePromise = hydrateSupabaseSessionInner()
        .catch((err) => {
            console.error('ZynkOS sign-in hydrate failed:', err);
            if (!currentUser) {
                if (typeof window.setGateMessage === 'function') window.setGateMessage(friendlyAuthError(err));
                enterSignedOutUi();
            }
        })
        .finally(() => { hydratePromise = null; if (typeof window.finishBoot === 'function') window.finishBoot(); });
    return hydratePromise;
}

window.supabaseAuthAction = async function(isSignUp, identifier, password, username, options) {
    const source = options && options.source === 'gate' ? 'gate' : 'settings';
    const errBox = document.getElementById(source === 'gate' ? 'gate-message' : 'auth-error');
    const submitBtn = document.getElementById(source === 'gate' ? 'gate-submit-btn' : 'auth-submit-btn');
    const setMsg = (text, kind = 'error') => {
        if (source === 'gate' && typeof window.setGateMessage === 'function') {
            window.setGateMessage(text, kind);
            return;
        }
        if (!errBox) return;
        errBox.textContent = text || '';
        errBox.style.color = kind === 'success' ? '#34d399' : '';
        errBox.classList.toggle('hidden', !text);
    };
    setMsg('');
    if (submitBtn) submitBtn.disabled = true;
    if (!sbClient) await ensureSupabaseClient();
    if (!sbClient) {
        setMsg('Sign-in service could not load. Check your internet connection, turn off ad blockers for this site, then refresh the page.');
        if (submitBtn) submitBtn.disabled = false;
        return;
    }

    try {
        if (isSignUp) {
            const cleanUser = String(username || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
            if (!/^[a-z0-9_]{3,20}$/.test(cleanUser)) throw new Error('Username must be 3 to 20 characters. Use letters, numbers or underscore.');
            if (password.length < 6) throw new Error('Password must have at least 6 characters.');
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) throw new Error('Enter a real email address. We send the verification link there.');

            const email = identifier.trim().toLowerCase();
            const { data, error } = await sbClient.auth.signUp({
                email,
                password,
                options: {
                    data: { username: cleanUser, display_name: String(username).trim() },
                    emailRedirectTo: authRedirectUrl()
                }
            });
            if (error) throw error;

            if (data.session && data.user) {
                sessionStorage.setItem('zynkos_tab_session', '1');
                sessionStorage.removeItem('zynkos_pending_email');
                if (typeof setAuthGate === 'function') setAuthGate(false);
                await hydrateSupabaseSession();
                triggerNotification('ZynkOS ID', `Created ${cleanUser}@zynkos.me`, 'settings');
            } else if (data.user) {
                sessionStorage.setItem('zynkos_pending_email', email);
                if (source === 'gate') {
                    if (typeof window.showGateVerificationMessage === 'function') window.showGateVerificationMessage(email);
                } else {
                    if (isSignUpMode) toggleAuthMode();
                    const idInput = document.getElementById('auth-email');
                    if (idInput) idInput.value = identifier;
                    setMsg(`Account created. Open the link we sent to ${email}, then sign in.`, 'success');
                }
            } else {
                throw new Error('Account could not be created. Try again.');
            }
        } else {
            const { data, error } = await signInWithIdentifier(identifier, String(password || ''));
            if (error) throw error;
            if (data && data.user) {
                sessionStorage.setItem('zynkos_tab_session', '1');
                sessionStorage.removeItem('zynkos_pending_email');
                sessionStorage.removeItem('zynkos_unlocked');
                await hydrateSupabaseSession();
                if (currentUser && currentUser.id) triggerNotification('ZynkOS ID', `Welcome back, ${currentUser.display_name || 'friend'}`, 'settings');
            } else {
                throw new Error('Sign-in failed. Check your username and password.');
            }
        }
    } catch (err) {
        const msg = friendlyAuthError(err);
        setMsg(msg);
        if (source === 'gate' && msg.toLowerCase().includes('verify your email')) {
            const r = document.getElementById('gate-resend-btn');
            if (r) r.classList.remove('hidden');
        }
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
};

window.resendVerificationEmail = async function() {
    const input = document.getElementById('gate-identifier');
    const typed = input ? input.value.trim() : '';
    const email = (typed || sessionStorage.getItem('zynkos_pending_email') || '').toLowerCase();
    const btn = document.getElementById('gate-resend-btn');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (typeof window.setGateMessage === 'function') window.setGateMessage('Type your email in the sign-up form first, then press Resend.');
        return;
    }
    if (btn) btn.disabled = true;
    try {
        const { error } = await sbClient.auth.resend({
            type: 'signup',
            email,
            options: { emailRedirectTo: authRedirectUrl() }
        });
        if (error) throw error;
        if (typeof window.setGateMessage === 'function') window.setGateMessage(`Verification email sent again to ${email}.`, 'success');
    } catch (err) {
        if (typeof window.setGateMessage === 'function') window.setGateMessage(friendlyAuthError(err));
    } finally {
        if (btn) btn.disabled = false;
    }
};

window.requestPasswordReset = async function(identifier) {
    if (!sbClient) await ensureSupabaseClient();
    if (!sbClient) throw new Error('Sign-in service could not load. Check your internet connection, then refresh the page.');
    const raw = String(identifier || '').trim();
    if (!raw) throw new Error('Type your account email or username first.');
    const clean = raw.toLowerCase();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
    let email = null;
    if (looksLikeEmail && !clean.endsWith('@zynkos.me')) {
        email = clean;
    } else {
        try {
            const { data, error } = await sbClient.rpc('zynkos_recovery_email', { p_identifier: raw });
            if (!error && data) {
                const found = String(data).trim().toLowerCase();
                if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(found)) email = found;
            }
        } catch (_) {}
        if (!email) throw new Error('Could not find that username. Type the real email of your account, or run the latest supabase-setup.sql.');
    }
    const { error } = await sbClient.auth.resetPasswordForEmail(email, { redirectTo: authResetRedirectUrl() });
    if (error) throw error;
    return { ok: true, email };
};

window.submitBanAppeal = async function(payload) {
    if (!sbClient) await ensureSupabaseClient();
    if (!sbClient) throw new Error('Sign-in service could not load. Check your internet connection, then refresh the page.');
    const p = payload || {};
    const identifier = String(p.identifier || '').trim();
    const message = String(p.message || '').trim().slice(0, 1000);
    const contact = String(p.contact || '').trim().slice(0, 120);
    if (!identifier) throw new Error('Type your username or the email on your account first.');
    if (message.length < 5) throw new Error('Write a short message for the staff.');
    const { data, error } = await sbClient.rpc('submit_ban_appeal', {
        p_identifier: identifier,
        p_message: message,
        p_contact: contact
    });
    if (error) {
        const msg = String(error.message || '');
        if (error.code === 'PGRST202' || msg.toLowerCase().includes('submit_ban_appeal')) throw new Error('Ban appeals need the latest supabase-setup.sql. Run it in Supabase, then try again.');
        throw new Error(msg || 'Could not send the appeal. Try again.');
    }
    return data || { ok: true };
};

window.verifyAccountPassword = async function(password) {
    if (!sbClient) return { ok: false, error: 'Sign-in service is not connected.' };
    if (!currentUser) return { ok: false, error: 'Sign in first.' };
    let email = String(currentUser.email || '').trim().toLowerCase();
    if (!email) {
        try {
            const { data } = await sbClient.auth.getSession();
            email = String((data && data.session && data.session.user && data.session.user.email) || '').trim().toLowerCase();
        } catch (_) {}
    }
    if (!email) return { ok: false, error: 'This account has no email for password checks.' };
    if (!password) return { ok: false, error: 'Type your account password first.' };
    try {
        const { error } = await sbClient.auth.signInWithPassword({ email, password: String(password) });
        if (error) {
            const msg = friendlyAuthError(error);
            return { ok: false, error: msg.toLowerCase().includes('wrong') ? 'Wrong password. Try again.' : msg };
        }
        return { ok: true };
    } catch (err) {
        return { ok: false, error: friendlyAuthError(err) };
    }
};

window.supabaseSignOutAction = async function() {
    if (typeof endActiveCall === 'function') {
        try { endActiveCall(false); } catch (_) {}
    }
    try { await sbClient.auth.signOut(); } catch (_) {}
    try { sessionStorage.removeItem('zynkos_tab_session'); } catch (_) {}
    enterSignedOutUi();
};


function linkifyText(str) {
    const escaped = escapeHtml(str || '');
    return escaped.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}

function formatChatText(str) {
    let text = escapeHtml(String(str || ''));
    const slots = [];
    const stash = (html) => { slots.push(html); return '\u0000' + (slots.length - 1) + '\u0000'; };
    text = text.replace(/```([\s\S]+?)```/g, (m, code) => stash('<pre class="md-pre"><code>' + code.replace(/^\n+|\n+$/g, '') + '</code></pre>'));
    text = text.replace(/`([^`\n]+)`/g, (m, code) => stash('<code class="md-code">' + code + '</code>'));
    text = text.replace(/(https?:\/\/[^\s<]+)/g, (m, url) => stash('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>'));
    text = text.replace(/\|\|([\s\S]+?)\|\|/g, (m, inner) => '<span class="md-spoiler" role="button" tabindex="0" title="Tap to reveal spoiler" onclick="this.classList.toggle(\'revealed\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.classList.toggle(\'revealed\');}">' + inner + '</span>');
    text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__([^_\n]+)__/g, '<u>$1</u>');
    text = text.replace(/~~([^~\n]+)~~/g, '<s>$1</s>');
    text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    text = text.replace(/(^|[^_])_([^_\n]+)_(?!_)/g, '$1<em>$2</em>');
    text = text.split('\n').map(line => {
        if (/^###\s+/.test(line)) return '<div class="md-h3">' + line.replace(/^###\s+/, '') + '</div>';
        if (/^##\s+/.test(line)) return '<div class="md-h2">' + line.replace(/^##\s+/, '') + '</div>';
        if (/^#\s+/.test(line)) return '<div class="md-h1">' + line.replace(/^#\s+/, '') + '</div>';
        if (/^&gt;\s?/.test(line)) return '<blockquote class="md-quote">' + line.replace(/^&gt;\s?/, '') + '</blockquote>';
        return line;
    }).join('<br>');
    text = text.replace(/\u0000(\d+)\u0000/g, (m, i) => slots[Number(i)] || '');
    text = text.replace(/@([a-zA-Z0-9_]+)/g, (m, name) => {
        const u = (directoryUsers || []).find(x => (x.username || '').toLowerCase() === name.toLowerCase());
        if (!u) return m;
        return '<span class="chat-mention">@' + escapeHtml(name) + '</span>';
    });
    return text;
}
async function deleteOwnMessage(id, groupEl) {
    if (!currentUser || !id) return;
    if (!(await uiConfirm({ title: 'Delete Message', message: 'Delete this message?', okText: 'Delete', danger: true }))) return;
    playUiTap();
    try {
        const { error } = await sbClient.from('messages').delete().eq('id', id).eq('user_id', currentUser.id);
        if (error) { triggerNotification('zMessages', 'Could not delete the message.', 'messages'); return; }
        if (groupEl && groupEl.parentNode) groupEl.remove();
        seenMessageIds.delete(id);
        sendChatBroadcast('chat-delete', { id: id });
    } catch (_) { triggerNotification('zMessages', 'Could not delete the message.', 'messages'); }
}

let chatReplyTarget = null;
function startChatReply(msgId) {
    const group = document.querySelector('.msg-group[data-msg-id="' + msgId + '"]');
    if (!group || !group._msg) return;
    const msg = group._msg;
    const isMine = currentUser && msg.user_id === currentUser.id;
    const p = msg.profiles || {};
    const name = isMine ? 'You' : (p.display_name || p.username || 'User');
    chatReplyTarget = { id: msg.id, user_id: msg.user_id, senderName: name, excerpt: (msg.content || '[image]').slice(0, 90) };
    const bar = document.getElementById('chat-reply-bar');
    const txt = document.getElementById('chat-reply-text');
    if (txt) txt.textContent = 'Replying to ' + name + ': ' + chatReplyTarget.excerpt;
    if (bar) bar.classList.remove('hidden');
    const inp = document.getElementById('chat-input');
    if (inp) inp.focus();
}
function cancelChatReply() {
    chatReplyTarget = null;
    const bar = document.getElementById('chat-reply-bar');
    if (bar) bar.classList.add('hidden');
}
let lastPingTs = 0;
function pingMessageUser(userId, name, excerpt) {
    if (!currentUser || !userId || userId === currentUser.id) return;
    const now = Date.now();
    if (now - lastPingTs < 3000) { triggerNotification('Slowmode Active', 'Wait a moment before pinging again', 'messages'); return; }
    lastPingTs = now;
    playUiTap();
    sendChatBroadcast('ping', {
        to: userId,
        from: currentUser.id,
        fromName: currentUser.display_name || currentUser.username || 'Someone',
        excerpt: String(excerpt || '').slice(0, 120),
        at: Date.now()
    });
    triggerNotification('Ping sent', 'You pinged ' + (name || 'this user') + '.', 'messages');
}
function renderReactionBar(group, msg) {
    const reactions = (msg.reactions && typeof msg.reactions === 'object') ? msg.reactions : {};
    const entries = Object.keys(reactions).filter(k => Array.isArray(reactions[k]) && reactions[k].length);
    let bar = group.querySelector('.msg-reactions');
    if (!entries.length) { if (bar) bar.remove(); return; }
    if (!bar) {
        bar = document.createElement('div');
        bar.className = 'msg-reactions';
        const col = group.querySelector('.msg-col');
        if (!col) return;
        col.appendChild(bar);
    }
    bar.innerHTML = entries.map(e => {
        const list = reactions[e];
        const mine = currentUser && list.indexOf(currentUser.id) >= 0;
        return `<button type="button" class="msg-reaction-chip ${mine ? 'mine' : ''}" data-emoji="${escapeHtml(e)}">${escapeHtml(e)} <span>${list.length}</span></button>`;
    }).join('');
    bar.querySelectorAll('.msg-reaction-chip').forEach(btn => {
        btn.onclick = () => toggleMessageReaction(msg.id, btn.dataset.emoji);
    });
}
async function toggleMessageReaction(msgId, emoji) {
    if (!currentUser || !currentUser.id || !msgId || !emoji) return;
    const group = document.querySelector('.msg-group[data-msg-id="' + msgId + '"]');
    if (!group || !group._msg) return;
    const msg = group._msg;
    const reactions = Object.assign({}, (msg.reactions && typeof msg.reactions === 'object') ? msg.reactions : {});
    const list = Array.isArray(reactions[emoji]) ? reactions[emoji].slice() : [];
    const idx = list.indexOf(currentUser.id);
    if (idx >= 0) list.splice(idx, 1); else list.push(currentUser.id);
    if (list.length) reactions[emoji] = list; else delete reactions[emoji];
    msg.reactions = reactions;
    renderReactionBar(group, msg);
    let ok = false;
    try {
        const { error } = await sbClient.from('messages').update({ reactions: reactions }).eq('id', msgId);
        ok = !error;
    } catch (_) {}
    if (!ok) {
        triggerNotification('zMessages', 'Reactions need the latest supabase-setup.sql patch.', 'messages');
        return;
    }
    sendChatBroadcast('chat-update', { id: msgId, reactions: reactions });
}
function applyMessageUpdate(payload) {
    if (!payload || !payload.id) return;
    const group = document.querySelector('.msg-group[data-msg-id="' + payload.id + '"]');
    if (!group || !group._msg) return;
    if (payload.reactions && typeof payload.reactions === 'object') {
        group._msg.reactions = payload.reactions;
        renderReactionBar(group, group._msg);
    }
}
let emojiData = null;
let emojiLoadPromise = null;
let emojiActiveCat = 0;
let emojiPickerTarget = null;
const EMOJI_FALLBACK = [
    { name: 'Smileys & Emotion', emojis: ['😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩','😘','😗','☺️','😚','😙','🥲','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶','😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🤮','🤧','🥵','🥶','🥴','😵','🤯','🤠','🥳','🥸','😎','🤓','🧐','😕','😟','🙁','😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈','👿','💀','💩','🤡','👹','👺','👻','👽','👾','🤖'].map(e => ({ emoji: e, name: '' })) },
    { name: 'Gestures & People', emojis: ['👍','👎','👌','🤌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👋','🤚','🖐️','✋','🖖','👏','🙌','🤲','🤝','🙏','💪','🦾','🖕','✍️','💅','👀','👁️','👄','👅','👂','👃','🧠','🫀','👤','👥','🗣️','👶','🧒','👦','👧','🧑','👨','👩','🧓','👴','👵','🙈','🙉','🙊','👑','🎩','🎓','💍','💼','🧢','🪖'].map(e => ({ emoji: e, name: '' })) },
    { name: 'Animals & Nature', emojis: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙉','🐔','🐧','🐦','🐤','🦆','🦅','🦉','🦇','🐺','🐗','🐴','🦄','🐝','🐛','🦋','🐌','🐞','🐜','🪰','🪲','🪳','🦂','🕷️','🕸️','🐢','🐍','🦎','🦖','🦕','🐙','🦑','🦐','🦞','🦀','🐡','🐠','🐟','🐬','🐳','🐋','🦈','🐊','🐅','🐆','🦓','🦍','🦧','🐘','🦛','🦏','🐪','🐫','🦒','🦘','🐃','🐂','🐄','🐎','🐖','🐏','🐑','🦙','🐐','🦌','🐕','🐩','🦮','🐈','🪶','🐓','🦃','🦤','🦚','🦜','🦢','🦩','🕊️','🐇','🦝','🦨','🦡','🦫','🦦','🦥','🐁','🐀','🐿️','🦔','🌵','🎄','🌲','🌳','🌴','🪵','🌱','🌿','☘️','🍀','🎍','🎋','🍃','🍂','🍁','🍄','🐚','🪨','🌾','💐','🌷','🌹','🥀','🌺','🌸','🌼','🌻','🌞','🌝','🌚','🌙','⭐','🌟','✨','⚡','🔥','💥','☄️','🌈','☀️','⛅','☁️','🌧️','⛈️','🌨️','❄️','☃️','⛄','🌊','💧','💦'].map(e => ({ emoji: e, name: '' })) },
    { name: 'Food & Drink', emojis: ['🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍈','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🍆','🥑','🥦','🥬','🥒','🌶️','🫑','🌽','🥕','🫒','🧄','🧅','🥔','🍠','🥐','🥯','🍞','🥖','🥨','🧀','🥚','🍳','🧈','🥞','🧇','🥓','🥩','🍗','🍖','🦴','🌭','🍔','🍟','🍕','🫓','🥪','🥙','🧆','🌮','🌯','🫔','🥗','🥘','🫕','🍝','🍜','🍲','🍛','🍣','🍱','🥟','🦪','🍤','🍙','🍚','🍘','🍥','🥠','🥮','🍢','🍡','🍧','🍨','🍦','🥧','🧁','🍰','🎂','🍮','🍭','🍬','🍫','🍿','🍩','🍪','🌰','🥜','🍯','🥛','🍼','☕','🫖','🍵','🧃','🥤','🧋','🍶','🍺','🍻','🥂','🍷','🥃','🍸','🍹','🧉','🍾'].map(e => ({ emoji: e, name: '' })) },
    { name: 'Travel & Places', emojis: ['🚗','🚕','🚙','🚌','🚎','🏎️','🚓','🚑','🚒','🚐','🛻','🚚','🚛','🚜','🛵','🏍️','🛺','🚲','🛴','🛹','🚨','🚔','🚍','🚘','🚖','🚡','🚠','🚟','🚃','🚋','🚞','🚝','🚄','🚅','🚈','🚂','🚆','🚇','🚊','🚉','✈️','🛫','🛬','🛩️','💺','🛰️','🚀','🛸','🚁','🛶','⛵','🚤','🛥️','🛳️','⛴️','🚢','⚓','🏝️','🏖️','🏜️','🌋','⛰️','🏔️','🗻','🏕️','⛺','🏠','🏡','🏘️','🏚️','🏗️','🏭','🏢','🏬','🏣','🏤','🏥','🏦','🏨','🏪','🏫','🏩','💒','🏛️','⛪','🕌','🕍','🛕','🕋','⛲','⛩️','🛤️','🛣️','🗾','🎑','🏞️','🌅','🌄','🌠','🎇','🎆','🌇','🌆','🏙️','🌃','🌌','🌉','🌁'].map(e => ({ emoji: e, name: '' })) },
    { name: 'Activities & Objects', emojis: ['⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱','🪀','🏓','🏸','🏒','🏑','🥍','🏏','🪃','🥅','⛳','🪁','🏹','🎣','🤿','🥊','🥋','🎽','🛹','🛼','🛷','⛸️','🥌','🎿','⛷️','🏂','🪂','🏋️','🤼','🤸','⛹️','🤺','🤾','🏌️','🏇','🧘','🏄','🏊','🤽','🚣','🧗','🚵','🚴','🏆','🥇','🥈','🥉','🏅','🎖️','🎗️','🎫','🎟️','🎪','🤹','🎭','🩰','🎨','🎬','🎤','🎧','🎼','🎹','🥁','🪘','🎷','🎺','🎸','🪕','🎻','🎲','♟️','🎯','🎳','🎮','🎰','🧩','💻','🖥️','🖨️','⌨️','🖱️','🖲️','💽','💾','💿','📀','📱','📲','☎️','📞','📟','📠','🔋','🔌','💡','🔦','🕯️','🪔','🧯','🛢️','💸','💵','💴','💶','💷','🪙','💰','💳','💎','⚖️','🪜','🧰','🪛','🔧','🔨','⚒️','🛠️','⛏️','🪚','🔩','⚙️','🪤','🧱','⛓️','🧲','🔫','💣','🧨','🪓','🔪','🗡️','⚔️','🛡️'].map(e => ({ emoji: e, name: '' })) },
    { name: 'Symbols', emojis: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','☮️','✝️','☪️','🕉️','☸️','✡️','🔯','🕎','☯️','☦️','🛐','⛎','♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓','🆔','⚛️','🉑','☢️','☣️','📴','📳','🈶','🈚','🈸','🈺','🈷️','✴️','🆚','💮','🉐','㊙️','㊗️','🈴','🈵','🈹','🈲','🅰️','🅱️','🆎','🆑','🅾️','🆘','❌','⭕','🛑','⛔','📛','🚫','💯','💢','♨️','🚷','🚯','🚳','🚱','🔞','📵','🚭','❗','❕','❓','❔','‼️','⁉️','🔅','🔆','〽️','⚠️','🚸','🔱','⚜️','🔰','♻️','✅','🈯','💹','❇️','✳️','❎','🌐','💠','Ⓜ️','🌀','💤','🏧','🚾','♿','🅿️','🛗','🈳','🈂️','🛂','🛃','🛄','🛅','🚹','🚺','🚼','🚻','🚮','🎦','📶','🈁','🔣','ℹ️','🔤','🔡','🔠','🆖','🆗','🆙','🆒','🆕','🆓','0️⃣','1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟','🔢','#️⃣','*️⃣','⏏️','▶️','⏸️','⏯️','⏹️','⏺️','⏭️','⏮️','⏩','⏪','⏫','⏬','◀️','🔼','🔽','➡️','⬅️','⬆️','⬇️','↗️','↘️','↙️','↖️','↕️','↔️','↪️','↩️','⤴️','⤵️','🔀','🔁','🔂','🔄','🔃'].map(e => ({ emoji: e, name: '' })) }
];
async function loadEmojiData() {
    if (emojiData) return emojiData;
    if (emojiLoadPromise) return emojiLoadPromise;
    emojiLoadPromise = (async () => {
        const urls = [
            'https://fastly.jsdelivr.net/npm/unicode-emoji-json@0.8.0/data-by-group.json',
            'https://unpkg.com/unicode-emoji-json@0.8.0/data-by-group.json'
        ];
        for (const url of urls) {
            try {
                const res = await fetch(url);
                if (!res.ok) continue;
                const json = await res.json();
                if (Array.isArray(json) && json.length) {
                    emojiData = json.map(g => ({ name: g.name || 'Emoji', emojis: (g.emojis || []).filter(e => e && e.emoji).map(e => ({ emoji: e.emoji, name: e.name || '' })) })).filter(g => g.emojis.length);
                    if (emojiData.length) return emojiData;
                }
            } catch (_) {}
        }
        emojiData = EMOJI_FALLBACK;
        return emojiData;
    })();
    return emojiLoadPromise;
}
function renderEmojiCats() {
    const cats = document.getElementById('emoji-cats');
    if (!cats || !emojiData) return;
    cats.innerHTML = emojiData.map((g, i) => `<button type="button" class="emoji-cat-btn ${i === emojiActiveCat ? 'active' : ''}" data-cat="${i}">${escapeHtml(g.name)}</button>`).join('');
    cats.querySelectorAll('.emoji-cat-btn').forEach(btn => {
        btn.onclick = () => { emojiActiveCat = Number(btn.dataset.cat) || 0; renderEmojiCats(); renderEmojiGrid(); };
    });
}
function renderEmojiGrid() {
    const grid = document.getElementById('emoji-grid');
    if (!grid || !emojiData) return;
    const q = (document.getElementById('emoji-search')?.value || '').trim().toLowerCase();
    let items = [];
    if (q) {
        emojiData.forEach(g => g.emojis.forEach(e => {
            if ((e.name || '').toLowerCase().includes(q) || e.emoji === q) items.push(e);
        }));
    } else {
        const g = emojiData[emojiActiveCat] || emojiData[0];
        items = g ? g.emojis : [];
    }
    if (!items.length) { grid.innerHTML = '<div class="emoji-empty">No emoji matches that search.</div>'; return; }
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    items.forEach(e => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'emoji-cell';
        b.textContent = e.emoji;
        b.title = e.name || e.emoji;
        b.onclick = () => pickEmoji(e.emoji);
        frag.appendChild(b);
    });
    grid.appendChild(frag);
}
async function openEmojiPicker(mode, msgId) {
    playUiTap();
    emojiPickerTarget = mode === 'react' ? { type: 'react', msgId: msgId } : { type: 'composer' };
    const modal = document.getElementById('emoji-picker-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    const search = document.getElementById('emoji-search');
    if (search) search.value = '';
    emojiActiveCat = 0;
    const cats = document.getElementById('emoji-cats');
    if (cats) cats.innerHTML = '';
    const grid = document.getElementById('emoji-grid');
    if (grid) grid.innerHTML = '<div class="emoji-empty">Loading all emojis…</div>';
    await loadEmojiData();
    renderEmojiCats();
    renderEmojiGrid();
    if (search) search.focus();
}
function closeEmojiPicker() {
    const modal = document.getElementById('emoji-picker-modal');
    if (modal) modal.classList.add('hidden');
    emojiPickerTarget = null;
}
function pickEmoji(emoji) {
    const target = emojiPickerTarget;
    closeEmojiPicker();
    if (!target) return;
    if (target.type === 'react') { toggleMessageReaction(target.msgId, emoji); return; }
    const inp = document.getElementById('chat-input');
    if (inp) { inp.value += emoji; inp.focus(); if (typeof autoGrowChatInput === 'function') autoGrowChatInput(); }
}
window.openEmojiPicker = openEmojiPicker;
window.closeEmojiPicker = closeEmojiPicker;
window.cancelChatReply = cancelChatReply;

function refreshOwnChatAvatars() {
    if (!currentUser) return;
    const pfp = currentUser.avatar_url || '';
    const name = currentUser.display_name || currentUser.username || 'Z';
    const initial = String(name)[0].toUpperCase();
    document.querySelectorAll('#chat-stream .msg-group.mine .msg-avatar').forEach(el => {
        if (pfp) {
            el.style.backgroundImage = 'url(' + pfp + ')';
            el.classList.add('has-pfp');
            el.textContent = '';
        } else {
            el.style.backgroundImage = '';
            el.classList.remove('has-pfp');
            el.textContent = el.dataset.initial || initial;
        }
    });
}
window.refreshOwnChatAvatars = refreshOwnChatAvatars;

function refreshChatIdentityForUser(userId, patch) {
    if (!userId || !patch) return;
    const safeId = String(userId).replace(/["\\]/g, '');
    document.querySelectorAll('#chat-stream .msg-group .msg-avatar[data-uid="' + safeId + '"]').forEach(el => {
        if ('avatar_url' in patch) {
            const pfp = patch.avatar_url || '';
            if (pfp) {
                el.style.backgroundImage = 'url(' + pfp + ')';
                el.classList.add('has-pfp');
                el.textContent = '';
            } else {
                el.style.backgroundImage = '';
                el.classList.remove('has-pfp');
                el.textContent = el.dataset.initial || '?';
            }
        }
        if (patch.frame && typeof safeFrame === 'function') {
            Array.from(el.classList).forEach(c => { if (c.startsWith('grad-') || c.startsWith('fr-')) el.classList.remove(c); });
            el.classList.add(safeFrame(patch.frame));
        }
    });
    document.querySelectorAll('#chat-stream .msg-group .msg-sender[data-uid="' + safeId + '"]').forEach(el => {
        if (patch.display_name) el.textContent = patch.display_name;
    });
}
window.refreshChatIdentityForUser = refreshChatIdentityForUser;

function sendIdentityBroadcast() {
    if (typeof sbClient === 'undefined' || !sbClient || !currentUser || !currentUser.id) return;
    try {
        const ch = setupProfileChannel();
        if (!ch) return;
        const msg = {
            type: 'broadcast',
            event: 'profile',
            payload: {
                kind: 'identity', targetId: '*', from: currentUser.id, at: Date.now(),
                avatar_url: currentUser.avatar_url || '', avatar_preset: currentUser.avatar_preset || '',
                frame: currentUser.frame || '', display_name: currentUser.display_name || '',
                username: currentUser.username || '', name_color: currentUser.name_color || '',
                text_color: currentUser.text_color || ''
            }
        };
        if (profileChannelReady) ch.send(msg); else profileChannelQueue.push(msg);
    } catch (_) {}
}
window.sendIdentityBroadcast = sendIdentityBroadcast;

function setThreadUnreadDot(threadKey, show) {
    if (show) chatUnreadThreads.add(threadKey); else chatUnreadThreads.delete(threadKey);
    const dot = document.getElementById('dot-' + threadKey);
    if (dot) dot.classList.toggle('hidden', !show);
}

function sendChatBroadcast(event, payload) {
    if (!chatSubscription) return;
    const msg = { type: 'broadcast', event: event, payload: payload };
    if (!chatChannelReady) { chatBroadcastQueue.push(msg); return; }
    try { chatSubscription.send(msg); } catch (_) {}
}

function appendMessageBubble(msg) {
    const stream = document.getElementById('chat-stream');
    if (!stream || !msg) return null;
    if (msg.id && stream.querySelector('.msg-group[data-msg-id="' + msg.id + '"]')) return null;
    const isMine = currentUser && msg.user_id === currentUser.id;
    const p = (isMine && currentUser) ? currentUser : (msg.profiles || {});
    const senderName = p.display_name || p.username || 'User';
    const timeStr = new Date(msg.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const imgHtml = msg.image_url ? `<img class="msg-img" src="${escapeHtml(msg.image_url)}" alt="Attachment">` : '';
    const textCls = typeof textColorClass === 'function' ? textColorClass(p.text_color) : '';
    const textHtml = msg.content ? `<div class="msg-text ${textCls}">${formatChatText(msg.content)}</div>` : '';
    const frame = typeof safeFrame === 'function' ? safeFrame(p.frame || p.avatar_preset) : 'grad-blue';
    const pfp = p.avatar_url || (isMine ? (currentUser && currentUser.avatar_url) : '') || '';
    const avatarHasPfp = !!pfp;
    const nc = typeof nameColorClass === 'function' ? nameColorClass(p.name_color) : '';
    const roleChip = typeof roleChipHtml === 'function' ? roleChipHtml(p.role || 'member') : '';
    const lvChip = typeof levelChipHtml === 'function' ? levelChipHtml(p.xp || 0) : '';
    const initial = String(senderName)[0].toUpperCase();
    const uid = escapeHtml(msg.user_id);
    const reply = (msg.reply_to && typeof msg.reply_to === 'object') ? msg.reply_to : null;
    const replyHtml = reply ? `<div class="msg-reply-quote"><b>↩ ${escapeHtml(reply.name || 'Reply')}</b><span>${escapeHtml(String(reply.excerpt || '').slice(0, 140))}</span></div>` : '';
    const actHtml = msg.id ? `<span class="msg-actions">${!isMine ? '<button type="button" class="msg-act-btn msg-ping-btn" title="Ping this user">Ping</button>' : ''}<button type="button" class="msg-act-btn msg-reply-btn" title="Reply to this message">Reply</button><button type="button" class="msg-act-btn msg-react-btn" title="React with an emoji">React</button></span>` : '';

    const group = document.createElement('div');
    group.className = `msg-group ${isMine ? 'mine' : 'theirs'}`;
    if (msg.id) group.dataset.msgId = msg.id;
    group._msg = msg;
    group.innerHTML = `
        <div class="msg-row">
            <div class="msg-avatar profile-avatar ${frame}${avatarHasPfp ? ' has-pfp' : ''}" data-uid="${uid}" data-initial="${escapeHtml(initial)}" onclick="openUserProfile('${uid}')" style="cursor:pointer;${avatarHasPfp ? 'background-image:url(' + escapeHtml(pfp) + ');' : ''}" title="View profile">${avatarHasPfp ? '' : escapeHtml(initial)}</div>
            <div class="msg-col">
                <div class="msg-meta">
                    ${!isMine ? `<span class="msg-sender ${nc}" data-uid="${uid}" onclick="openUserProfile('${uid}')">${escapeHtml(senderName)}</span>` : ''}
                    ${roleChip}${lvChip}
                </div>
                <div class="msg-bubble">${replyHtml}${textHtml}${imgHtml}</div>
                <div class="msg-time">${timeStr}${(!isMine && msg.id) ? ' <button class="msg-report-btn" title="Report message" aria-label="Report message"><i class="fi fi-rr-flag"></i> Report</button>' : ''}${(isMine && msg.id) ? ' <button class="msg-report-btn msg-del-btn" title="Delete message">Delete</button>' : ''}${actHtml}</div>
            </div>
        </div>
    `;
    if (isMine && msg.id) {
        const del = group.querySelector('.msg-del-btn');
        if (del) del.onclick = () => deleteOwnMessage(msg.id, group);
    }
    if (!isMine && msg.id) {
        const flag = group.querySelector('.msg-report-btn');
        if (flag) {
            flag.onclick = () => {
                if (typeof openReportModal !== 'function') return;
                openReportModal({
                    type: 'message',
                    targetId: msg.id,
                    targetUserId: msg.user_id,
                    targetName: senderName,
                    excerpt: (msg.content || '[image]').slice(0, 140)
                });
            };
        }
        const pingBtn = group.querySelector('.msg-ping-btn');
        if (pingBtn) pingBtn.onclick = () => pingMessageUser(msg.user_id, senderName, msg.content || '[image]');
    }
    const replyBtn = group.querySelector('.msg-reply-btn');
    if (replyBtn) replyBtn.onclick = () => startChatReply(msg.id);
    const reactBtn = group.querySelector('.msg-react-btn');
    if (reactBtn) reactBtn.onclick = () => openEmojiPicker('react', msg.id);
    renderReactionBar(group, msg);
    stream.appendChild(group);
    stream.scrollTop = stream.scrollHeight;
    return group;
}

function toggleDmPicker() {
    playUiTap();
    document.getElementById('dm-picker-drawer').classList.toggle('hidden');
}

function toggleGroupCreator() {
    playUiTap();
    document.getElementById('group-creator-box').classList.toggle('hidden');
}

async function loadDmDirectory() {
    if (!currentUser || !zynkCloudConnected) return;
    const order = { ascending: true };
    let { data } = await sbClient
        .from('profiles')
        .select('id, username, display_name, phone_number, avatar_preset, avatar_url, frame, name_color, text_color, role, xp, bio')
        .order('username', order)
        .limit(100);
    if (!data) {
        const legacy = await sbClient
            .from('profiles')
            .select('id, username, display_name, phone_number')
            .order('username', order)
            .limit(100);
        data = legacy.data;
    }

    directoryUsers = data || [];
    const totalMembers = directoryUsers.length;
    const heading = document.getElementById('dm-picker-heading');
    if (heading) heading.textContent = `People & Direct Messages (${totalMembers} ZynkOS Members)`;

    const pickerList = document.getElementById('dm-users-list');
    const groupChecks = document.getElementById('group-member-checkboxes');
    const mailPills = document.getElementById('mail-directory-pills');
    pickerList.innerHTML = '';
    if (groupChecks) groupChecks.innerHTML = '';
    if (mailPills) mailPills.innerHTML = '';

    directoryUsers.filter(u => u.id !== currentUser.id).forEach(u => {
        const label = u.display_name || u.username;
        const btn = document.createElement('button');
        btn.className = 'ch-pill';
        btn.textContent = `@${u.username}`;
        btn.onclick = () => {
            document.getElementById('dm-picker-drawer').classList.add('hidden');
            ensureThreadTab(`dm:${u.id}`, `@${label}`);
            selectChatThread(`dm:${u.id}`, `@${label}`);
        };
        pickerList.appendChild(btn);

        if (groupChecks) {
            const lbl = document.createElement('label');
            lbl.className = 'ch-pill';
            lbl.style.cursor = 'pointer';
            lbl.innerHTML = `<input type="checkbox" value="${u.id}" style="accent-color:#0a84ff;"> @${escapeHtml(u.username)}`;
            groupChecks.appendChild(lbl);
        }

        if (mailPills) {
            const mailBtn = document.createElement('button');
            mailBtn.type = 'button';
            mailBtn.className = 'ch-pill';
            mailBtn.textContent = `@${u.username}`;
            mailBtn.onclick = () => {
                document.getElementById('mail-to').value = `${u.username.toLowerCase()}@zynkos.me`;
            };
            mailPills.appendChild(mailBtn);
        }
    });

    if (typeof loadPhoneDirectory === 'function') loadPhoneDirectory();
}

function chatThreadKind(threadKey) {
    if (threadKey.startsWith('ch:')) return 'channel';
    if (threadKey.startsWith('grp:')) return 'group';
    return 'dm';
}

function chatThreadDisplayName(threadKey) {
    const kind = chatThreadKind(threadKey);
    const info = chatThreadInfo[threadKey] || {};
    if (kind === 'channel') return '# ' + threadKey.slice(3);
    let label = info.label || '';
    if (!label) {
        const raw = threadKey.slice(threadKey.indexOf(':') + 1);
        if (kind === 'dm') {
            const u = directoryUsers.find(x => x.id === raw);
            label = u ? (u.display_name || u.username || 'User') : 'User';
        } else {
            label = 'Group Chat';
        }
    }
    return kind === 'dm' ? label.replace(/^@/, '') : label;
}

function ensureThreadTab(threadKey, label) {
    const kind = chatThreadKind(threadKey);
    const prev = chatThreadInfo[threadKey] || {};
    let clean = label || prev.label || '';
    if (kind === 'channel') clean = '# ' + threadKey.slice(3);
    else if (kind === 'dm' && clean && !clean.startsWith('@')) clean = '@' + clean;
    if (!clean) clean = kind === 'group' ? 'Group Chat' : kind === 'dm' ? '@User' : threadKey;
    chatThreadInfo[threadKey] = { ...prev, label: clean, kind };
    if (kind !== 'channel' && !chatThreadLast[threadKey]) {
        chatThreadLast[threadKey] = { preview: kind === 'group' ? 'Group chat' : 'New conversation', ts: Date.now() };
    }
    renderChatThreadList();
}

function chatThreadTimeLabel(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    if (d.getFullYear() === now.getFullYear()) return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: '2-digit' });
}

function updateThreadPreview(threadKey, msg, silent) {
    if (!threadKey || !msg) return;
    const mine = Boolean(currentUser && msg.user_id === currentUser.id);
    let text = String(msg.content || '').replace(/\s+/g, ' ').trim();
    if (!text && msg.image_url) text = 'Image';
    if (!text) text = 'Message';
    if (text.length > 88) text = text.slice(0, 88) + '\u2026';
    const parsed = msg.created_at ? new Date(msg.created_at).getTime() : Date.now();
    const ts = isFinite(parsed) ? parsed : Date.now();
    const prev = chatThreadLast[threadKey];
    if (!prev || ts >= (prev.ts || 0)) {
        chatThreadLast[threadKey] = { preview: (mine ? 'You: ' : '') + text, ts };
    }
    if (!silent) renderChatThreadList();
}

function chatThreadRow(threadKey) {
    const kind = chatThreadKind(threadKey);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'imsg-row';
    btn.dataset.thread = threadKey;
    const displayName = chatThreadDisplayName(threadKey);
    btn.title = displayName;
    let avatarHtml = '';
    if (kind === 'channel') {
        const ch = threadKey.slice(3);
        const ico = ch === 'announcements' ? '<i class="fi fi-rr-megaphone"></i>' : '#';
        avatarHtml = `<span class="imsg-avatar imsg-avatar-channel">${ico}</span>`;
    } else if (kind === 'group') {
        avatarHtml = '<span class="imsg-avatar imsg-avatar-group"><i class="fi fi-rr-users"></i></span>';
    } else {
        const peerId = threadKey.slice(3);
        const u = directoryUsers.find(x => x.id === peerId);
        const nm = displayName || 'User';
        const initial = String(nm || 'U')[0].toUpperCase();
        const frame = typeof safeFrame === 'function' ? safeFrame(u?.frame || u?.avatar_preset) : 'grad-blue';
        const pfp = (u && u.avatar_url) || '';
        avatarHtml = `<span class="imsg-avatar profile-avatar ${frame}${pfp ? ' has-pfp' : ''}"${pfp ? ' style="background-image:url(' + escapeHtml(pfp) + ');"' : ''}>${pfp ? '' : escapeHtml(initial)}</span>`;
    }
    const last = chatThreadLast[threadKey] || {};
    const preview = last.preview || (kind === 'channel' ? 'Public channel' : kind === 'group' ? 'Group chat' : 'New conversation');
    const time = chatThreadTimeLabel(last.ts);
    const unread = chatUnreadThreads.has(threadKey) ? '' : 'hidden';
    btn.innerHTML = `${avatarHtml}<span class="imsg-row-text"><b>${escapeHtml(displayName)}</b><small>${escapeHtml(preview)}</small></span><span class="imsg-row-side"><span class="imsg-row-time">${escapeHtml(time)}</span><span class="unread-dot ${unread}" id="dot-${escapeHtml(threadKey)}"></span></span>`;
    btn.onclick = () => selectChatThread(threadKey, displayName);
    return btn;
}

function chatSectionLabel(title, icon) {
    const el = document.createElement('div');
    el.className = 'imsg-section-title';
    el.innerHTML = (icon ? `<i class="fi ${icon}"></i>` : '') + `<span>${escapeHtml(title)}</span>`;
    return el;
}

function renderChatThreadList() {
    const bar = document.getElementById('chat-threads-bar');
    if (!bar) return;
    const scroll = bar.scrollTop;
    bar.innerHTML = '';
    bar.appendChild(chatSectionLabel('Pinned Channels', 'fi-rr-thumbtack'));
    CHAT_PINNED_CHANNELS.filter(ch => typeof isSiteChannelEnabled !== 'function' || isSiteChannelEnabled(ch)).forEach(ch => {
        const key = `ch:${ch}`;
        if (!chatThreadInfo[key]) chatThreadInfo[key] = { label: `# ${ch}`, kind: 'channel' };
        bar.appendChild(chatThreadRow(key));
    });
    const dms = Object.keys(chatThreadInfo).filter(k => chatThreadKind(k) === 'dm').sort((a, b) => (chatThreadLast[b]?.ts || 0) - (chatThreadLast[a]?.ts || 0));
    bar.appendChild(chatSectionLabel('Direct Messages', 'fi-rr-comment'));
    if (dms.length) dms.forEach(k => bar.appendChild(chatThreadRow(k)));
    else {
        const empty = document.createElement('div');
        empty.className = 'imsg-empty';
        empty.textContent = 'No direct messages yet. Tap the pencil to start a chat.';
        bar.appendChild(empty);
    }
    const groups = Object.keys(chatThreadInfo).filter(k => chatThreadKind(k) === 'group').sort((a, b) => (chatThreadLast[b]?.ts || 0) - (chatThreadLast[a]?.ts || 0));
    if (groups.length) {
        bar.appendChild(chatSectionLabel('Group Chats', 'fi-rr-users'));
        groups.forEach(k => bar.appendChild(chatThreadRow(k)));
    }
    bar.scrollTop = scroll;
    bar.querySelectorAll('.imsg-row').forEach(btn => btn.classList.toggle('active', btn.dataset.thread === activeThread));
}

function initChatThreads() {
    CHAT_PINNED_CHANNELS.forEach(ch => {
        const key = `ch:${ch}`;
        chatThreadInfo[key] = { label: `# ${ch}`, kind: 'channel' };
    });
    renderChatThreadList();
}

function channelDisabledNotice(threadKey) {
    if (threadKey.startsWith('ch:') && typeof isSiteChannelEnabled === 'function' && !isSiteChannelEnabled(threadKey.slice(3))) {
        triggerNotification('zMessages', `# ${threadKey.slice(3)} is turned off by the site settings.`, 'messages');
        return true;
    }
    if (threadKey.startsWith('dm:') && typeof isSiteFeatureEnabled === 'function' && !isSiteFeatureEnabled('dms')) {
        triggerNotification('zMessages', 'Direct messages are turned off by the site settings.', 'messages');
        return true;
    }
    return false;
}

function closeChatPane() {
    const appWin = document.getElementById('app-messages');
    if (appWin) appWin.classList.remove('chat-open');
    playUiTap();
}

async function loadConversations() {
    initChatThreads();
    if (!currentUser || !currentUser.id || typeof sbClient === 'undefined' || !sbClient) return;
    if (typeof zynkCloudConnected !== 'undefined' && !zynkCloudConnected) return;
    const me = currentUser.id;
    const seen = new Set();
    const handle = (m) => {
        if (!m) return;
        let key = null;
        if (m.group_id) key = `grp:${m.group_id}`;
        else if (m.channel === 'dm' || m.recipient_id) {
            let peer = null;
            if (m.user_id === me) peer = m.recipient_id;
            else if (m.recipient_id === me) peer = m.user_id;
            if (!peer || peer === me) return;
            key = `dm:${peer}`;
            if (!chatThreadInfo[key]) {
                const u = directoryUsers.find(x => x.id === peer);
                chatThreadInfo[key] = { label: u ? `@${u.display_name || u.username || 'User'}` : '@User', kind: 'dm' };
            }
        } else if (CHAT_PINNED_CHANNELS.includes(m.channel)) {
            key = `ch:${m.channel}`;
        }
        if (!key || seen.has(key)) return;
        seen.add(key);
        updateThreadPreview(key, m, true);
    };
    try {
        const cols = 'id, user_id, channel, recipient_id, group_id, content, image_url, created_at';
        const tasks = [
            sbClient.from('messages').select(cols).eq('channel', 'dm').or(`user_id.eq.${me},recipient_id.eq.${me}`).order('created_at', { ascending: false }).limit(120)
        ];
        if (userGroups.length) {
            tasks.push(sbClient.from('messages').select(cols).in('group_id', userGroups.map(g => g.id)).order('created_at', { ascending: false }).limit(120));
        }
        tasks.push(sbClient.from('messages').select(cols).in('channel', CHAT_PINNED_CHANNELS).is('recipient_id', null).is('group_id', null).order('created_at', { ascending: false }).limit(80));
        const results = await Promise.all(tasks);
        results.forEach(r => { if (!r.error) (r.data || []).forEach(handle); });
    } catch (_) {}
    renderChatThreadList();
}

function refreshMessagesApp() {
    initChatThreads();
    if (currentUser && currentUser.id) loadConversations();
}

async function loadUserGroups() {
    if (!currentUser || !zynkCloudConnected) return;
    const { data } = await sbClient
        .from('chat_groups')
        .select('id, name, member_ids')
        .contains('member_ids', [currentUser.id])
        .order('created_at', { ascending: false });

    userGroups = data || [];
    userGroups.forEach(g => ensureThreadTab(`grp:${g.id}`, g.name));
}

async function createNewGroupChat() {
    if (!currentUser) return;
    const nameInput = document.getElementById('new-group-name');
    const groupName = nameInput.value.trim();
    if (!groupName) return;

    const checked = Array.from(document.querySelectorAll('#group-member-checkboxes input:checked')).map(el => el.value);
    const members = Array.from(new Set([currentUser.id, ...checked]));

    playUiTap();
    const { data, error } = await sbClient
        .from('chat_groups')
        .insert({ name: groupName, created_by: currentUser.id, member_ids: members })
        .select()
        .single();

    if (error || !data) {
        triggerNotification('zMessages', 'Could not create group chat', 'messages');
        return;
    }

    nameInput.value = '';
    document.querySelectorAll('#group-member-checkboxes input:checked').forEach(el => { el.checked = false; });
    document.getElementById('group-creator-box').classList.add('hidden');
    document.getElementById('dm-picker-drawer').classList.add('hidden');
    userGroups.unshift(data);
    ensureThreadTab(`grp:${data.id}`, data.name);
    selectChatThread(`grp:${data.id}`, data.name);
}

function openAddGroupMembers() {
    if (!activeThread.startsWith('grp:') || !currentUser) return;
    const grp = userGroups.find(g => g.id === activeThread.slice(4));
    if (!grp) return;
    playUiTap();
    const members = Array.isArray(grp.member_ids) ? grp.member_ids : [];
    const others = directoryUsers.filter(u => !members.includes(u.id) && u.id !== currentUser.id);
    const old = document.getElementById('add-members-modal');
    if (old) old.remove();
    const modal = document.createElement('div');
    modal.className = 'profile-modal';
    modal.id = 'add-members-modal';
    modal.innerHTML = `<div class="profile-modal-card"><button class="profile-modal-close" onclick="document.getElementById('add-members-modal').remove()" aria-label="Close">×</button><div class="modal-body-pad" style="display:flex;flex-direction:column;gap:12px;"><h3 style="font-size:20px;font-weight:800;">Add People</h3><p class="dim-text">Add ZynkOS members to <b>${escapeHtml(grp.name || 'this group')}</b>.</p><div class="dm-users-list" id="add-members-list" style="max-height:220px;overflow-y:auto;">${others.length ? others.map(u => `<label class="ch-pill" style="cursor:pointer;"><input type="checkbox" value="${escapeHtml(u.id)}" style="accent-color:#0a84ff;"> @${escapeHtml(u.username || 'user')}</label>`).join('') : '<span class="mini-note">Everyone is already in this group.</span>'}</div><button class="ios-btn full" onclick="addMembersToActiveGroup()">Add to Group</button></div></div>`;
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
}

async function addMembersToActiveGroup() {
    if (!activeThread.startsWith('grp:') || !currentUser) return;
    const groupId = activeThread.slice(4);
    const grp = userGroups.find(g => g.id === groupId);
    if (!grp) return;
    const picked = Array.from(document.querySelectorAll('#add-members-list input:checked')).map(el => el.value);
    const modal = document.getElementById('add-members-modal');
    if (!picked.length) { triggerNotification('zMessages', 'Pick at least one person first', 'messages'); return; }
    const nextMembers = Array.from(new Set([...(grp.member_ids || []), ...picked]));
    playUiTap();
    const { error } = await sbClient.from('chat_groups').update({ member_ids: nextMembers }).eq('id', groupId);
    if (error) { triggerNotification('zMessages', 'Could not add members. Run latest SQL patch first.', 'messages'); return; }
    grp.member_ids = nextMembers;
    if (modal) modal.remove();
    triggerNotification('zMessages', `Added ${picked.length} ${picked.length === 1 ? 'person' : 'people'} to ${grp.name}`, 'messages');
    if (activeThread === `grp:${groupId}`) document.getElementById('msg-member-count').textContent = `${nextMembers.length} Group Members`;
}

async function renameActiveGroup() {
    if (!activeThread.startsWith('grp:')) return;
    const groupId = activeThread.slice(4);
    const grp = userGroups.find(g => g.id === groupId);
    const nextName = await uiPrompt({ title: 'Rename Group', message: 'Enter a new name for this group chat.', value: grp?.name || 'Group Chat', placeholder: 'Group name', okText: 'Rename' });
    if (!nextName || !nextName.trim()) return;

    const cleanName = nextName.trim();
    const { error } = await sbClient.from('chat_groups').update({ name: cleanName }).eq('id', groupId);
    if (!error) {
        if (grp) grp.name = cleanName;
        ensureThreadTab(activeThread, cleanName);
        document.getElementById('msg-header-title').textContent = cleanName;
        triggerNotification('zMessages', `Renamed group to ${cleanName}`, 'messages');
    } else {
        triggerNotification('zMessages', 'Could not rename group. Run the latest SQL patch first.', 'messages');
    }
}

async function loadThreadMessages(threadKey) {
    if (!zynkCloudConnected) return;
    const stream = document.getElementById('chat-stream');
    stream.innerHTML = '';

    const cols = (legacy) => legacy
        ? 'id, user_id, channel, recipient_id, group_id, content, image_url, created_at, profiles!messages_user_id_fkey(username, display_name)'
        : 'id, user_id, channel, recipient_id, group_id, content, image_url, created_at, reply_to, reactions, profiles!messages_user_id_fkey(username, display_name, avatar_preset, avatar_url, frame, name_color, text_color, role, xp)';

    const runQuery = (legacy) => {
        const baseQuery = () => sbClient
            .from('messages')
            .select(cols(legacy))
            .order('created_at', { ascending: false })
            .limit(60);
        if (threadKey.startsWith('ch:')) {
            return baseQuery()
                .eq('channel', threadKey.slice(3))
                .is('recipient_id', null)
                .is('group_id', null);
        }
        if (threadKey.startsWith('dm:')) {
            const peerId = threadKey.slice(3);
            return baseQuery().or(`and(user_id.eq.${currentUser.id},recipient_id.eq.${peerId}),and(user_id.eq.${peerId},recipient_id.eq.${currentUser.id})`);
        }
        if (threadKey.startsWith('grp:')) {
            return baseQuery().eq('group_id', threadKey.slice(4));
        }
        return null;
    };

    if (!runQuery(false)) return;
    let { data, error } = await runQuery(false);
    if (error) ({ data, error } = await runQuery(true));
    if (!error && data) {
        data.slice().reverse().forEach(m => appendMessageBubble(m));
        if (data.length) updateThreadPreview(threadKey, data[0]);
    }
}

function selectChatThread(threadKey, label) {
    playUiTap();
    activeThread = threadKey;
    if (typeof cancelChatReply === 'function') cancelChatReply();
    setThreadUnreadDot(threadKey, false);
    ensureThreadTab(threadKey, label || chatThreadDisplayName(threadKey));

    const msgApp = document.getElementById('app-messages');
    if (msgApp) msgApp.classList.add('chat-open');
    const picker = document.getElementById('dm-picker-drawer');
    if (picker) picker.classList.add('hidden');
    document.querySelectorAll('#chat-threads-bar .imsg-row').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.thread === threadKey);
    });

    const title = chatThreadDisplayName(threadKey);
    document.getElementById('msg-header-title').textContent = title;
    const countEl = document.getElementById('msg-member-count');
    const renameBtn = document.getElementById('rename-group-btn');
    renameBtn.classList.toggle('hidden', !threadKey.startsWith('grp:'));
    const addBtn = document.getElementById('add-group-btn');
    if (addBtn) addBtn.classList.toggle('hidden', !threadKey.startsWith('grp:'));

    if (threadKey.startsWith('ch:')) {
        countEl.textContent = `${directoryUsers.length} Channel Members`;
    } else if (threadKey.startsWith('grp:')) {
        const grp = userGroups.find(g => g.id === threadKey.slice(4));
        countEl.textContent = `${grp?.member_ids?.length || 2} Group Members`;
    } else {
        countEl.textContent = 'Direct Message • 2 Members';
    }

    const stream = document.getElementById('chat-stream');
    if (stream) stream.classList.toggle('is-dm', threadKey.startsWith('dm:'));

    const isAnnouncements = threadKey === 'ch:announcements';
    const canPostAnnouncements = currentUser && currentUser.is_admin;
    const composeForm = document.getElementById('chat-compose-form');
    const readonlyBar = document.getElementById('chat-readonly-bar');

    if (isAnnouncements && !canPostAnnouncements) {
        composeForm.classList.add('hidden');
        readonlyBar.classList.remove('hidden');
    } else if (currentUser && currentUser.id) {
        composeForm.classList.remove('hidden');
        readonlyBar.classList.add('hidden');
    }

    document.getElementById('chat-input').placeholder = `zMessage or paste link • ${title}`;
    loadThreadMessages(threadKey);
    if (typeof onPresenceContextChange === 'function') onPresenceContextChange();
}

async function sendChatMessage(e) {
    e.preventDefault();
    if (!currentUser || !currentUser.id) return;
    if (!zynkCloudConnected) {
        triggerNotification('Network Off', 'Turn on ZynkOS Cloud Sync in Settings', 'settings');
        return;
    }
    if (typeof modUserActiveMute === 'function' && modUserActiveMute(currentUser)) {
        triggerNotification('You are muted', typeof muteNoticeText === 'function' ? muteNoticeText() : 'You cannot send messages right now.', 'messages');
        return;
    }

    const input = document.getElementById('chat-input');
    const content = input.value.trim();
    const imageUrl = pendingChatImage;
    if (!content && !imageUrl) return;

    if (content.startsWith('/')) {
        const handled = await handleChatCommand(content);
        if (handled) {
            input.value = '';
            if (typeof autoGrowChatInput === 'function') autoGrowChatInput();
            return;
        }
    }

    if (channelDisabledNotice(activeThread)) return;
    const isPublic = activeThread.startsWith('ch:');
    const isDm = activeThread.startsWith('dm:');
    const isGroup = activeThread.startsWith('grp:');
    const slowMs = isPublic ? 5000 : (isDm ? 1000 : (isGroup ? 2000 : 3000));
    const lastTs = lastChatSendTs[activeThread] || 0;
    const elapsed = Date.now() - lastTs;
    if (elapsed < slowMs) {
        const waitSec = Math.ceil((slowMs - elapsed) / 1000);
        triggerNotification('Slowmode Active', `Wait ${waitSec}s before sending again`, 'messages');
        return;
    }

    playUiTap();

    let payload = { user_id: currentUser.id, channel: 'general', recipient_id: null, group_id: null, content: content || '', image_url: imageUrl };
    if (isPublic) payload.channel = activeThread.slice(3);
    else if (activeThread.startsWith('dm:')) { payload.channel = 'dm'; payload.recipient_id = activeThread.slice(3); }
    else if (activeThread.startsWith('grp:')) { payload.channel = 'group'; payload.group_id = activeThread.slice(4); }

    const error = await insertChatMessage(payload);
    if (error) {
        triggerNotification('zMessages', 'Message blocked by channel rules', 'messages');
        return;
    }
    lastChatSendTs[activeThread] = Date.now();
    input.value = '';
    if (typeof autoGrowChatInput === 'function') autoGrowChatInput();
    clearChatImage();
    cancelChatReply();
    if (typeof qEvent === 'function') qEvent('chat', 1);
    if (typeof awardXp === 'function') awardXp(5, 'Chat message');
}

async function insertChatMessage(payload) {
    let row = payload;
    if (chatReplyTarget) {
        row = Object.assign({}, payload, { reply_to: { id: chatReplyTarget.id, user_id: chatReplyTarget.user_id, name: chatReplyTarget.senderName, excerpt: chatReplyTarget.excerpt } });
    }
    let { data: inserted, error } = await sbClient.from('messages').insert(row).select('id, created_at').single();
    if (error) {
        const fallback = Object.assign({}, payload);
        const retry = await sbClient.from('messages').insert(fallback).select('id, created_at').single();
        inserted = retry.data;
        error = retry.error;
        row = fallback;
    }
    if (error) return error;
    const msg = {
        id: inserted && inserted.id,
        user_id: payload.user_id,
        channel: payload.channel,
        recipient_id: payload.recipient_id,
        group_id: payload.group_id,
        content: payload.content || '',
        image_url: payload.image_url || null,
        created_at: (inserted && inserted.created_at) || new Date().toISOString(),
        reply_to: row.reply_to || null,
        reactions: {},
        profiles: {
            username: currentUser.username,
            display_name: currentUser.display_name,
            avatar_preset: currentUser.avatar_preset,
            frame: currentUser.frame,
            name_color: currentUser.name_color,
            text_color: currentUser.text_color,
            role: currentUser.role,
            xp: currentUser.xp
        }
    };
    handleIncomingChatMessage(msg, true);
    sendChatBroadcast('chat', { message: msg });
    return null;
}

function chatSystemReply(html) {
    const stream = document.getElementById('chat-stream');
    if (!stream) return;
    const div = document.createElement('div');
    div.className = 'msg-cmd';
    div.innerHTML = html;
    stream.appendChild(div);
    stream.scrollTop = stream.scrollHeight;
}

async function sendRawChatMessage(text) {
    if (!currentUser || !currentUser.id || !zynkCloudConnected) return;
    if (typeof modUserActiveMute === 'function' && modUserActiveMute(currentUser)) {
        triggerNotification('You are muted', typeof muteNoticeText === 'function' ? muteNoticeText() : 'You cannot send messages right now.', 'messages');
        return;
    }
    const payload = { user_id: currentUser.id, channel: 'general', recipient_id: null, group_id: null, content: text, image_url: null };
    if (activeThread.startsWith('ch:')) payload.channel = activeThread.slice(3);
    else if (activeThread.startsWith('dm:')) { payload.channel = 'dm'; payload.recipient_id = activeThread.slice(3); }
    else if (activeThread.startsWith('grp:')) { payload.channel = 'group'; payload.group_id = activeThread.slice(4); }
    const error = await insertChatMessage(payload);
    if (error) chatSystemReply('Message blocked by channel rules.');
}

function chatCommandDefs() {
    const role = (typeof currentUser !== 'undefined' && currentUser && currentUser.role) || 'member';
    const isStaff = ['owner', 'admin', 'mod', 'jrmod'].includes(role);
    const isAdmin = ['owner', 'admin'].includes(role) || Boolean(currentUser && currentUser.is_admin);
    const rows = [
        { cmd: '/help', usage: '/help', desc: 'Show this command list' },
        { cmd: '/me', usage: '/me <action>', desc: 'Send an action message' },
        { cmd: '/shrug', usage: '/shrug <text>', desc: 'Add a shrug to your message' },
        { cmd: '/roll', usage: '/roll [NdM]', desc: 'Roll dice (for example /roll 2d6)' },
        { cmd: '/8ball', usage: '/8ball <question>', desc: 'Ask the Magic 8-Ball' },
        { cmd: '/time', usage: '/time', desc: 'Show the current date and time' },
        { cmd: '/whoami', usage: '/whoami', desc: 'Show your role and level' }
    ];
    if (isStaff) rows.push(
        { cmd: '/announce', usage: '/announce <text>', desc: 'Staff: post to #announcements' },
        { cmd: '/warn', usage: '/warn @user <reason>', desc: 'Staff: log a warning' },
        { cmd: '/purge', usage: '/purge', desc: 'Staff: clear your chat view' },
        { cmd: '/pin', usage: '/pin <text>', desc: 'Staff: show a pinned staff note' }
    );
    if (isAdmin) rows.push(
        { cmd: '/role', usage: '/role @user <role>', desc: 'Admin: set a member role' },
        { cmd: '/credits', usage: '/credits @user <n>', desc: 'Admin: give Z-credits' },
        { cmd: '/storage', usage: '/storage @user <gb>', desc: 'Admin: set zCloud storage' }
    );
    return rows;
}
window.chatCommandDefs = chatCommandDefs;

let slashMenuItems = [];
let slashMenuIndex = 0;
let mentionMenuItems = [];
let mentionMenuIndex = 0;
let mentionMenuActive = false;

function hideChatSlashMenu() {
    const menu = document.getElementById('chat-slash-menu');
    if (menu) menu.classList.add('hidden');
    slashMenuItems = [];
    slashMenuIndex = 0;
    mentionMenuItems = [];
    mentionMenuIndex = 0;
    mentionMenuActive = false;
}

function currentMentionToken(input) {
    const val = input.value;
    const caret = (typeof input.selectionStart === 'number') ? input.selectionStart : val.length;
    const before = val.slice(0, caret);
    const m = /(?:^|\s)@([a-z0-9_]*)$/i.exec(before);
    return m ? m[1] : null;
}

function updateChatMentionMenu() {
    const input = document.getElementById('chat-input');
    const menu = document.getElementById('chat-slash-menu');
    if (!input || !menu) return;
    if (!currentUser || !currentUser.id) { hideChatSlashMenu(); return; }
    const token = currentMentionToken(input);
    if (token === null) { hideChatSlashMenu(); return; }
    const typed = token.toLowerCase();
    const list = (directoryUsers || []).filter(u => {
        const un = (u.username || '').toLowerCase();
        const dn = (u.display_name || '').toLowerCase();
        return un.startsWith(typed) || dn.startsWith(typed);
    }).slice(0, 8);
    if (!list.length) { hideChatSlashMenu(); return; }
    const same = list.length === mentionMenuItems.length && list.every((u, i) => mentionMenuItems[i] && mentionMenuItems[i].id === u.id);
    if (!same) { mentionMenuItems = list; mentionMenuIndex = 0; }
    if (mentionMenuIndex >= mentionMenuItems.length) mentionMenuIndex = 0;
    mentionMenuActive = true;
    menu.innerHTML = `<div class="slash-menu-head"><i class="fi fi-rr-at"></i> MENTION SOMEONE</div>` + mentionMenuItems.map((u, i) => `<button type="button" class="slash-item ${i === mentionMenuIndex ? 'active' : ''}" onmousedown="event.preventDefault(); pickChatMention(${i})"><code>@${escapeHtml(u.username || 'user')}</code><span>${escapeHtml(u.display_name || '')}</span></button>`).join('');
    menu.classList.remove('hidden');
}

function pickChatMention(i) {
    const item = mentionMenuItems[i];
    const input = document.getElementById('chat-input');
    if (!item || !input) return;
    const val = input.value;
    const caret = (typeof input.selectionStart === 'number') ? input.selectionStart : val.length;
    const before = val.slice(0, caret);
    const after = val.slice(caret);
    const replaced = before.replace(/@([a-z0-9_]*)$/i, '@' + (item.username || 'user') + ' ');
    input.value = replaced + after;
    input.focus();
    const pos = replaced.length;
    try { input.setSelectionRange(pos, pos); } catch (_) {}
    hideChatSlashMenu();
    if (typeof autoGrowChatInput === 'function') autoGrowChatInput();
    if (typeof playUiTap === 'function') playUiTap();
}

function updateChatSlashMenu() {
    const input = document.getElementById('chat-input');
    const menu = document.getElementById('chat-slash-menu');
    if (!input || !menu) return;
    if (!currentUser || !currentUser.id) { hideChatSlashMenu(); return; }
    if (!/^\//.test(input.value.trimStart())) {
        const token = currentMentionToken(input);
        if (token !== null) { updateChatMentionMenu(); return; }
        hideChatSlashMenu();
        return;
    }
    const m = /^\/([a-z0-9]*)$/i.exec(input.value);
    if (!m) { hideChatSlashMenu(); return; }
    const typed = m[1].toLowerCase();
    const items = chatCommandDefs().filter(c => c.cmd.slice(1).startsWith(typed));
    if (!items.length) { hideChatSlashMenu(); return; }
    const sameList = items.length === slashMenuItems.length && items.every((c, i) => slashMenuItems[i] && slashMenuItems[i].cmd === c.cmd);
    if (!sameList) { slashMenuItems = items; slashMenuIndex = 0; }
    if (slashMenuIndex >= slashMenuItems.length) slashMenuIndex = 0;
    menu.innerHTML = `<div class="slash-menu-head"><i class="fi fi-rr-command"></i> COMMANDS YOU CAN USE</div>` + slashMenuItems.map((c, i) => `<button type="button" class="slash-item ${i === slashMenuIndex ? 'active' : ''}" onmousedown="event.preventDefault(); pickChatSlash(${i})"><code>${escapeHtml(c.usage)}</code><span>${escapeHtml(c.desc)}</span></button>`).join('');
    menu.classList.remove('hidden');
}

function pickChatSlash(i) {
    const item = slashMenuItems[i];
    const input = document.getElementById('chat-input');
    if (!item || !input) return;
    input.value = item.usage + ' ';
    input.focus();
    hideChatSlashMenu();
    if (typeof autoGrowChatInput === 'function') autoGrowChatInput();
    if (typeof playUiTap === 'function') playUiTap();
}

function handleChatSlashKey(e) {
    const menu = document.getElementById('chat-slash-menu');
    if (!menu || menu.classList.contains('hidden')) return false;
    if (mentionMenuActive) {
        if (!mentionMenuItems.length) return false;
        if (e.key === 'ArrowDown') { e.preventDefault(); mentionMenuIndex = (mentionMenuIndex + 1) % mentionMenuItems.length; updateChatMentionMenu(); return true; }
        if (e.key === 'ArrowUp') { e.preventDefault(); mentionMenuIndex = (mentionMenuIndex - 1 + mentionMenuItems.length) % mentionMenuItems.length; updateChatMentionMenu(); return true; }
        if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); pickChatMention(mentionMenuIndex); return true; }
        if (e.key === 'Escape') { e.preventDefault(); hideChatSlashMenu(); return true; }
        return false;
    }
    if (!slashMenuItems.length) return false;
    if (e.key === 'ArrowDown') { e.preventDefault(); slashMenuIndex = (slashMenuIndex + 1) % slashMenuItems.length; updateChatSlashMenu(); return true; }
    if (e.key === 'ArrowUp') { e.preventDefault(); slashMenuIndex = (slashMenuIndex - 1 + slashMenuItems.length) % slashMenuItems.length; updateChatSlashMenu(); return true; }
    if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); pickChatSlash(slashMenuIndex); return true; }
    if (e.key === 'Escape') { e.preventDefault(); hideChatSlashMenu(); return true; }
    return false;
}
window.updateChatSlashMenu = updateChatSlashMenu;
window.handleChatSlashKey = handleChatSlashKey;
window.pickChatSlash = pickChatSlash;
window.pickChatMention = pickChatMention;
window.updateChatMentionMenu = updateChatMentionMenu;

async function handleChatCommand(raw) {
    if (!currentUser || !currentUser.id) return false;
    const trimmed = raw.trim();
    const cmd = (trimmed.split(/\s+/)[0] || '').toLowerCase();
    const rest = trimmed.slice(cmd.length).trim();
    const role = currentUser.role || 'member';
    const isStaff = ['owner', 'admin', 'mod', 'jrmod'].includes(role);
    const isAdmin = ['owner', 'admin'].includes(role) || Boolean(currentUser.is_admin);
    const help = () => {
        const rows = chatCommandDefs();
        chatSystemReply(`<b>Chat commands (${escapeHtml(role)})</b><div class="cmd-help-list">${rows.map(r => `<div><code>${escapeHtml(r.usage)}</code><span>${escapeHtml(r.desc)}</span></div>`).join('')}</div>`);
    };
    const findUser = (name) => directoryUsers.find(u => (u.username || '').toLowerCase() === String(name || '').toLowerCase());
    if (cmd === '/help') { help(); return true; }
    if (cmd === '/me') { if (!rest) { chatSystemReply('Usage: /me <action>'); return true; } await sendRawChatMessage(`*${currentUser.display_name || currentUser.username} ${rest}*`); return true; }
    if (cmd === '/shrug') { await sendRawChatMessage(`${rest ? rest + ' ' : ''}¯\\_(ツ)_/¯`); return true; }
    if (cmd === '/roll') {
        let n = 1, sides = 6;
        const m = /^(\d{1,2})d(\d{1,4})$/i.exec(rest || '');
        if (m) { n = Math.min(10, Number(m[1]) || 1); sides = Math.min(1000, Number(m[2]) || 6); }
        const rolls = [];
        for (let i = 0; i < n; i++) rolls.push(1 + Math.floor(Math.random() * sides));
        chatSystemReply(`<b>${escapeHtml(currentUser.display_name || currentUser.username)}</b> rolled ${rolls.join(' + ')}${n > 1 ? ' = <b>' + rolls.reduce((a, b) => a + b, 0) + '</b>' : ''}`);
        return true;
    }
    if (cmd === '/8ball') {
        const answers = ['Yes.', 'No.', 'Maybe.', 'Ask again later.', 'Definitely.', 'Do not count on it.', 'Very likely.', 'Unclear.'];
        chatSystemReply(`<b>Magic 8-Ball:</b> ${escapeHtml(rest ? answers[Math.floor(Math.random() * answers.length)] : 'Ask a question: /8ball <question>')}`);
        return true;
    }
    if (cmd === '/time') { chatSystemReply(`<b>${escapeHtml(new Date().toLocaleString())}</b>`); return true; }
    if (cmd === '/whoami') { chatSystemReply(`<b>@${escapeHtml(currentUser.username || 'user')}</b> • ${escapeHtml(role)} • Level ${typeof levelInfo === 'function' ? levelInfo(currentUser.xp || 0).level : 1}`); return true; }
    if (cmd === '/purge') { if (!isStaff) { chatSystemReply('You need Moderator or higher to use /purge.'); return true; } document.getElementById('chat-stream').innerHTML = ''; chatSystemReply('Your chat view was cleared.'); return true; }
    if (cmd === '/pin') { if (!isStaff) { chatSystemReply('You need Moderator or higher to use /pin.'); return true; } if (!rest) { chatSystemReply('Usage: /pin <text>'); return true; } chatSystemReply(`<b>Pinned by ${escapeHtml(currentUser.display_name || currentUser.username)}:</b> ${escapeHtml(rest)}`); return true; }
    if (cmd === '/warn') { if (!isStaff) { chatSystemReply('You need Moderator or higher to use /warn.'); return true; } const wm = /^@?([a-z0-9_]+)\s+(.+)$/i.exec(rest); if (!wm) { chatSystemReply('Usage: /warn @user <reason>'); return true; } const target = findUser(wm[1]); if (!target) { chatSystemReply('User not found in the directory.'); return true; } const { data, error } = await sbClient.rpc('staff_moderate', { p_target: target.id, p_action: 'warn', p_reason: wm[2].slice(0, 200), p_minutes: 0, p_permanent: false }); if (!error && typeof sendProfileEvent === 'function') sendProfileEvent(target.id, Object.assign({ kind: 'moderation', action: 'warn', at: Date.now() }, typeof modPickFields === 'function' ? modPickFields(data) : {})); chatSystemReply(error ? 'Could not warn: ' + escapeHtml(error.message || 'error') : `<b>Warning sent</b> to @${escapeHtml(target.username)}: ${escapeHtml(wm[2])}`); return true; }
    if (cmd === '/announce') { if (!isStaff) { chatSystemReply('You need Moderator or higher to use /announce.'); return true; } if (!rest) { chatSystemReply('Usage: /announce <text>'); return true; } const { error } = await sbClient.from('messages').insert({ user_id: currentUser.id, channel: 'announcements', recipient_id: null, group_id: null, content: rest, image_url: null }); chatSystemReply(error ? 'Could not post to #announcements. Only Admins and the Founder can post there.' : 'Announcement posted to #announcements.'); return true; }
    if (cmd === '/role') { if (!isAdmin) { chatSystemReply('You need Admin or Founder to use /role.'); return true; } const m = /^@?([a-z0-9_]+)\s+([a-z]+)$/i.exec(rest); const roles = ['admin', 'mod', 'jrmod', 'beta', 'member']; if (!m || !roles.includes(m[2].toLowerCase())) { chatSystemReply('Usage: /role @user admin|mod|jrmod|beta|member'); return true; } const target = findUser(m[1]); if (!target) { chatSystemReply('User not found in the directory.'); return true; } const { error } = await sbClient.rpc('set_user_role', { p_target: target.id, p_role: m[2].toLowerCase() }); chatSystemReply(error ? 'Could not change the role: ' + escapeHtml(error.message || 'error') : `Role for @${escapeHtml(m[1])} set to ${escapeHtml(m[2].toLowerCase())}.`); return true; }
    if (cmd === '/credits') { if (!isAdmin) { chatSystemReply('You need Admin or Founder to use /credits.'); return true; } const m = /^@?([a-z0-9_]+)\s+(-?\d+)$/i.exec(rest); if (!m) { chatSystemReply('Usage: /credits @user <amount>'); return true; } const target = findUser(m[1]); if (!target) { chatSystemReply('User not found in the directory.'); return true; } const { data, error } = await sbClient.rpc('owner_give_rewards', { p_target: target.id, p_xp: 0, p_credits: parseInt(m[2], 10) }); if (!error && data && typeof data === 'object') { if (typeof sendProfileEvent === 'function') sendProfileEvent(target.id, { kind: 'founder', xp: data.xp, z_credits: data.z_credits }); } chatSystemReply(error ? 'Could not give credits: ' + escapeHtml(error.message || 'error') : `Gave ${escapeHtml(m[2])} Z-credits to @${escapeHtml(m[1])}.`); return true; }
    if (cmd === '/storage') { if (!isAdmin) { chatSystemReply('You need Admin or Founder to use /storage.'); return true; } const m = /^@?([a-z0-9_]+)\s+(\d+)$/i.exec(rest); if (!m) { chatSystemReply('Usage: /storage @user <gb>'); return true; } const target = findUser(m[1]); if (!target) { chatSystemReply('User not found in the directory.'); return true; } const gb = Math.max(20, parseInt(m[2], 10)); const { error } = await sbClient.rpc('owner_set_storage', { p_target: target.id, p_gb: gb }); if (!error && typeof sendProfileEvent === 'function') sendProfileEvent(target.id, { kind: 'founder', storage_gb: gb }); chatSystemReply(error ? 'Could not set storage. Run the latest SQL patch first.' : `Storage for @${escapeHtml(m[1])} set to ${escapeHtml(m[2])} GB.`); return true; }
    chatSystemReply(`Unknown command ${escapeHtml(cmd)}. Type /help for the list.`);
    return true;
}

function toggleMailCompose() {
    playUiTap();
    const composeView = document.getElementById('mail-compose-view');
    const listView = document.getElementById('mail-list-view');
    const btn = document.getElementById('mail-compose-toggle');
    const isOpening = composeView.classList.contains('hidden');

    composeView.classList.toggle('hidden', !isOpening);
    listView.classList.toggle('hidden', isOpening);
    btn.textContent = isOpening ? 'Cancel' : 'Compose';
    if (!isOpening) resetMailAttach();
}

function switchMailBox(box) {
    playUiTap();
    activeMailBox = box;
    document.getElementById('mail-tab-inbox').classList.toggle('active', box === 'inbox');
    document.getElementById('mail-tab-sent').classList.toggle('active', box === 'sent');
    document.getElementById('mail-compose-view').classList.add('hidden');
    document.getElementById('mail-list-view').classList.remove('hidden');
    document.getElementById('mail-compose-toggle').textContent = 'Compose';
    loadZynkMail(box);
}

async function loadZynkMail(box) {
    if (!currentUser || !currentUser.id || !zynkCloudConnected) return;
    const listView = document.getElementById('mail-list-view');
    listView.innerHTML = '';

    let query = sbClient
        .from('mails')
        .select('id, sender_id, recipient_zynk_email, subject, body, image_url, created_at, profiles(username, zynk_email)')
        .order('created_at', { ascending: false })
        .limit(40);

    if (box === 'inbox') query = query.ilike('recipient_zynk_email', currentUser.zynk_email);
    else query = query.eq('sender_id', currentUser.id);

    const { data, error } = await query;
    if (error) {
        listView.innerHTML = `<div class="glass-card center-placeholder"><p class="dim-text">Could not load mail. Check your connection.</p></div>`;
        return;
    }
    if (!data || data.length === 0) {
        listView.innerHTML = `<div class="glass-card center-placeholder"><p class="dim-text">No messages in ${box}.</p></div>`;
        return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'glass-list';

    data.forEach(mail => {
        const peer = box === 'inbox' ? (mail.profiles?.zynk_email || 'user@zynkos.me') : `To: ${mail.recipient_zynk_email}`;
        const timeStr = new Date(mail.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
        const imgHtml = mail.image_url ? `<img class="msg-img" src="${escapeHtml(mail.image_url)}" alt="Attachment">` : '';
        const item = document.createElement('div');
        item.className = 'list-row';
        item.style.flexDirection = 'column';
        item.style.alignItems = 'flex-start';
        item.style.gap = '4px';
        item.innerHTML = `
            <div style="display:flex;justify-content:space-between;width:100%;font-size:13px;color:#60a5fa;font-weight:600;">
                <span>${escapeHtml(peer)}</span>
                <span class="dim-text">${timeStr}</span>
            </div>
            <div style="font-weight:700;font-size:15px;">${escapeHtml(mail.subject)}</div>
            <div class="dim-text msg-bubble" style="background:none;border:none;padding:0;">${formatChatText(mail.body)}</div>
            ${imgHtml}
        `;
        wrapper.appendChild(item);
    });
    listView.appendChild(wrapper);
}

async function sendZynkMail(e) {
    e.preventDefault();
    if (!currentUser || !currentUser.id) return;
    if (!zynkCloudConnected) {
        triggerNotification('Network Off', 'Turn on ZynkOS Cloud Sync in Settings', 'settings');
        return;
    }
    if (typeof modUserActiveMute === 'function' && modUserActiveMute(currentUser)) {
        triggerNotification('You are muted', typeof muteNoticeText === 'function' ? muteNoticeText() : 'You cannot send mail right now.', 'mail');
        return;
    }

    let toAddr = document.getElementById('mail-to').value.trim().toLowerCase();
    if (!toAddr.includes('@')) toAddr += '@zynkos.me';
    const subject = document.getElementById('mail-subject').value.trim();
    const body = document.getElementById('mail-body').value.trim();
    const imageUrl = pendingMailImage;

    if (!/^[a-z0-9._-]+@zynkos\.me$/.test(toAddr)) {
        triggerNotification('ZynkMail', 'Use a ZynkOS address like user@zynkos.me', 'mail');
        return;
    }
    if (!subject || (!body && !imageUrl)) {
        triggerNotification('ZynkMail', 'Add a subject and a message', 'mail');
        return;
    }

    playUiTap();
    const { data: target } = await sbClient
        .from('profiles')
        .select('id')
        .ilike('zynk_email', toAddr)
        .maybeSingle();
    if (!target) {
        triggerNotification('ZynkMail', `No ZynkOS user with ${toAddr}`, 'mail');
        return;
    }

    const { error } = await sbClient.from('mails').insert({
        sender_id: currentUser.id,
        recipient_zynk_email: toAddr,
        subject,
        body: body || '',
        image_url: imageUrl
    });

    if (error) {
        triggerNotification('ZynkMail', 'Could not send email', 'mail');
        return;
    }

    document.getElementById('mail-to').value = '';
    document.getElementById('mail-subject').value = '';
    document.getElementById('mail-body').value = '';
    resetMailAttach();
    switchMailBox('sent');
    triggerNotification('ZynkMail', `Sent to ${toAddr}`, 'mail');
    if (typeof qEvent === 'function') qEvent('mail', 1);
    if (typeof awardXp === 'function') awardXp(15, 'ZynkMail sent');
}

let localCallStream = null;
let peerConn = null;
let activeCallPeerId = null;
let pendingCallCandidates = [];
let callState = 'idle';
let callWithVideo = false;
let callPeerName = '';
let callStartedAt = 0;
let callTimerInt = null;
let pendingIncomingOffer = null;
let pendingIncomingFrom = null;
let pendingIncomingName = '';
let pendingIncomingVideo = false;
let callRingTimer = null;
let callAudioCtx = null;
let phoneActiveTab = 'pad';
let callRecents = [];
try { callRecents = JSON.parse(localStorage.getItem('zynkos_call_recents') || '[]') || []; } catch (_) { callRecents = []; }

function ensureCallAudio() {
    try {
        if (!callAudioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) callAudioCtx = new Ctx();
        }
        if (callAudioCtx && callAudioCtx.state === 'suspended') callAudioCtx.resume();
    } catch (_) {}
    return callAudioCtx;
}

document.addEventListener('pointerdown', () => { if (!callAudioCtx) ensureCallAudio(); else if (callAudioCtx.state === 'suspended') callAudioCtx.resume(); }, { passive: true });

function playRingPulse(kind) {
    if (!soundEnabled) return;
    const ctx = ensureCallAudio();
    if (!ctx) return;
    const vol = (typeof masterVolume === 'number' ? masterVolume : 0.8) * 0.14;
    if (vol <= 0) return;
    const now = ctx.currentTime;
    const note = (freq, start, dur, type) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.03);
    };
    if (kind === 'incoming') {
        for (let i = 0; i < 4; i++) { note(880, now + i * 0.24, 0.2, 'triangle'); note(1174.66, now + i * 0.24 + 0.02, 0.18, 'sine'); }
        note(659.25, now + 1.1, 0.3, 'triangle');
        note(880, now + 1.3, 0.42, 'triangle');
    } else {
        note(440, now, 0.5, 'sine');
        note(480, now + 0.05, 0.5, 'sine');
    }
}

function startRing(kind) {
    stopRing();
    if (kind === 'incoming' && typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([400, 200, 400]); } catch (_) {}
    }
    playRingPulse(kind);
    callRingTimer = setInterval(() => playRingPulse(kind), kind === 'incoming' ? 2000 : 3000);
}

function stopRing() {
    if (callRingTimer) { clearInterval(callRingTimer); callRingTimer = null; }
}

function formatCallTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(r).padStart(2, '0');
}

function startCallTimer() {
    stopCallTimer();
    callStartedAt = Date.now();
    const tick = () => {
        const t = formatCallTime((Date.now() - callStartedAt) / 1000);
        const d = document.getElementById('call-duration');
        if (d) d.textContent = t;
        const di = document.getElementById('di-call-timer');
        if (di) di.textContent = t;
    };
    tick();
    callTimerInt = setInterval(tick, 500);
}

function stopCallTimer() {
    if (callTimerInt) { clearInterval(callTimerInt); callTimerInt = null; }
}

function pushCallRecent(name, video, direction) {
    callRecents.unshift({ name: name || 'Call', video: Boolean(video), direction: direction || 'outgoing', at: Date.now() });
    callRecents = callRecents.slice(0, 30);
    try { localStorage.setItem('zynkos_call_recents', JSON.stringify(callRecents)); } catch (_) {}
    renderPhoneRecents();
}

function phoneSetNumber(num) {
    const numStr = String(num || '');
    const inp = document.getElementById('dial-number-input');
    if (inp) inp.value = numStr;
    const disp = document.getElementById('dial-number-display');
    if (disp) {
        disp.textContent = numStr || 'Enter a number';
        disp.classList.toggle('empty', !numStr);
    }
}

function phoneKey(digit) {
    playUiTap();
    const inp = document.getElementById('dial-number-input');
    const cur = inp ? inp.value : '';
    if (cur.length >= 18) return;
    phoneSetNumber(cur + digit);
}

function phoneKeyDelete() {
    playUiTap();
    const inp = document.getElementById('dial-number-input');
    const cur = inp ? inp.value : '';
    phoneSetNumber(cur.slice(0, -1));
}

function phoneShowTab(tab) {
    playUiTap();
    phoneActiveTab = tab === 'contacts' ? 'contacts' : tab === 'recents' ? 'recents' : 'pad';
    const pad = document.getElementById('phone-pad-view');
    const con = document.getElementById('phone-contacts-view');
    const rec = document.getElementById('phone-recents-view');
    if (pad) pad.classList.toggle('hidden', phoneActiveTab !== 'pad');
    if (con) con.classList.toggle('hidden', phoneActiveTab !== 'contacts');
    if (rec) rec.classList.toggle('hidden', phoneActiveTab !== 'recents');
    ['pad', 'contacts', 'recents'].forEach(t => {
        const b = document.getElementById('phone-tab-' + t);
        if (b) b.classList.toggle('active', t === phoneActiveTab);
    });
    if (phoneActiveTab === 'recents') renderPhoneRecents();
}

function renderPhoneRecents() {
    const list = document.getElementById('phone-recents-list');
    if (!list) return;
    if (!callRecents.length) {
        list.innerHTML = '<div class="list-row dim"><span>No recent calls</span></div>';
        return;
    }
    list.innerHTML = callRecents.map(r => {
        const when = new Date(r.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
        const icon = r.direction === 'missed' ? 'fi-rr-phone-slash' : (r.video ? 'fi-rr-video-camera' : 'fi-rr-phone-call');
        const color = r.direction === 'missed' ? '#ff453a' : '#34d399';
        return `<div class="list-row dim" style="justify-content:space-between;"><span class="row-left"><i class="fi ${icon}" style="color:${color};"></i><span>${escapeHtml(r.name || 'Call')}<br><span class="mini-note">${r.direction === 'missed' ? 'Missed' : r.direction === 'incoming' ? 'Incoming' : 'Outgoing'} • ${escapeHtml(r.video ? 'FaceTime' : 'Voice')} • ${escapeHtml(when)}</span></span></span></div>`;
    }).join('');
}

function updateCallUI() {
    const active = callState === 'outgoing' || callState === 'connecting' || callState === 'connected';
    const idle = document.getElementById('phone-idle-view');
    const scr = document.getElementById('phone-active-view');
    const tabs = document.getElementById('phone-tabs');
    if (idle) idle.classList.toggle('hidden', active);
    if (tabs) tabs.classList.toggle('hidden', active);
    if (scr) scr.classList.toggle('hidden', !active);
    const media = document.getElementById('call-media');
    if (media) media.classList.toggle('video-on', Boolean(callWithVideo));
    const name = callPeerName || 'Call';
    const lbl = document.getElementById('call-peer-label');
    if (lbl) lbl.textContent = name;
    const av = document.getElementById('call-peer-avatar');
    if (av) av.textContent = name.trim() ? name.trim()[0].toUpperCase() : '?';
    const status = document.getElementById('call-status-text');
    if (status) status.textContent = callState === 'outgoing' ? 'Ringing…' : callState === 'connecting' ? 'Connecting…' : callState === 'connected' ? (callWithVideo ? 'FaceTime Video' : 'ZynkOS Voice Call') : 'Calling…';
    const dur = document.getElementById('call-duration');
    if (dur) dur.classList.toggle('hidden', callState !== 'connected');
    const flip = document.getElementById('call-flip-btn');
    if (flip) flip.style.display = callWithVideo ? '' : 'none';
    const header = document.getElementById('phone-header-title');
    if (header) header.textContent = active ? (callWithVideo ? 'FaceTime' : 'Call') : 'Phone';
}

function syncPhoneAppView() {
    loadPhoneDirectory();
    updateCallUI();
    if (phoneActiveTab === 'recents') renderPhoneRecents();
}

function minimizeCall() {
    closeApp();
    if (callState === 'outgoing' || callState === 'connecting' || callState === 'connected') collapseCallToIsland();
}

function collapseCallToIsland() {
    const islandEl = document.getElementById('dynamic-island');
    if (!islandEl) return;
    islandEl.classList.remove('notif-open', 'music-open', 'call-open');
    restoreCallIsland();
}

function restoreCallIsland() {
    const islandEl = document.getElementById('dynamic-island');
    if (!islandEl) return;
    if (callState === 'idle' || callState === 'incoming') {
        islandEl.classList.remove('call-open');
        if (typeof updateIdlePillState === 'function') updateIdlePillState();
        return;
    }
    islandEl.classList.remove('notif-open', 'music-open');
    islandEl.classList.add('live-pill');
    const pill = document.getElementById('di-call-pill');
    if (pill) pill.classList.remove('hidden');
    const nm = document.getElementById('di-call-name');
    if (nm) nm.textContent = callPeerName || 'Call';
    const kicker = document.getElementById('di-call-kicker');
    if (kicker) kicker.textContent = callState === 'connected' ? (callWithVideo ? 'FACETIME' : 'ZYNKOS CALL') : 'CALLING…';
    const sub = document.getElementById('di-call-sub');
    if (sub) sub.textContent = 'Tap the island to open the call screen';
    const di = document.getElementById('di-call-timer');
    if (di) di.textContent = callState === 'connected' ? formatCallTime((Date.now() - callStartedAt) / 1000) : 'Ringing';
    ['di-lens', 'di-mini-art', 'di-mini-eq', 'di-timer-pill'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
}

function expandCallFromIsland() {
    const islandEl = document.getElementById('dynamic-island');
    if (islandEl) islandEl.classList.remove('call-open');
    if (typeof notifTimeout !== 'undefined') clearTimeout(notifTimeout);
    openApp('phone');
    updateCallUI();
}

function markCallConnected() {
    if (callState === 'connected') return;
    callState = 'connected';
    stopRing();
    startCallTimer();
    updateCallUI();
    restoreCallIsland();
}

async function getCallMedia(withVideo) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo ? { facingMode: 'user' } : false });
    localCallStream = stream;
    const lv = document.getElementById('local-call-video');
    if (lv) { lv.srcObject = stream; lv.style.transform = 'scaleX(-1)'; }
    return stream;
}

function showIncomingCall() {
    const ov = document.getElementById('incoming-call-overlay');
    if (!ov) return;
    const nm = document.getElementById('incoming-call-name');
    if (nm) nm.textContent = pendingIncomingName || 'ZynkOS User';
    const sub = document.getElementById('incoming-call-sub');
    if (sub) sub.textContent = pendingIncomingVideo ? 'Incoming FaceTime video call' : 'Incoming ZynkOS voice call';
    const kick = document.getElementById('incoming-call-kicker');
    if (kick) kick.textContent = pendingIncomingVideo ? 'FACETIME' : 'ZYNKOS CALL';
    const av = document.getElementById('incoming-call-avatar');
    if (av) av.textContent = (pendingIncomingName || '?').trim()[0].toUpperCase();
    ov.classList.remove('hidden');
    startRing('incoming');
    restoreCallIsland();
}

function hideIncomingCall() {
    const ov = document.getElementById('incoming-call-overlay');
    if (ov) ov.classList.add('hidden');
}

function loadPhoneDirectory() {
    const list = document.getElementById('phone-contacts-list');
    const full = document.getElementById('phone-contacts-full');
    const others = directoryUsers.filter(u => currentUser && u.id !== currentUser.id);
    const empty = '<div class="list-row dim"><span>No other users online yet</span></div>';
    const rowHtml = (u) => {
        const name = escapeHtml(u.display_name || u.username || 'User');
        const num = escapeHtml(u.phone_number || 'No Number');
        const uid = escapeHtml(u.id);
        const frame = typeof safeFrame === 'function' ? safeFrame(u.frame || u.avatar_preset) : 'grad-blue';
        const pfp = u.avatar_url || '';
        return `<div class="list-row phone-contact-row" style="justify-content:space-between;gap:8px;">
            <span class="row-left" style="gap:10px;"><span class="profile-avatar ${frame}${pfp ? ' has-pfp' : ''}" style="width:32px;height:32px;font-size:13px;${pfp ? 'background-image:url(' + escapeHtml(pfp) + ');' : ''}">${pfp ? '' : escapeHtml(String(name.trim()[0] || '?'))}</span><span><b>${name}</b><br><span class="mini-note">${num}</span></span></span>
            <span style="display:flex;gap:6px;"><button class="ios-circle-btn" style="width:36px;height:36px;background:linear-gradient(180deg,#34d399,#16a34a)" title="Voice call" onclick="callFromContact('${uid}', false)"><i class="fi fi-rr-phone-call"></i></button><button class="ios-circle-btn" style="width:36px;height:36px;background:linear-gradient(180deg,#38bdf8,#2563eb)" title="FaceTime video call" onclick="callFromContact('${uid}', true)"><i class="fi fi-rr-video-camera"></i></button></span>
        </div>`;
    };
    if (list) list.innerHTML = others.length ? others.map(rowHtml).join('') : empty;
    if (full) full.innerHTML = others.length ? others.map(u => `<button class="list-row" onclick="phoneSetNumber('${escapeHtml(u.phone_number || '')}'); phoneShowTab('pad');"><span>${escapeHtml(u.display_name || u.username)}</span><span style="color:#60a5fa;font-weight:600;">${escapeHtml(u.phone_number || 'No Number')}</span></button>`).join('') : empty;
    if (phoneActiveTab === 'recents') renderPhoneRecents();
}

function callFromContact(userId, withVideo) {
    const u = directoryUsers.find(x => x.id === userId);
    if (!u) return;
    phoneSetNumber(u.phone_number || '');
    startZynkCall(withVideo);
}

function sendCallSignal(payload) {
    if (!callChannel || !currentUser) return;
    const msg = { type: 'broadcast', event: 'signal', payload: payload };
    if (!callChannelReady) { callSignalQueue.push(msg); return; }
    try { callChannel.send(msg); } catch (_) { callSignalQueue.push(msg); }
}

function waitForIceGathering(pc) {
    return new Promise((resolve) => {
        if (!pc || pc.iceGatheringState === 'complete') { resolve(); return; }
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            try { pc.removeEventListener('icegatheringstatechange', onState); } catch (_) {}
            resolve();
        };
        const onState = () => { if (pc.iceGatheringState === 'complete') finish(); };
        try { pc.addEventListener('icegatheringstatechange', onState); } catch (_) {}
        setTimeout(finish, 2500);
    });
}

async function createPeerConnection(peerId) {
    peerConn = new RTCPeerConnection({ iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' }
    ] });
    localCallStream.getTracks().forEach(track => peerConn.addTrack(track, localCallStream));
    peerConn.ontrack = (ev) => {
        const stream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
        const rv = document.getElementById('remote-call-video');
        if (rv) {
            if (rv.srcObject !== stream) rv.srcObject = stream;
            rv.muted = true;
            const pr = rv.play();
            if (pr && pr.catch) pr.catch(() => {});
        }
        const ra = document.getElementById('remote-call-audio');
        if (ra) {
            if (ra.srcObject !== stream) ra.srcObject = stream;
            ra.muted = false;
            const pa = ra.play();
            if (pa && pa.catch) pa.catch(() => {});
        }
        if (callState === 'connecting' || callState === 'outgoing') markCallConnected();
    };
    peerConn.onicecandidate = (ev) => {
        if (ev.candidate && callChannel) {
            sendCallSignal({ to: peerId, from: currentUser.id, candidate: ev.candidate });
        }
    };
    peerConn.onconnectionstatechange = () => {
        if (!peerConn) return;
        if (peerConn.connectionState === 'connected') {
            if (callState === 'connecting' || callState === 'outgoing') markCallConnected();
        } else if (peerConn.connectionState === 'failed') {
            triggerNotification('Phone', 'The call could not connect. Try again.', 'phone');
        }
    };
    peerConn.oniceconnectionstatechange = () => {
        if (!peerConn) return;
        if (peerConn.iceConnectionState === 'connected' || peerConn.iceConnectionState === 'completed') {
            if (callState === 'connecting' || callState === 'outgoing') markCallConnected();
        }
    };
}

async function flushPendingCandidates() {
    if (!peerConn || !peerConn.remoteDescription) return;
    const list = pendingCallCandidates.splice(0);
    for (const candidate of list) {
        try { await peerConn.addIceCandidate(new RTCIceCandidate(candidate)); } catch (_) {}
    }
}

async function startZynkCall(withVideo) {
    if (!currentUser) { triggerNotification('Phone', 'Sign in to ZynkOS ID first', 'settings'); return; }
    if (callState !== 'idle') { triggerNotification('Phone', 'You are already in a call', 'phone'); return; }
    const num = document.getElementById('dial-number-input').value.trim();
    let target = directoryUsers.find(u => u.phone_number === num && u.id !== currentUser.id);
    if (!target && num) {
        const digits = num.replace(/\D/g, '').replace(/^1/, '');
        target = directoryUsers.find(u => u.id !== currentUser.id && String(u.phone_number || '').replace(/\D/g, '') === digits && digits.length > 0);
    }
    if (!target) { triggerNotification('Phone', num ? 'Number not found in the ZynkOS Directory' : 'Enter a number or pick a contact', 'phone'); return; }
    if (!callChannel) { triggerNotification('Phone', 'Cloud sync is off. Turn it on in Settings', 'phone'); return; }

    playUiTap();
    callState = 'outgoing';
    callWithVideo = Boolean(withVideo);
    callPeerName = target.display_name || target.username || 'ZynkOS User';
    activeCallPeerId = target.id;
    pendingCallCandidates = [];
    updateCallUI();
    if (callAudioCtx && callAudioCtx.state === 'suspended') callAudioCtx.resume();
    const ownsPhoneView = !document.getElementById('app-phone').classList.contains('hidden');
    if (!ownsPhoneView) openApp('phone');
    updateCallUI();
    startRing('outgoing');
    restoreCallIsland();

    try {
        await getCallMedia(callWithVideo);
        updateCallUI();
        await createPeerConnection(target.id);
        const offer = await peerConn.createOffer();
        await peerConn.setLocalDescription(offer);
        await waitForIceGathering(peerConn);
        sendCallSignal({ to: target.id, from: currentUser.id, fromName: callPeerName, withVideo: Boolean(withVideo), offer: peerConn.localDescription || offer });
        pushCallRecent(callPeerName, withVideo, 'outgoing');
    } catch (e) {
        triggerNotification('Phone', 'Microphone or camera permission denied', 'phone');
        endActiveCall(true);
    }
}

function toggleCallMute() {
    if (!localCallStream) return;
    playUiTap();
    const track = localCallStream.getAudioTracks()[0];
    if (track) {
        track.enabled = !track.enabled;
        const b = document.getElementById('call-mute-btn');
        if (b) {
            b.classList.toggle('off', !track.enabled);
            const sp = b.querySelector('span');
            if (sp) sp.textContent = track.enabled ? 'Mute' : 'Unmuted';
        }
    }
}

function toggleCallCam() {
    if (!localCallStream) return;
    playUiTap();
    const track = localCallStream.getVideoTracks()[0];
    if (track) {
        track.enabled = !track.enabled;
        const b = document.getElementById('call-cam-btn');
        if (b) {
            b.classList.toggle('off', !track.enabled);
            const sp = b.querySelector('span');
            if (sp) sp.textContent = track.enabled ? 'Camera' : 'Cam Off';
        }
    }
}

async function flipCallCamera() {
    if (!localCallStream || !callWithVideo) return;
    playUiTap();
    const track = localCallStream.getVideoTracks()[0];
    if (!track) return;
    try {
        const cur = track.getSettings ? track.getSettings().facingMode : 'user';
        const next = cur === 'environment' ? 'user' : 'environment';
        await track.applyConstraints({ facingMode: next });
        const lv = document.getElementById('local-call-video');
        if (lv) lv.style.transform = next === 'user' ? 'scaleX(-1)' : 'none';
    } catch (_) {}
}

function endActiveCall(notifyPeer = true) {
    const peerId = activeCallPeerId;
    const wasActive = callState !== 'idle';
    if (notifyPeer && peerId && callChannel && currentUser) {
                sendCallSignal({ to: peerId, from: currentUser.id, hangup: true });
    }
    if (peerConn) { try { peerConn.close(); } catch (_) {} peerConn = null; }
    if (localCallStream) { localCallStream.getTracks().forEach(t => { try { t.stop(); } catch (_) {} }); localCallStream = null; }
    pendingCallCandidates = [];
    pendingIncomingOffer = null;
    pendingIncomingFrom = null;
    activeCallPeerId = null;
    callState = 'idle';
    callPeerName = '';
    callWithVideo = false;
    callStartedAt = 0;
    stopRing();
    stopCallTimer();
    hideIncomingCall();
    ['remote-call-video', 'local-call-video', 'remote-call-audio'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.srcObject = null;
    });
    const mute = document.getElementById('call-mute-btn');
    if (mute) { mute.classList.remove('off'); const s = mute.querySelector('span'); if (s) s.textContent = 'Mute'; }
    const cam = document.getElementById('call-cam-btn');
    if (cam) { cam.classList.remove('off'); const s = cam.querySelector('span'); if (s) s.textContent = 'Camera'; }
    updateCallUI();
    const islandEl = document.getElementById('dynamic-island');
    if (islandEl) islandEl.classList.remove('call-open');
    if (typeof updateIdlePillState === 'function') updateIdlePillState();
    return wasActive;
}

function declineIncomingCall() {
    playUiTap();
    if (callState !== 'incoming') { hideIncomingCall(); return; }
    const from = pendingIncomingFrom;
    if (from && callChannel && currentUser) sendCallSignal({ to: from, from: currentUser.id, decline: true });
    pushCallRecent(pendingIncomingName || 'Declined Call', pendingIncomingVideo, 'missed');
    endActiveCall(false);
}

async function acceptIncomingCall() {
    if (callState !== 'incoming' || !pendingIncomingOffer) { hideIncomingCall(); return; }
    playUiTap();
    hideIncomingCall();
    stopRing();
    callState = 'connecting';
    callWithVideo = pendingIncomingVideo;
    const from = pendingIncomingFrom;
    const offer = pendingIncomingOffer;
    callPeerName = pendingIncomingName || 'ZynkOS User';
    activeCallPeerId = from;
    updateCallUI();
    openApp('phone');
    updateCallUI();
    try {
        await getCallMedia(callWithVideo);
        await createPeerConnection(from);
        await peerConn.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingCandidates();
        const answer = await peerConn.createAnswer();
        await peerConn.setLocalDescription(answer);
        await waitForIceGathering(peerConn);
        sendCallSignal({ to: from, from: currentUser.id, answer: peerConn.localDescription || answer });
        pushCallRecent(callPeerName, callWithVideo, 'incoming');
        restoreCallIsland();
    } catch (e) {
        triggerNotification('Phone', 'Microphone or camera permission denied', 'phone');
        if (from && callChannel && currentUser) sendCallSignal({ to: from, from: currentUser.id, hangup: true });
        endActiveCall(false);
    }
}

async function handleIncomingCallSignal(payload) {
    if (!currentUser || payload.to !== currentUser.id) return;

    if (payload.hangup) {
        if (activeCallPeerId === payload.from || callState === 'incoming') {
            triggerNotification('Phone', 'Call ended', 'phone');
            if (callState === 'incoming') pushCallRecent(pendingIncomingName || 'Missed Call', pendingIncomingVideo, 'missed');
            endActiveCall(false);
        }
        return;
    }

    if (payload.decline) {
        if (activeCallPeerId === payload.from && (callState === 'outgoing' || callState === 'connecting')) {
            triggerNotification('Phone', `${callPeerName || 'The person'} declined the call`, 'phone');
            endActiveCall(false);
        }
        return;
    }

    if (payload.busy) {
        if (activeCallPeerId === payload.from && callState === 'outgoing') {
            triggerNotification('Phone', 'The person is on another call', 'phone');
            endActiveCall(false);
        }
        return;
    }

    if (payload.offer) {
        if (callState !== 'idle') {
            sendCallSignal({ to: payload.from, from: currentUser.id, busy: true });
            return;
        }
        pendingIncomingOffer = payload.offer;
        pendingIncomingFrom = payload.from;
        pendingIncomingName = payload.fromName || 'ZynkOS User';
        pendingIncomingVideo = Boolean(payload.withVideo);
        pendingCallCandidates = [];
        callState = 'incoming';
        callPeerName = pendingIncomingName;
        callWithVideo = pendingIncomingVideo;
        activeCallPeerId = payload.from;
        showIncomingCall();
        triggerNotification(pendingIncomingName, pendingIncomingVideo ? 'Incoming FaceTime video call' : 'Incoming ZynkOS voice call', 'phone', true);
        return;
    }

    if (payload.answer && peerConn) {
        if (payload.from !== activeCallPeerId) return;
        await peerConn.setRemoteDescription(new RTCSessionDescription(payload.answer));
        await flushPendingCandidates();
        markCallConnected();
    } else if (payload.candidate) {
        if (payload.from !== activeCallPeerId && payload.from !== pendingIncomingFrom) return;
        if (peerConn && peerConn.remoteDescription) {
            try { await peerConn.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch (_) {}
        } else {
            pendingCallCandidates.push(payload.candidate);
        }
    }
}

function setupProfileChannel() {
    if (profileEventsChannel || typeof sbClient === 'undefined' || !sbClient || !currentUser || !currentUser.id) return profileEventsChannel;
    profileChannelReady = false;
    const ch = sbClient.channel('public:profile-events');
    ch.on('broadcast', { event: 'profile' }, ({ payload }) => {
        if (!payload || !currentUser || payload.from === currentUser.id) return;
        if (typeof handleProfileBroadcast === 'function') handleProfileBroadcast(payload);
    })
    .on('broadcast', { event: 'release' }, ({ payload }) => {
        if (!payload) return;
        if (typeof handleSiteReleaseBroadcast === 'function') handleSiteReleaseBroadcast(payload);
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: 'id=eq.' + currentUser.id }, (payload) => {
        if (payload && payload.new && currentUser && payload.new.id === currentUser.id && typeof handleProfileRowUpdate === 'function') handleProfileRowUpdate(payload.new);
    })
    .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
            profileChannelReady = true;
            const q = profileChannelQueue.splice(0);
            q.forEach(m => { try { ch.send(m); } catch (_) {} });
        }
    });
    profileEventsChannel = ch;
    return ch;
}

function sendSiteReleaseBroadcast(info) {
    if (typeof sbClient === 'undefined' || !sbClient || !currentUser || !currentUser.id) return;
    if (!info || !info.id) return;
    try {
        const ch = setupProfileChannel();
        if (!ch) return;
        const msg = { type: 'broadcast', event: 'release', payload: Object.assign({}, info, { by: currentUser.id }) };
        if (profileChannelReady) ch.send(msg);
        else profileChannelQueue.push(msg);
    } catch (_) {}
}

function sendPresenceBroadcast(payload) {
    if (typeof sbClient === 'undefined' || !sbClient || !currentUser || !currentUser.id) return;
    try {
        const ch = setupProfileChannel();
        if (!ch) return;
        const msg = { type: 'broadcast', event: 'profile', payload: Object.assign({ kind: 'presence', targetId: '*', from: currentUser.id, at: Date.now() }, payload || {}) };
        if (profileChannelReady) ch.send(msg);
        else profileChannelQueue.push(msg);
    } catch (_) {}
}

function sendProfileEvent(targetId, payload) {
    if (typeof sbClient === 'undefined' || !sbClient || !currentUser || !currentUser.id) return;
    if (!targetId || targetId === currentUser.id) return;
    const msg = { type: 'broadcast', event: 'profile', payload: Object.assign({ targetId: targetId, from: currentUser.id, at: Date.now() }, payload || {}) };
    try {
        const ch = setupProfileChannel();
        if (!ch) return;
        if (profileChannelReady) ch.send(msg);
        else profileChannelQueue.push(msg);
    } catch (_) {}
}

async function handleIncomingChatMessage(newMsg, localEcho) {
    if (!newMsg || !currentUser || !currentUser.id) return;
    if (!localEcho && !zynkCloudConnected) return;
    const isDm = Boolean(newMsg.recipient_id);
    const isGrp = Boolean(newMsg.group_id);
    const isOwn = newMsg.user_id === currentUser.id;

    if (isDm && !isOwn && newMsg.recipient_id !== currentUser.id) return;
    if (isGrp && !userGroups.some(g => g.id === newMsg.group_id)) return;

    let profile = newMsg.profiles || null;
    if (!profile && !isOwn) {
        try {
            const modern = await sbClient.from('profiles').select('username, display_name, avatar_preset, avatar_url, frame, name_color, text_color, role, xp').eq('id', newMsg.user_id).maybeSingle();
            profile = modern.data || null;
            if (!profile) {
                const legacy = await sbClient.from('profiles').select('username, display_name').eq('id', newMsg.user_id).maybeSingle();
                profile = legacy.data || null;
            }
        } catch (_) {}
    }
    newMsg.profiles = profile || { username: 'User' };
    const senderLabel = newMsg.profiles.display_name || newMsg.profiles.username || 'User';

    let threadKey = `ch:${newMsg.channel}`;
    if (isGrp) {
        threadKey = `grp:${newMsg.group_id}`;
        const grp = userGroups.find(g => g.id === newMsg.group_id);
        ensureThreadTab(threadKey, grp ? grp.name : 'Group Chat');
    } else if (isDm) {
        const peerId = isOwn ? newMsg.recipient_id : newMsg.user_id;
        threadKey = `dm:${peerId}`;
        if (!chatThreadInfo[threadKey]) {
            const peer = directoryUsers.find(x => x.id === peerId);
            const peerLabel = peer ? (peer.display_name || peer.username || 'User') : (isOwn ? 'User' : senderLabel);
            ensureThreadTab(threadKey, `@${peerLabel}`);
        }
    } else if (newMsg.channel) {
        ensureThreadTab(threadKey, `# ${newMsg.channel}`);
    }

    updateThreadPreview(threadKey, newMsg);

    if (threadKey === activeThread) {
        appendMessageBubble(newMsg);
    } else if (!isOwn) {
        setThreadUnreadDot(threadKey, true);
    }

    if (isOwn) return;
    const msgAppOpen = !document.getElementById('app-messages').classList.contains('hidden');
    const isReplyToMe = newMsg.reply_to && typeof newMsg.reply_to === 'object' && newMsg.reply_to.user_id === currentUser.id;
    const mentionedMe = new RegExp('(^|\\s)@' + (currentUser.username || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(String(newMsg.content || ''));
    if (!msgAppOpen || threadKey !== activeThread) {
        unreadCount++;
        const badge = document.getElementById('msg-badge');
        if (badge) {
            badge.textContent = unreadCount;
            badge.classList.remove('hidden');
        }
        if (mentionedMe) triggerNotification(`${senderLabel} pinged you`, newMsg.content || 'Sent an image', 'messages', true);
        else if (isReplyToMe) triggerNotification(`${senderLabel} replied to you`, newMsg.content || 'Sent an image', 'messages', true);
        else triggerNotification(senderLabel, newMsg.content || 'Sent an image', 'messages');
    } else if (mentionedMe || isReplyToMe) {
        triggerNotification(mentionedMe ? `${senderLabel} pinged you` : `${senderLabel} replied to you`, newMsg.content || 'Sent an image', 'messages', true);
    }
}

function chatPollQuery(cols, key) {
    const base = () => sbClient.from('messages').select(cols).order('created_at', { ascending: false }).limit(25);
    if (key.startsWith('ch:')) return base().eq('channel', key.slice(3)).is('recipient_id', null).is('group_id', null);
    if (key.startsWith('dm:')) {
        const peerId = key.slice(3);
        return base().or(`and(user_id.eq.${currentUser.id},recipient_id.eq.${peerId}),and(user_id.eq.${peerId},recipient_id.eq.${currentUser.id})`);
    }
    if (key.startsWith('grp:')) return base().eq('group_id', key.slice(4));
    return null;
}

async function pollActiveThread() {
    if (chatPollBusy || !currentUser || !currentUser.id) return;
    if (typeof zynkCloudConnected !== 'undefined' && !zynkCloudConnected) return;
    if (typeof sbClient === 'undefined' || !sbClient) return;
    const win = document.getElementById('app-messages');
    if (!win || win.classList.contains('hidden') || !win.classList.contains('chat-open')) return;
    const key = activeThread;
    if (!key) return;
    chatPollBusy = true;
    try {
        const modernCols = 'id, user_id, channel, recipient_id, group_id, content, image_url, created_at, reply_to, reactions, profiles!messages_user_id_fkey(username, display_name, avatar_preset, avatar_url, frame, name_color, text_color, role, xp)';
        const legacyCols = 'id, user_id, channel, recipient_id, group_id, content, image_url, created_at, profiles!messages_user_id_fkey(username, display_name)';
        let q = chatPollQuery(modernCols, key);
        if (!q) return;
        let { data, error } = await q;
        if (error) {
            q = chatPollQuery(legacyCols, key);
            if (!q) return;
            ({ data, error } = await q);
        }
        if (error || !data || activeThread !== key) return;
        data.slice().reverse().forEach(m => { appendMessageBubble(m); });
    } catch (_) {} finally { chatPollBusy = false; }
}

function startChatPolling() {
    if (chatPollTimer) clearInterval(chatPollTimer);
    chatPollTimer = setInterval(pollActiveThread, 3500);
}

function subscribeToRealtime() {
    if (chatSubscription) sbClient.removeChannel(chatSubscription);
    if (mailSubscription) sbClient.removeChannel(mailSubscription);
    if (callChannel) sbClient.removeChannel(callChannel);
    chatChannelReady = false;
    chatBroadcastQueue.length = 0;
    callChannelReady = false;
    callSignalQueue.length = 0;
    setupProfileChannel();

    callChannel = sbClient
        .channel('public:calls')
        .on('broadcast', { event: 'signal' }, ({ payload }) => handleIncomingCallSignal(payload))
        .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                callChannelReady = true;
                const q = callSignalQueue.splice(0);
                q.forEach(m => { try { callChannel.send(m); } catch (_) {} });
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                callChannelReady = false;
            }
        });

    chatSubscription = sbClient
        .channel('public:messages')
        .on('broadcast', { event: 'chat' }, ({ payload }) => {
            if (!payload || !payload.message) return;
            if (currentUser && payload.message.user_id === currentUser.id) return;
            handleIncomingChatMessage(payload.message, false);
        })
        .on('broadcast', { event: 'chat-update' }, ({ payload }) => { applyMessageUpdate(payload); })
        .on('broadcast', { event: 'chat-delete' }, ({ payload }) => {
            if (!payload || !payload.id) return;
            document.querySelectorAll('.msg-group[data-msg-id="' + payload.id + '"]').forEach(node => node.remove());
            seenMessageIds.delete(payload.id);
        })
        .on('broadcast', { event: 'ping' }, ({ payload }) => {
            if (!payload || !currentUser || payload.to !== currentUser.id || payload.from === currentUser.id) return;
            const fromName = payload.fromName || 'Someone';
            triggerNotification(`${fromName} pinged you 🔔`, payload.excerpt || 'Open zMessages to see it.', 'messages', true);
            try { if (navigator.vibrate && typeof getPref === 'function' && getPref('haptics')) navigator.vibrate([60, 40, 60]); } catch (_) {}
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, (payload) => {
            if (payload && payload.new) applyMessageUpdate(payload.new);
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (payload) => {
            const id = payload && payload.old && payload.old.id;
            if (!id) return;
            document.querySelectorAll('.msg-group[data-msg-id="' + id + '"]').forEach(node => node.remove());
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
            if (!zynkCloudConnected) return;
            handleIncomingChatMessage(payload.new, false);
        })
        .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                chatChannelReady = true;
                const q = chatBroadcastQueue.splice(0);
                q.forEach(m => { try { chatSubscription.send(m); } catch (_) {} });
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                chatChannelReady = false;
            }
        });
    startChatPolling();

    mailSubscription = sbClient
        .channel('public:mails')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mails' }, async (payload) => {
            if (!zynkCloudConnected) return;
            const newMail = payload.new;
            if (!currentUser || !newMail.recipient_zynk_email) return;
            if (newMail.recipient_zynk_email.toLowerCase() !== currentUser.zynk_email.toLowerCase()) return;

            const mailAppOpen = !document.getElementById('app-mail').classList.contains('hidden');
            if (mailAppOpen && activeMailBox === 'inbox') {
                loadZynkMail('inbox');
            } else {
                unreadMailCount++;
                const badge = document.getElementById('mail-badge');
                badge.textContent = unreadMailCount;
                badge.classList.remove('hidden');
                triggerNotification('New ZynkMail', newMail.subject, 'mail');
            }
        })
        .subscribe();
}

if (!authEventsBound) {
    authEventsBound = true;
    sbClient.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') {
            if (currentUser) setTimeout(() => enterSignedOutUi(), 0);
        } else if (event === 'PASSWORD_RECOVERY') {
            sessionStorage.removeItem('zynkos_reset_pending');
            setTimeout(() => { if (typeof window.showResetPasswordScreen === 'function') window.showResetPasswordScreen(); }, 0);
        } else if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session && session.user) {
            if (!currentUser || currentUser.id !== session.user.id) {
                setTimeout(() => { hydrateSupabaseSession(); }, 0);
            }
        }
    });
}
hydrateSupabaseSession();
