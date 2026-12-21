const SUPABASE_URL = 'https://ykduoizuqkdlvokczzmo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlrZHVvaXp1cWtkbHZva2N6em1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NzM4ODAsImV4cCI6MjExMjM0OTg4MH0.xbi4bb5NmQbTfWopFYfN4KDUn2P6UdVdlJXBo_7-um0';

const sbClient = (window.supabase && typeof window.supabase.createClient === 'function') ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
if (!sbClient) { console.error('ZynkOS: Supabase client library did not load. Sign-in is unavailable until the page is refreshed.'); }

let activeThread = 'ch:general';
let activeMailBox = 'inbox';
let chatSubscription = null;
let mailSubscription = null;
let callChannel = null;
let unreadCount = 0;
let unreadMailCount = 0;
let lastPublicMsgTs = 0;
let pendingChatImage = null;
let pendingMailImage = null;
let directoryUsers = [];
let userGroups = [];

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
    document.getElementById('chat-auth-gate').classList.toggle('hidden', loggedIn);
    document.getElementById('chat-stream').classList.toggle('hidden', !loggedIn);
    document.getElementById('chat-compose-form').classList.toggle('hidden', !loggedIn);
    document.getElementById('chat-threads-bar').classList.toggle('hidden', !loggedIn);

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
    if (!currentUser || !currentUser.id || !zynkCloudConnected) return;
    await sbClient.from('profiles').update(updates).eq('id', currentUser.id);
};

let hydratePromise = null;
let authEventsBound = false;
const STAFF_ROLES = ['owner', 'admin', 'mod', 'jrmod'];

function authRedirectUrl() {
    try {
        const u = new URL(window.location.href);
        ['code', 'token_hash', 'token', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'type', 'provider_token', 'provider_refresh_token'].forEach(k => u.searchParams.delete(k));
        u.hash = '';
        return u.toString();
    } catch (_) {
        return window.location.origin + window.location.pathname;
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
        return 'Could not reach the server. Check your connection or proxy and try again.';
    }
    return msg;
}

function cleanAuthParamsFromUrl() {
    try {
        const url = new URL(window.location.href);
        ['code', 'token_hash', 'token', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'type', 'provider_token', 'provider_refresh_token'].forEach(k => url.searchParams.delete(k));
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
        const hadAuthParams = Boolean(code || tokenHash || hAccess || hRefresh || qErr || hErr || hp.get('type'));
        if (qErr || hErr) {
            const notice = String(qErr || hErr).replace(/\+/g, ' ');
            sessionStorage.setItem('zynkos_auth_notice', notice);
            if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
        } else if (tokenHash && otpType) {
            try {
                const { error } = await sbClient.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
                if (error) {
                    const notice = friendlyAuthError(error);
                    sessionStorage.setItem('zynkos_auth_notice', notice);
                    if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
                }
            } catch (e) {
                const notice = 'Could not verify this email link. Open the newest link or resend the email.';
                sessionStorage.setItem('zynkos_auth_notice', notice);
                if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
            }
        } else if (code) {
            try {
                const { error } = await sbClient.auth.exchangeCodeForSession(code);
                if (error) {
                    const notice = friendlyAuthError(error);
                    sessionStorage.setItem('zynkos_auth_notice', notice);
                    if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
                }
            } catch (e) {
                const notice = 'Could not verify this email link. Open the newest link or resend the email.';
                sessionStorage.setItem('zynkos_auth_notice', notice);
                if (typeof window.setGateMessage === 'function') window.setGateMessage(notice);
            }
        } else if (hAccess && hRefresh) {
            const { data: sessData } = await sbClient.auth.getSession();
            if (!sessData.session) {
                try { await sbClient.auth.setSession({ access_token: hAccess, refresh_token: hRefresh }); } catch (_) {}
            }
        }
        if (hadAuthParams) cleanAuthParamsFromUrl();
    } catch (_) {}
}

