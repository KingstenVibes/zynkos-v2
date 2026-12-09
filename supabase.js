const SUPABASE_URL = 'https://ykduoizuqkdlvokczzmo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlrZHVvaXp1cWtkbHZva2N6em1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NzM4ODAsImV4cCI6MjExMjM0OTg4MH0.xbi4bb5NmQbTfWopFYfN4KDUn2P6UdVdlJXBo_7-um0';


const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let activeThread = 'ch:general';
let activeMailBox = 'inbox';
let chatSubscription = null;
let mailSubscription = null;
let unreadCount = 0;
let unreadMailCount = 0;
let lastPublicMsgTs = 0;
let pendingChatImage = null;
let pendingMailImage = null;

function compressImageFile(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const maxW = 720;
                const scale = Math.min(1, maxW / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.72));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

async function handleChatImagePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    playUiTap();
    pendingChatImage = await compressImageFile(file);
    document.getElementById('chat-attach-label').textContent = `Attached: ${file.name}`;
    document.getElementById('chat-attach-preview').classList.remove('hidden');
}

function clearChatImage() {
    pendingChatImage = null;
    document.getElementById('chat-file-input').value = '';
    document.getElementById('chat-attach-preview').classList.add('hidden');
}

async function handleMailImagePick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    playUiTap();
    pendingMailImage = await compressImageFile(file);
    document.getElementById('mail-attach-btn').textContent = `Attached: ${file.name.slice(0, 14)}`;
}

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
        const { data } = await sbClient.from('profiles').select('email').eq('zynk_email', clean).single();
        return data?.email || null;
    }
    if (!clean.includes('@')) {
        const { data } = await sbClient.from('profiles').select('email').eq('username', clean).single();
        return data?.email || null;
    }
    return clean;
}

window.syncProfileSettingsToCloud = async function(updates) {
    if (!currentUser || !currentUser.id || !zynkCloudConnected) return;
    await sbClient.from('profiles').update(updates).eq('id', currentUser.id);
};

