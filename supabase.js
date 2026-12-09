const SUPABASE_URL = 'https://ykduoizuqkdlvokczzmo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlrZHVvaXp1cWtkbHZva2N6em1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NzM4ODAsImV4cCI6MjExMjM0OTg4MH0.xbi4bb5NmQbTfWopFYfN4KDUn2P6UdVdlJXBo_7-um0';

const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let activeChannel = 'general';
let activeMailBox = 'inbox';
let chatSubscription = null;
let mailSubscription = null;
let unreadCount = 0;
let unreadMailCount = 0;

function updateAppGates() {
    const loggedIn = Boolean(currentUser && currentUser.id);
    document.getElementById('chat-auth-gate').classList.toggle('hidden', loggedIn);
    document.getElementById('chat-stream').classList.toggle('hidden', !loggedIn);
    document.getElementById('chat-compose-form').classList.toggle('hidden', !loggedIn);

    document.getElementById('mail-auth-gate').classList.toggle('hidden', loggedIn);
    document.getElementById('mail-tabs-bar').classList.toggle('hidden', !loggedIn);
    document.getElementById('mail-compose-toggle').classList.toggle('hidden', !loggedIn);
    if (!loggedIn) {
        document.getElementById('mail-list-view').classList.add('hidden');
        document.getElementById('mail-compose-view').classList.add('hidden');
    } else {
        document.getElementById('mail-list-view').classList.remove('hidden');
    }
}

async function resolveLoginEmail(identifier) {
    const clean = identifier.trim().toLowerCase();
    if (clean.endsWith('@zynkos.me')) {
        const { data } = await sbClient
            .from('profiles')
            .select('email')
            .eq('zynk_email', clean)
            .single();
        return data?.email || null;
    }
    if (!clean.includes('@')) {
        const { data } = await sbClient
            .from('profiles')
            .select('email')
            .eq('username', clean)
            .single();
        return data?.email || null;
    }
    return clean;
}

window.syncProfileSettingsToCloud = async function(updates) {
    if (!currentUser || !currentUser.id) return;
    await sbClient.from('profiles').update(updates).eq('id', currentUser.id);
};

async function hydrateSupabaseSession() {
    const { data: { session } } = await sbClient.auth.getSession();
    if (session && session.user) {
        const { data: profile } = await sbClient
            .from('profiles')
            .select('username, display_name, email, zynk_email, wallpaper')
            .eq('id', session.user.id)
            .single();

        const uname = profile?.username || session.user.email.split('@')[0];
        currentUser = {
            id: session.user.id,
            email: session.user.email,
            username: uname,
            display_name: profile?.display_name || uname,
            zynk_email: profile?.zynk_email || `${uname.toLowerCase()}@zynkos.me`
        };
        localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
        if (profile?.wallpaper) {
            document.body.className = profile.wallpaper;
            localStorage.setItem('zynkos_wall', profile.wallpaper);
        }
        syncAccountAndSecurityUI();
        updateAppGates();
        loadMessages(activeChannel);
        loadZynkMail(activeMailBox);
        subscribeToRealtime();
    } else {
        updateAppGates();
    }
}

window.supabaseAuthAction = async function(isSignUp, identifier, password, username) {
    const errBox = document.getElementById('auth-error');
    const submitBtn = document.getElementById('auth-submit-btn');
    submitBtn.disabled = true;

    try {
        if (isSignUp) {
            const cleanUser = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
            if (!cleanUser) throw new Error('Username must use letters or numbers.');

            const { data, error } = await sbClient.auth.signUp({
                email: identifier,
                password,
                options: {
                    data: { username: cleanUser, display_name: username }
                }
            });
            if (error) throw error;
            if (data.user) {
                currentUser = {
                    id: data.user.id,
                    email: identifier,
                    username: cleanUser,
                    display_name: username,
                    zynk_email: `${cleanUser}@zynkos.me`
                };
                localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
                syncAccountAndSecurityUI();
                updateAppGates();
                loadMessages(activeChannel);
                loadZynkMail(activeMailBox);
                subscribeToRealtime();
                triggerNotification('ZynkOS ID', `Created ${currentUser.zynk_email}`, 'settings');
            }
        } else {
            const actualEmail = await resolveLoginEmail(identifier);
            if (!actualEmail) throw new Error('Account not found for that username or @zynkos.me address.');

            const { data, error } = await sbClient.auth.signInWithPassword({
                email: actualEmail,
                password
            });
            if (error) throw error;
            if (data.user) {
                await hydrateSupabaseSession();
                triggerNotification('ZynkOS ID', `Welcome back, ${currentUser.display_name}`, 'settings');
            }
        }
    } catch (err) {
        errBox.textContent = err.message || 'Authentication failed';
        errBox.classList.remove('hidden');
    } finally {
        submitBtn.disabled = false;
    }
};