function enterSignedOutUi() {
    if (chatSubscription) { try { sbClient.removeChannel(chatSubscription); } catch (_) {} }
    if (mailSubscription) { try { sbClient.removeChannel(mailSubscription); } catch (_) {} }
    if (callChannel) { try { sbClient.removeChannel(callChannel); } catch (_) {} }
    chatSubscription = null;
    mailSubscription = null;
    callChannel = null;
    activeThread = 'ch:general';
    unreadCount = 0;
    unreadMailCount = 0;
    currentUser = null;
    localStorage.removeItem('zynkos_user');
    if (typeof unsubscribeReports === 'function') unsubscribeReports();
    if (typeof stopCameraStream === 'function') stopCameraStream();
    if (typeof syncAccountAndSecurityUI === 'function') syncAccountAndSecurityUI();
    if (typeof updateAppGates === 'function') updateAppGates();
    if (typeof updatePrivilegedEntries === 'function') updatePrivilegedEntries();
    if (typeof setAuthGate === 'function') setAuthGate(true);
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
        let profile = null;
        const fullCols = 'username, display_name, zynk_email, phone_number, wallpaper, avatar_preset, is_admin, xp, z_credits, bio, frame, name_color, text_color, role, quests, owned_items';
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
        await loadDmDirectory();
        await loadUserGroups();
        selectChatThread('ch:general', '# general');
        loadZynkMail(activeMailBox);
        subscribeToRealtime();
    } else {
        enterSignedOutUi();
    }
}

