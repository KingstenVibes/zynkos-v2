const SUPABASE_URL = 'https://ykduoizuqkdlvokczzmo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlrZHVvaXp1cWtkbHZva2N6em1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NzM4ODAsImV4cCI6MjExMjM0OTg4MH0.xbi4bb5NmQbTfWopFYfN4KDUn2P6UdVdlJXBo_7-um0';

const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let activeChannel = 'general';
let chatSubscription = null;
let unreadCount = 0;

function updateChatGate() {
    const gate = document.getElementById('chat-auth-gate');
    const stream = document.getElementById('chat-stream');
    const form = document.getElementById('chat-compose-form');

    if (currentUser && currentUser.id) {
        gate.classList.add('hidden');
        stream.classList.remove('hidden');
        form.classList.remove('hidden');
    } else {
        gate.classList.remove('hidden');
        stream.classList.add('hidden');
        form.classList.add('hidden');
    }
}

async function hydrateSupabaseSession() {
    const { data: { session } } = await sbClient.auth.getSession();
    if (session && session.user) {
        const { data: profile } = await sbClient
            .from('profiles')
            .select('username, display_name')
            .eq('id', session.user.id)
            .single();

        currentUser = {
            id: session.user.id,
            email: session.user.email,
            username: profile?.username || session.user.email.split('@')[0]
        };
        localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
        syncAccountAndSecurityUI();
        updateChatGate();
        loadMessages(activeChannel);
        subscribeToMessages();
    } else {
        updateChatGate();
    }
}

window.supabaseAuthAction = async function(isSignUp, email, password, username) {
    const errBox = document.getElementById('auth-error');
    const submitBtn = document.getElementById('auth-submit-btn');
    submitBtn.disabled = true;

    try {
        if (isSignUp) {
            const { data, error } = await sbClient.auth.signUp({
                email,
                password,
                options: {
                    data: { username, display_name: username }
                }
            });
            if (error) throw error;
            if (data.user) {
                currentUser = {
                    id: data.user.id,
                    email: data.user.email,
                    username
                };
                localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
                syncAccountAndSecurityUI();
                updateChatGate();
                loadMessages(activeChannel);
                subscribeToMessages();
                triggerNotification('ZynkOS ID', `Welcome, ${username}`);
            }
        } else {
            const { data, error } = await sbClient.auth.signInWithPassword({
                email,
                password
            });
            if (error) throw error;
            if (data.user) {
                const { data: profile } = await sbClient
                    .from('profiles')
                    .select('username')
                    .eq('id', data.user.id)
                    .single();

                currentUser = {
                    id: data.user.id,
                    email: data.user.email,
                    username: profile?.username || email.split('@')[0]
                };
                localStorage.setItem('zynkos_user', JSON.stringify(currentUser));
                syncAccountAndSecurityUI();
                updateChatGate();
                loadMessages(activeChannel);
                subscribeToMessages();
                triggerNotification('ZynkOS ID', `Signed in as ${currentUser.username}`);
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
    if (chatSubscription) {
        sbClient.removeChannel(chatSubscription);
        chatSubscription = null;
    }
    currentUser = null;
    localStorage.removeItem('zynkos_user');
    syncAccountAndSecurityUI();
    updateChatGate();
};

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function appendMessageBubble(msg) {
    const stream = document.getElementById('chat-stream');
    const isMine = currentUser && msg.user_id === currentUser.id;
    const senderName = msg.profiles?.username || 'User';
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
        .select('id, user_id, channel, content, created_at, profiles(username)')
        .eq('channel', channel)
        .order('created_at', { ascending: true })
        .limit(60);

    if (!error && data) {
        data.forEach(msg => appendMessageBubble(msg));
    }
}

function subscribeToMessages() {
    if (chatSubscription) {
        sbClient.removeChannel(chatSubscription);
    }

    chatSubscription = sbClient
        .channel('public:messages')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
            const newMsg = payload.new;
            const { data: profile } = await sbClient
                .from('profiles')
                .select('username')
                .eq('id', newMsg.user_id)
                .single();

            newMsg.profiles = profile || { username: 'User' };

            if (newMsg.channel === activeChannel) {
                appendMessageBubble(newMsg);
            }

            const msgAppOpen = !document.getElementById('app-messages').classList.contains('hidden');
            const isFromOther = currentUser && newMsg.user_id !== currentUser.id;

            if (isFromOther && !msgAppOpen) {
                unreadCount++;
                const badge = document.getElementById('msg-badge');
                badge.textContent = unreadCount;
                badge.classList.remove('hidden');
                triggerNotification(newMsg.profiles.username, newMsg.content);
            }
        })
        .subscribe();
}

function switchChannel(channel) {
    activeChannel = channel;
    document.querySelectorAll('.ch-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.ch === channel);
    });
    document.getElementById('chat-input').placeholder = `iMessage • #${channel}`;
    loadMessages(channel);
}

async function sendChatMessage(e) {
    e.preventDefault();
    if (!currentUser || !currentUser.id) return;

    const input = document.getElementById('chat-input');
    const content = input.value.trim();
    if (!content) return;

    input.value = '';
    const { error } = await sbClient.from('messages').insert({
        user_id: currentUser.id,
        channel: activeChannel,
        content
    });

    if (error) {
        triggerNotification('Messages', 'Failed to send message');
    }
}

hydrateSupabaseSession();