window.supabaseSignOutAction = async function() {
    await sbClient.auth.signOut();
    if (chatSubscription) sbClient.removeChannel(chatSubscription);
    if (mailSubscription) sbClient.removeChannel(mailSubscription);
    chatSubscription = null;
    mailSubscription = null;
    currentUser = null;
    localStorage.removeItem('zynkos_user');
    syncAccountAndSecurityUI();
    updateAppGates();
};
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function appendMessageBubble(msg) {
    const stream = document.getElementById('chat-stream');
    const isMine = currentUser && msg.user_id === currentUser.id;
    const senderName = msg.profiles?.display_name || msg.profiles?.username || 'User';
    const timeStr = new Date(msg.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    const group = document.createElement('div');
    group.className = `msg-group ${isMine ? 'mine' : 'theirs'}`;
    group.innerHTML = `
        ${!isMine ? `<div class="msg-sender">${escapeHtml(senderName)}</div>` : ''}
        <div class="msg-bubble">${escapeHtml(msg.content)}</div>
        <div class="msg-time">${timeStr}</div>
    `;
    stream.appendChild(group);
    stream.scrollTop = stream.scrollHeight;
}

async function loadMessages(channel) {
    const stream = document.getElementById('chat-stream');
    stream.innerHTML = '';

    const { data, error } = await sbClient
        .from('messages')
        .select('id, user_id, channel, content, created_at, profiles(username, display_name)')
        .eq('channel', channel)
        .order('created_at', { ascending: true })
        .limit(60);

    if (!error && data) {
        data.forEach(msg => appendMessageBubble(msg));
    }
}

function switchChannel(channel) {
    playUiTap();
    activeChannel = channel;
    document.querySelectorAll('#app-messages .ch-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.ch === channel);
    });
    document.getElementById('chat-input').placeholder = `zMessage • #${channel}`;
    loadMessages(channel);
}

async function sendChatMessage(e) {
    e.preventDefault();
    if (!currentUser || !currentUser.id) return;

    const input = document.getElementById('chat-input');
    const content = input.value.trim();
    if (!content) return;

    input.value = '';
    playUiTap();
    const { error } = await sbClient.from('messages').insert({
        user_id: currentUser.id,
        channel: activeChannel,
        content
    });

    if (error) {
        triggerNotification('zMessages', 'Failed to send message', 'messages');
    }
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
    if (!currentUser || !currentUser.id) return;
    const listView = document.getElementById('mail-list-view');
    listView.innerHTML = '';

    let query = sbClient
        .from('mails')
        .select('id, sender_id, recipient_zynk_email, subject, body, created_at, profiles(username, zynk_email)')
        .order('created_at', { ascending: false })
        .limit(40);

    if (box === 'inbox') {
        query = query.ilike('recipient_zynk_email', currentUser.zynk_email);
    } else {
        query = query.eq('sender_id', currentUser.id);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
        listView.innerHTML = `<div class="glass-card center-placeholder"><p class="dim-text">No messages in ${box}.</p></div>`;
        return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'glass-list';

    data.forEach(mail => {
        const peer = box === 'inbox'
            ? (mail.profiles?.zynk_email || 'user@zynkos.me')
            : `To: ${mail.recipient_zynk_email}`;
        const timeStr = new Date(mail.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });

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
            <div class="dim-text" style="user-select:text;">${escapeHtml(mail.body)}</div>
        `;
        wrapper.appendChild(item);
    });

    listView.appendChild(wrapper);
}

async function sendZynkMail(e) {
    e.preventDefault();
    if (!currentUser || !currentUser.id) return;

    let toAddr = document.getElementById('mail-to').value.trim().toLowerCase();
    if (!toAddr.includes('@')) toAddr += '@zynkos.me';
    const subject = document.getElementById('mail-subject').value.trim();
    const body = document.getElementById('mail-body').value.trim();

    playUiTap();
    const { error } = await sbClient.from('mails').insert({
        sender_id: currentUser.id,
        recipient_zynk_email: toAddr,
        subject,
        body
    });

    if (error) {
        triggerNotification('ZynkMail', 'Could not send email', 'mail');
        return;
    }

    document.getElementById('mail-to').value = '';
    document.getElementById('mail-subject').value = '';
    document.getElementById('mail-body').value = '';
    switchMailBox('sent');
    triggerNotification('ZynkMail', `Sent to ${toAddr}`, 'mail');
}

function subscribeToRealtime() {
    if (chatSubscription) sbClient.removeChannel(chatSubscription);
    if (mailSubscription) sbClient.removeChannel(mailSubscription);

    chatSubscription = sbClient
        .channel('public:messages')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
            const newMsg = payload.new;
            const { data: profile } = await sbClient
                .from('profiles')
                .select('username, display_name')
                .eq('id', newMsg.user_id)
                .single();

            newMsg.profiles = profile || { username: 'User' };
            if (newMsg.channel === activeChannel) {
                appendMessageBubble(newMsg);
            }

            const msgAppOpen = !document.getElementById('app-messages').classList.contains('hidden');
            if (currentUser && newMsg.user_id !== currentUser.id && !msgAppOpen) {
                unreadCount++;
                const badge = document.getElementById('msg-badge');
                badge.textContent = unreadCount;
                badge.classList.remove('hidden');
                triggerNotification(newMsg.profiles.display_name || newMsg.profiles.username, newMsg.content, 'messages');
            }
        })
        .subscribe();

    mailSubscription = sbClient
        .channel('public:mails')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mails' }, async (payload) => {
            const newMail = payload.new;
            if (!currentUser || newMail.recipient_zynk_email.toLowerCase() !== currentUser.zynk_email.toLowerCase()) return;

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

hydrateSupabaseSession();