async function hydrateSupabaseSession() {
    const { data: { session } } = await sbClient.auth.getSession();
    if (session && session.user) {
        const { data: profile } = await sbClient
            .from('profiles')
            .select('username, display_name, email, zynk_email, wallpaper, avatar_preset, is_admin')
            .eq('id', session.user.id)
            .single();

        const uname = profile?.username || session.user.email.split('@')[0];
        currentUser = {
            id: session.user.id,
            email: session.user.email,
            username: uname,
            display_name: profile?.display_name || uname,
            zynk_email: profile?.zynk_email || `${uname.toLowerCase()}@zynkos.me`,
            avatar_preset: profile?.avatar_preset || 'grad-blue',
            is_admin: Boolean(profile?.is_admin)
        };
        localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
        if (profile?.wallpaper) {
            document.body.className = profile.wallpaper;
            localStorage.setItem('zynkos_wall', profile.wallpaper);
        }
        syncAccountAndSecurityUI();
        updateAppGates();
        await loadDmDirectory();
        loadThreadMessages(activeThread);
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
                options: { data: { username: cleanUser, display_name: username } }
            });
            if (error) throw error;
            if (data.user) {
                await hydrateSupabaseSession();
                triggerNotification('ZynkOS ID', `Created ${cleanUser}@zynkos.me`, 'settings');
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

function linkifyText(str) {
    const escaped = escapeHtml(str || '');
    return escaped.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}

function setThreadUnreadDot(threadKey, show) {
    const dot = document.getElementById('dot-' + threadKey);
    if (dot) dot.classList.toggle('hidden', !show);
}

function appendMessageBubble(msg) {
    const stream = document.getElementById('chat-stream');
    const isMine = currentUser && msg.user_id === currentUser.id;
    const senderName = msg.profiles?.display_name || msg.profiles?.username || 'User';
    const timeStr = new Date(msg.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const imgHtml = msg.image_url ? `<img class="msg-img" src="${escapeHtml(msg.image_url)}" alt="Attachment">` : '';
    const textHtml = msg.content ? `<div>${linkifyText(msg.content)}</div>` : '';

    const group = document.createElement('div');
    group.className = `msg-group ${isMine ? 'mine' : 'theirs'}`;
    group.innerHTML = `
        ${!isMine ? `<div class="msg-sender">${escapeHtml(senderName)}</div>` : ''}
        <div class="msg-bubble">${textHtml}${imgHtml}</div>
        <div class="msg-time">${timeStr}</div>
    `;
    stream.appendChild(group);
    stream.scrollTop = stream.scrollHeight;
}

function toggleDmPicker() {
    playUiTap();
    document.getElementById('dm-picker-drawer').classList.toggle('hidden');
}

async function loadDmDirectory() {
    if (!currentUser || !zynkCloudConnected) return;
    const { data } = await sbClient
        .from('profiles')
        .select('id, username, display_name')
        .neq('id', currentUser.id)
        .limit(30);

    const pickerList = document.getElementById('dm-users-list');
    pickerList.innerHTML = '';
    if (!data) return;

    data.forEach(u => {
        const label = u.display_name || u.username;
        const btn = document.createElement('button');
        btn.className = 'ch-pill';
        btn.textContent = `@${u.username}`;
        btn.onclick = () => {
            document.getElementById('dm-picker-drawer').classList.add('hidden');
            ensureDmTab(u.id, label);
            selectChatThread(`dm:${u.id}`, label);
        };
        pickerList.appendChild(btn);
    });
}

function ensureDmTab(userId, label) {
    const threadKey = `dm:${userId}`;
    const bar = document.getElementById('chat-threads-bar');
    if (bar.querySelector(`[data-thread="${threadKey}"]`)) return;

    const pill = document.createElement('button');
    pill.className = 'ch-pill';
    pill.dataset.thread = threadKey;
    pill.innerHTML = `<span class="unread-dot hidden" id="dot-${threadKey}"></span>@${escapeHtml(label)}`;
    pill.onclick = () => selectChatThread(threadKey, `@${label}`);
    bar.appendChild(pill);
}

async function loadThreadMessages(threadKey) {
    if (!zynkCloudConnected) return;
    const stream = document.getElementById('chat-stream');
    stream.innerHTML = '';

    if (threadKey.startsWith('ch:')) {
        const ch = threadKey.slice(3);
        const { data, error } = await sbClient
            .from('messages')
            .select('id, user_id, channel, recipient_id, content, image_url, created_at, profiles!messages_user_id_fkey(username, display_name)')
            .eq('channel', ch)
            .is('recipient_id', null)
            .order('created_at', { ascending: true })
            .limit(60);

        if (!error && data) data.forEach(m => appendMessageBubble(m));
    } else if (threadKey.startsWith('dm:')) {
        const peerId = threadKey.slice(3);
        const { data, error } = await sbClient
            .from('messages')
            .select('id, user_id, channel, recipient_id, content, image_url, created_at, profiles!messages_user_id_fkey(username, display_name)')
            .or(`and(user_id.eq.${currentUser.id},recipient_id.eq.${peerId}),and(user_id.eq.${peerId},recipient_id.eq.${currentUser.id})`)
            .order('created_at', { ascending: true })
            .limit(60);

        if (!error && data) data.forEach(m => appendMessageBubble(m));
    }
}

function selectChatThread(threadKey, label) {
    playUiTap();
    activeThread = threadKey;
    setThreadUnreadDot(threadKey, false);

    document.querySelectorAll('#chat-threads-bar .ch-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.thread === threadKey);
    });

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
        lastPublicMsgTs = Date.now();
    }

    input.value = '';
    clearChatImage();
    playUiTap();

    const payload = isPublic
        ? { user_id: currentUser.id, channel: activeThread.slice(3), recipient_id: null, content: content || '', image_url: imageUrl }
        : { user_id: currentUser.id, channel: 'dm', recipient_id: activeThread.slice(3), content: content || '', image_url: imageUrl };

    const { error } = await sbClient.from('messages').insert(payload);
    if (error) {
        triggerNotification('zMessages', 'Message blocked by channel rules', 'messages');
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
    if (error || !data || data.length === 0) {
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
            <div class="dim-text msg-bubble" style="background:none;border:none;padding:0;">${linkifyText(mail.body)}</div>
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

    playUiTap();
    const { error } = await sbClient.from('mails').insert({
        sender_id: currentUser.id,
        recipient_zynk_email: toAddr,
        subject,
        body,
        image_url: imageUrl
    });

    if (error) {
        triggerNotification('ZynkMail', 'Could not send email', 'mail');
        return;
    }

    document.getElementById('mail-to').value = '';
    document.getElementById('mail-subject').value = '';
    document.getElementById('mail-body').value = '';
    pendingMailImage = null;
    document.getElementById('mail-file-input').value = '';
    document.getElementById('mail-attach-btn').textContent = 'Attach Image';
    switchMailBox('sent');
    triggerNotification('ZynkMail', `Sent to ${toAddr}`, 'mail');
}

function subscribeToRealtime() {
    if (chatSubscription) sbClient.removeChannel(chatSubscription);
    if (mailSubscription) sbClient.removeChannel(mailSubscription);

    chatSubscription = sbClient
        .channel('public:messages')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
            if (!zynkCloudConnected) return;
            const newMsg = payload.new;
            const isDm = Boolean(newMsg.recipient_id);
            if (isDm && currentUser && newMsg.user_id !== currentUser.id && newMsg.recipient_id !== currentUser.id) return;

            const { data: profile } = await sbClient
                .from('profiles')
                .select('username, display_name')
                .eq('id', newMsg.user_id)
                .single();

            newMsg.profiles = profile || { username: 'User' };
            const senderLabel = newMsg.profiles.display_name || newMsg.profiles.username;

            let threadKey = `ch:${newMsg.channel}`;
            if (isDm && currentUser) {
                const peerId = newMsg.user_id === currentUser.id ? newMsg.recipient_id : newMsg.user_id;
                threadKey = `dm:${peerId}`;
                if (newMsg.user_id !== currentUser.id) ensureDmTab(peerId, senderLabel);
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