async function hydrateSupabaseSession() {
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
        .finally(() => { hydratePromise = null; });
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
    if (!sbClient) {
        setMsg('Supabase library failed to load. Refresh the page and try again.');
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
                triggerNotification('ZynkOS ID', `Welcome back, ${currentUser ? currentUser.display_name : 'friend'}`, 'settings');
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
    return text;
}
async function deleteOwnMessage(id, groupEl) {
    if (!currentUser || !id) return;
    if (!confirm('Delete this message?')) return;
    playUiTap();
    try {
        const { error } = await sbClient.from('messages').delete().eq('id', id).eq('user_id', currentUser.id);
        if (error) { triggerNotification('zMessages', 'Could not delete the message.', 'messages'); return; }
        if (groupEl && groupEl.parentNode) groupEl.remove();
    } catch (_) { triggerNotification('zMessages', 'Could not delete the message.', 'messages'); }
}

function setThreadUnreadDot(threadKey, show) {
    const dot = document.getElementById('dot-' + threadKey);
    if (dot) dot.classList.toggle('hidden', !show);
}

function appendMessageBubble(msg) {
    const stream = document.getElementById('chat-stream');
    const isMine = currentUser && msg.user_id === currentUser.id;
    const p = (isMine && currentUser) ? currentUser : (msg.profiles || {});
    const senderName = p.display_name || p.username || 'User';
    const timeStr = new Date(msg.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const imgHtml = msg.image_url ? `<img class="msg-img" src="${escapeHtml(msg.image_url)}" alt="Attachment">` : '';
    const textCls = typeof textColorClass === 'function' ? textColorClass(p.text_color) : '';
    const textHtml = msg.content ? `<div class="msg-text ${textCls}">${formatChatText(msg.content)}</div>` : '';
    const frame = typeof safeFrame === 'function' ? safeFrame(p.frame || p.avatar_preset) : 'grad-blue';
    const nc = typeof nameColorClass === 'function' ? nameColorClass(p.name_color) : '';
    const roleChip = typeof roleChipHtml === 'function' ? roleChipHtml(p.role || 'member') : '';
    const lvChip = typeof levelChipHtml === 'function' ? levelChipHtml(p.xp || 0) : '';
    const initial = String(senderName)[0].toUpperCase();
    const uid = escapeHtml(msg.user_id);

    const group = document.createElement('div');
    group.className = `msg-group ${isMine ? 'mine' : 'theirs'}`;
    if (msg.id) group.dataset.msgId = msg.id;
    group.innerHTML = `
        <div class="msg-row">
            <div class="msg-avatar profile-avatar ${frame}" onclick="openUserProfile('${uid}')" style="cursor:pointer;" title="View profile">${escapeHtml(initial)}</div>
            <div class="msg-col">
                <div class="msg-meta">
                    ${!isMine ? `<span class="msg-sender ${nc}" onclick="openUserProfile('${uid}')">${escapeHtml(senderName)}</span>` : ''}
                    ${roleChip}${lvChip}
                </div>
                <div class="msg-bubble">${textHtml}${imgHtml}</div>
                <div class="msg-time">${timeStr}${(!isMine && msg.id) ? ' <button class="msg-report-btn" title="Report message" aria-label="Report message"><i class="fi fi-rr-flag"></i> Report</button>' : ''}${(isMine && msg.id) ? ' <button class="msg-report-btn msg-del-btn" title="Delete message">Delete</button>' : ''}</div>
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
    }
    stream.appendChild(group);
    stream.scrollTop = stream.scrollHeight;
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
        .select('id, username, display_name, phone_number, avatar_preset, frame, name_color, text_color, role, xp, bio')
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

function ensureThreadTab(threadKey, label) {
    const bar = document.getElementById('chat-threads-bar');
    const existing = bar.querySelector(`[data-thread="${threadKey}"]`);
    if (existing) {
        existing.innerHTML = `<span class="unread-dot hidden" id="dot-${threadKey}"></span>${escapeHtml(label)}`;
        return;
    }
    const pill = document.createElement('button');
    pill.className = 'ch-pill';
    pill.dataset.thread = threadKey;
    pill.innerHTML = `<span class="unread-dot hidden" id="dot-${threadKey}"></span>${escapeHtml(label)}`;
    pill.onclick = () => selectChatThread(threadKey, label);
    bar.appendChild(pill);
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

async function renameActiveGroup() {
    if (!activeThread.startsWith('grp:')) return;
    const groupId = activeThread.slice(4);
    const grp = userGroups.find(g => g.id === groupId);
    const nextName = prompt('Enter new group chat name:', grp?.name || 'Group Chat');
    if (!nextName || !nextName.trim()) return;

    const cleanName = nextName.trim();
    const { error } = await sbClient.from('chat_groups').update({ name: cleanName }).eq('id', groupId);
    if (!error) {
        if (grp) grp.name = cleanName;
        ensureThreadTab(activeThread, cleanName);
        document.getElementById('msg-header-title').textContent = cleanName;
        triggerNotification('zMessages', `Renamed group to ${cleanName}`, 'messages');
    }
}

async function loadThreadMessages(threadKey) {
    if (!zynkCloudConnected) return;
    const stream = document.getElementById('chat-stream');
    stream.innerHTML = '';

    const cols = (legacy) => legacy
        ? 'id, user_id, channel, recipient_id, group_id, content, image_url, created_at, profiles!messages_user_id_fkey(username, display_name)'
        : 'id, user_id, channel, recipient_id, group_id, content, image_url, created_at, profiles!messages_user_id_fkey(username, display_name, avatar_preset, frame, name_color, text_color, role, xp)';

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
    if (!error && data) data.slice().reverse().forEach(m => appendMessageBubble(m));
}

function selectChatThread(threadKey, label) {
    playUiTap();
    activeThread = threadKey;
    setThreadUnreadDot(threadKey, false);

    document.querySelectorAll('#chat-threads-bar .ch-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.thread === threadKey);
    });

    document.getElementById('msg-header-title').textContent = label;
    const countEl = document.getElementById('msg-member-count');
    const renameBtn = document.getElementById('rename-group-btn');
    renameBtn.classList.toggle('hidden', !threadKey.startsWith('grp:'));

    if (threadKey.startsWith('ch:')) {
        countEl.textContent = `${directoryUsers.length} Channel Members`;
    } else if (threadKey.startsWith('grp:')) {
        const grp = userGroups.find(g => g.id === threadKey.slice(4));
        countEl.textContent = `${grp?.member_ids?.length || 2} Group Members`;
    } else {
        countEl.textContent = 'Direct Message • 2 Members';
    }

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

    document.getElementById('chat-input').placeholder = `zMessage or paste link • ${label}`;
    loadThreadMessages(threadKey);
}

async function sendChatMessage(e) {
    e.preventDefault();
    if (!currentUser || !currentUser.id) return;
    if (!zynkCloudConnected) {
        triggerNotification('Network Off', 'Turn on ZynkOS Cloud Sync in Settings', 'settings');
        return;
    }

    const input = document.getElementById('chat-input');
    const content = input.value.trim();
    const imageUrl = pendingChatImage;
    if (!content && !imageUrl) return;

    const isPublic = activeThread.startsWith('ch:');
    if (isPublic && !currentUser.is_admin) {
        const elapsed = Date.now() - lastPublicMsgTs;
        if (elapsed < 3000) {
            const waitSec = Math.ceil((3000 - elapsed) / 1000);
            triggerNotification('Slowmode Active', `Wait ${waitSec}s before sending again`, 'messages');
            return;
        }
    }

    playUiTap();

    let payload = { user_id: currentUser.id, channel: 'general', recipient_id: null, group_id: null, content: content || '', image_url: imageUrl };
    if (isPublic) payload.channel = activeThread.slice(3);
    else if (activeThread.startsWith('dm:')) { payload.channel = 'dm'; payload.recipient_id = activeThread.slice(3); }
    else if (activeThread.startsWith('grp:')) { payload.channel = 'group'; payload.group_id = activeThread.slice(4); }

    const { error } = await sbClient.from('messages').insert(payload);
    if (error) {
        triggerNotification('zMessages', 'Message blocked by channel rules', 'messages');
        return;
    }
    if (isPublic && !currentUser.is_admin) lastPublicMsgTs = Date.now();
    input.value = '';
    if (typeof autoGrowChatInput === 'function') autoGrowChatInput();
    clearChatImage();
    if (typeof qEvent === 'function') qEvent('chat', 1);
    if (typeof awardXp === 'function') awardXp(5, 'Chat message');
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

function loadPhoneDirectory() {
    const list = document.getElementById('phone-contacts-list');
    if (!list) return;
    const others = directoryUsers.filter(u => currentUser && u.id !== currentUser.id);
    if (!others.length) {
        list.innerHTML = '<div class="list-row dim"><span>No other users online yet</span></div>';
        return;
    }
    list.innerHTML = others.map(u => `
        <button class="list-row" onclick="document.getElementById('dial-number-input').value='${escapeHtml(u.phone_number || '')}'">
            <span>${escapeHtml(u.display_name || u.username)}</span>
            <span style="color:#60a5fa;font-weight:600;">${escapeHtml(u.phone_number || 'No Number')}</span>
        </button>
    `).join('');
}

async function createPeerConnection(peerId) {
    pendingCallCandidates = [];
    peerConn = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    localCallStream.getTracks().forEach(track => peerConn.addTrack(track, localCallStream));
    peerConn.ontrack = (ev) => {
        document.getElementById('remote-call-video').srcObject = ev.streams[0];
        document.getElementById('call-status-text').textContent = 'Connected';
    };
    peerConn.onicecandidate = (ev) => {
        if (ev.candidate && callChannel) {
            callChannel.send({ type: 'broadcast', event: 'signal', payload: { to: peerId, from: currentUser.id, candidate: ev.candidate } });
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
    const num = document.getElementById('dial-number-input').value.trim();
    const target = directoryUsers.find(u => u.phone_number === num && u.id !== currentUser.id);
    if (!target) { triggerNotification('Phone', 'Number not found in ZynkOS Directory', 'phone'); return; }
    if (!callChannel) { triggerNotification('Phone', 'Cloud sync is off. Turn it on in Settings', 'phone'); return; }
    if (activeCallPeerId || localCallStream) endActiveCall(true);

    playUiTap();
    activeCallPeerId = target.id;
    document.getElementById('phone-idle-view').classList.add('hidden');
    document.getElementById('phone-active-view').classList.remove('hidden');
    document.getElementById('call-peer-label').textContent = target.display_name || target.username;
    document.getElementById('call-status-text').textContent = 'Requesting mic & camera...';

    try {
        localCallStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo });
        document.getElementById('local-call-video').srcObject = localCallStream;
        await createPeerConnection(target.id);
        const offer = await peerConn.createOffer();
        await peerConn.setLocalDescription(offer);
        callChannel.send({
            type: 'broadcast',
            event: 'signal',
            payload: { to: target.id, from: currentUser.id, fromName: currentUser.display_name || currentUser.username, withVideo, offer }
        });
        document.getElementById('call-status-text').textContent = 'Ringing...';
    } catch (e) {
        triggerNotification('Phone', 'Microphone or camera permission denied', 'phone');
        endActiveCall(true);
    }
}

function toggleCallMute() {
    if (!localCallStream) return;
    playUiTap();
    const track = localCallStream.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; document.getElementById('call-mute-btn').textContent = track.enabled ? 'Mute' : 'Unmuted'; }
}

function toggleCallCam() {
    if (!localCallStream) return;
    playUiTap();
    const track = localCallStream.getVideoTracks()[0];
    if (track) { track.enabled = !track.enabled; document.getElementById('call-cam-btn').textContent = track.enabled ? 'Cam' : 'Cam Off'; }
}

function endActiveCall(notifyPeer = true) {
    if (notifyPeer && activeCallPeerId && callChannel && currentUser) {
        callChannel.send({ type: 'broadcast', event: 'signal', payload: { to: activeCallPeerId, from: currentUser.id, hangup: true } });
    }
    if (peerConn) { peerConn.close(); peerConn = null; }
    if (localCallStream) { localCallStream.getTracks().forEach(t => t.stop()); localCallStream = null; }
    pendingCallCandidates = [];
    activeCallPeerId = null;
    document.getElementById('phone-active-view').classList.add('hidden');
    document.getElementById('phone-idle-view').classList.remove('hidden');
    document.getElementById('remote-call-video').srcObject = null;
    document.getElementById('local-call-video').srcObject = null;
    document.getElementById('call-mute-btn').textContent = 'Mute';
    document.getElementById('call-cam-btn').textContent = 'Cam';
}

async function handleIncomingCallSignal(payload) {
    if (!currentUser || payload.to !== currentUser.id) return;

    if (payload.hangup) {
        if (activeCallPeerId === payload.from) {
            triggerNotification('Phone', 'Call ended', 'phone');
            endActiveCall(false);
        }
        return;
    }

    if (payload.offer) {
        if (activeCallPeerId) {
            callChannel.send({ type: 'broadcast', event: 'signal', payload: { to: payload.from, from: currentUser.id, hangup: true } });
            return;
        }
        openApp('phone');
        activeCallPeerId = payload.from;
        document.getElementById('phone-idle-view').classList.add('hidden');
        document.getElementById('phone-active-view').classList.remove('hidden');
        document.getElementById('call-peer-label').textContent = payload.fromName || 'Incoming Call';
        document.getElementById('call-status-text').textContent = 'Connecting incoming call...';
        triggerNotification(payload.fromName || 'Incoming Call', payload.withVideo ? 'Video Call' : 'Voice Call', 'phone');

        try {
            localCallStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: Boolean(payload.withVideo) });
            document.getElementById('local-call-video').srcObject = localCallStream;
            await createPeerConnection(payload.from);
            await peerConn.setRemoteDescription(new RTCSessionDescription(payload.offer));
            await flushPendingCandidates();
            const answer = await peerConn.createAnswer();
            await peerConn.setLocalDescription(answer);
            callChannel.send({ type: 'broadcast', event: 'signal', payload: { to: payload.from, from: currentUser.id, answer } });
            document.getElementById('call-status-text').textContent = 'Connected';
        } catch (e) {
            endActiveCall(true);
        }
    } else if (payload.answer && peerConn) {
        if (payload.from !== activeCallPeerId) return;
        await peerConn.setRemoteDescription(new RTCSessionDescription(payload.answer));
        await flushPendingCandidates();
        document.getElementById('call-status-text').textContent = 'Connected';
    } else if (payload.candidate) {
        if (!peerConn || payload.from !== activeCallPeerId) return;
        if (peerConn.remoteDescription) {
            try { await peerConn.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch (_) {}
        } else {
            pendingCallCandidates.push(payload.candidate);
        }
    }
}

function subscribeToRealtime() {
    if (chatSubscription) sbClient.removeChannel(chatSubscription);
    if (mailSubscription) sbClient.removeChannel(mailSubscription);
    if (callChannel) sbClient.removeChannel(callChannel);

    callChannel = sbClient
        .channel('public:calls')
        .on('broadcast', { event: 'signal' }, ({ payload }) => handleIncomingCallSignal(payload))
        .subscribe();

    chatSubscription = sbClient
        .channel('public:messages')
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (payload) => {
            const id = payload && payload.old && payload.old.id;
            if (!id) return;
            document.querySelectorAll('.msg-group[data-msg-id="' + id + '"]').forEach(node => node.remove());
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
            if (!zynkCloudConnected) return;
            const newMsg = payload.new;
            const isDm = Boolean(newMsg.recipient_id);
            const isGrp = Boolean(newMsg.group_id);

            if (isDm && currentUser && newMsg.user_id !== currentUser.id && newMsg.recipient_id !== currentUser.id) return;
            if (isGrp && !userGroups.some(g => g.id === newMsg.group_id)) return;

            let { data: profile } = await sbClient
                .from('profiles')
                .select('username, display_name, avatar_preset, frame, name_color, text_color, role, xp')
                .eq('id', newMsg.user_id)
                .single();
            if (!profile) {
                const legacyP = await sbClient.from('profiles').select('username, display_name').eq('id', newMsg.user_id).single();
                profile = legacyP.data;
            }

            newMsg.profiles = profile || { username: 'User' };
            const senderLabel = newMsg.profiles.display_name || newMsg.profiles.username;

            let threadKey = `ch:${newMsg.channel}`;
            if (isGrp) {
                threadKey = `grp:${newMsg.group_id}`;
            } else if (isDm && currentUser) {
                const peerId = newMsg.user_id === currentUser.id ? newMsg.recipient_id : newMsg.user_id;
                threadKey = `dm:${peerId}`;
                if (newMsg.user_id !== currentUser.id) ensureThreadTab(threadKey, `@${senderLabel}`);
            }

            if (threadKey === activeThread) {
                appendMessageBubble(newMsg);
            } else if (currentUser && newMsg.user_id !== currentUser.id) {
                setThreadUnreadDot(threadKey, true);
            }

            const msgAppOpen = !document.getElementById('app-messages').classList.contains('hidden');
            if (currentUser && newMsg.user_id !== currentUser.id && (!msgAppOpen || threadKey !== activeThread)) {
                unreadCount++;
                const badge = document.getElementById('msg-badge');
                badge.textContent = unreadCount;
                badge.classList.remove('hidden');
                triggerNotification(senderLabel, newMsg.content || 'Sent an image', 'messages');
            }
        })
        .subscribe();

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
        } else if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session && session.user) {
            if (!currentUser || currentUser.id !== session.user.id) {
                setTimeout(() => { hydrateSupabaseSession(); }, 0);
            }
        }
    });
}
hydrateSupabaseSession();

/* SQL Editor; Query Update 
