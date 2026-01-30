'use strict';

const usernamePage = document.querySelector('#username-page');
const chatPage = document.querySelector('#chat-page');
const usernameForm = document.querySelector('#usernameForm');
const messageForm = document.querySelector('#messageForm');
const messageInput = document.querySelector('#message');
const chatArea = document.querySelector('#chat-messages');
const logout = document.querySelector('#logout');

let stompClient = null;
let nickname = null;
let fullname = null;
let selectedUserId = null;

function connect(event) {
    event.preventDefault();
    
    nickname = document.querySelector('#nickname').value.trim();
    fullname = document.querySelector('#fullname').value.trim();

    if (nickname && fullname) {
        usernamePage.classList.add('hidden');
        chatPage.classList.remove('hidden');

        const socket = new SockJS('/ws');
        stompClient = Stomp.over(socket);

        stompClient.connect({}, onConnected, onError);
    }
}

function onConnected() {
    console.log('✅ WebSocket connected!');
    
    stompClient.subscribe(`/user/${nickname}/queue/messages`, onMessageReceived);
    stompClient.subscribe('/topic/public', onUserStatusUpdate);

    stompClient.send("/app/user.addUser", {}, JSON.stringify({
        displayName: nickname,
        fullName: fullname,
        status: 'ONLINE'
    }));
    
    document.querySelector('#connected-user-fullname').textContent = fullname;
    
    // ✅ NOUVEAU : Charger les messages manqués
    setTimeout(() => {
        findAndDisplayConnectedUsers();
        loadMissedMessages(); // ← Charger les messages non lus
    }, 300);
}

// ✅ NOUVELLE FONCTION : Charge les messages manqués depuis la dernière connexion
async function loadMissedMessages() {
    try {
        // Récupérer tous les utilisateurs
        const response = await fetch('/users');
        const users = await response.json();
        
        // Pour chaque utilisateur, vérifier s'il y a de nouveaux messages
        for (const user of users) {
            if (user.displayName !== nickname) {
                const messagesResponse = await fetch(`/messages/${nickname}/${user.displayName}`);
                const messages = await messagesResponse.json();
                
                // Si des messages existent et que la conversation n'est pas ouverte
                if (messages.length > 0 && selectedUserId !== user.displayName) {
                    // Afficher un badge de notification
                    const userItem = document.querySelector(`#${user.displayName}`);
                    if (userItem) {
                        const badge = userItem.querySelector('.nbr-msg');
                        if (badge) {
                            badge.classList.remove('hidden');
                            badge.textContent = messages.length;
                        }
                    }
                }
            }
        }
    } catch (error) {
        console.error('Error loading missed messages:', error);
    }
}

// Gérer les notifications de connexion/déconnexion
function onUserStatusUpdate(payload) {
    console.log('👤 User status update:', payload.body);
    // Recharger la liste des utilisateurs
    findAndDisplayConnectedUsers();
}

async function findAndDisplayConnectedUsers() {
    try {
        console.log('📡 Fetching connected users...');
        const response = await fetch('/users');
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        let users = await response.json();
        console.log('👥 All users:', users);
        
        // Filtrer l'utilisateur actuel
        users = users.filter(user => user.displayName !== nickname);
        console.log('👥 Other users:', users);
        
        const usersList = document.getElementById('connectedUsers');
        usersList.innerHTML = '';

        if (users.length === 0) {
            const emptyMsg = document.createElement('li');
            emptyMsg.textContent = 'No other users online';
            emptyMsg.style.color = '#fff';
            emptyMsg.style.fontStyle = 'italic';
            emptyMsg.style.padding = '10px';
            usersList.appendChild(emptyMsg);
            return;
        }

        users.forEach((user, index) => {
            appendUserElement(user, usersList);
            if (index < users.length - 1) {
                const separator = document.createElement('li');
                separator.classList.add('separator');
                usersList.appendChild(separator);
            }
        });
    } catch (error) {
        console.error('❌ Error fetching users:', error);
    }
}

function appendUserElement(user, usersList) {
    const li = document.createElement('li');
    li.classList.add('user-item');
    li.id = user.displayName;

    const img = document.createElement('img');
    img.src = '../img/user_icon.png';
    img.alt = user.fullName;
    img.onerror = function() {
        this.style.display = 'none';
    };

    const nameSpan = document.createElement('span');
    nameSpan.textContent = user.fullName || user.displayName;

    const badge = document.createElement('span');
    badge.textContent = '0';
    badge.classList.add('nbr-msg', 'hidden');

    li.appendChild(img);
    li.appendChild(nameSpan);
    li.appendChild(badge);

    li.addEventListener('click', userItemClick);

    usersList.appendChild(li);
}

function userItemClick(event) {
    // Désactiver tous les utilisateurs
    document.querySelectorAll('.user-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Activer l'utilisateur cliqué
    const clickedUser = event.currentTarget;
    clickedUser.classList.add('active');
    
    // Afficher le formulaire de message
    messageForm.classList.remove('hidden');

    // Définir l'utilisateur sélectionné
    selectedUserId = clickedUser.getAttribute('id');
    
    // Réinitialiser le badge
    const badge = clickedUser.querySelector('.nbr-msg');
    if (badge) {
        badge.classList.add('hidden');
        badge.textContent = '0';
    }
    
    // Charger l'historique
    fetchAndDisplayUserChat();
}

function displayMessage(senderId, content) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    
    if (senderId === nickname) {
        messageDiv.classList.add('sender');
    } else {
        messageDiv.classList.add('receiver');
    }
    
    const p = document.createElement('p');
    p.textContent = content;
    messageDiv.appendChild(p);
    chatArea.appendChild(messageDiv);
}

async function fetchAndDisplayUserChat() {
    try {
        console.log(`📨 Loading chat with ${selectedUserId}...`);
        const response = await fetch(`/messages/${nickname}/${selectedUserId}`);
        const messages = await response.json();
        
        chatArea.innerHTML = '';
        messages.forEach(msg => {
            displayMessage(msg.senderId, msg.content);
        });
        chatArea.scrollTop = chatArea.scrollHeight;
    } catch (error) {
        console.error('❌ Error loading chat:', error);
    }
}

function sendMessage(event) {
    event.preventDefault();
    
    const content = messageInput.value.trim();
    if (!content || !stompClient || !selectedUserId) {
        return;
    }
    
    const chatMessage = {
        senderId: nickname,
        recipientId: selectedUserId,
        content: content,
        timestamp: new Date()
    };
    
    console.log('📤 Sending message:', chatMessage);
    
    stompClient.send("/app/chat", {}, JSON.stringify(chatMessage));
    displayMessage(nickname, content);
    messageInput.value = '';
    chatArea.scrollTop = chatArea.scrollHeight;
}

function onMessageReceived(payload) {
    console.log('📩 Message received:', payload.body);
    
    const message = JSON.parse(payload.body);
    
    // Si c'est un message pour la conversation active
    if (selectedUserId && selectedUserId === message.senderId) {
        console.log('💬 Displaying message in active chat');
        displayMessage(message.senderId, message.content);
        chatArea.scrollTop = chatArea.scrollHeight;
    } else {
        // Sinon, afficher un badge de notification
        console.log('🔔 Showing notification badge');
        const userItem = document.querySelector(`#${message.senderId}`);
        if (userItem && !userItem.classList.contains('active')) {
            const badge = userItem.querySelector('.nbr-msg');
            if (badge) {
                badge.classList.remove('hidden');
                let count = parseInt(badge.textContent) || 0;
                badge.textContent = count + 1;
            }
        }
    }
}

function onError(error) {
    console.error('❌ WebSocket error:', error);
    alert('Could not connect to WebSocket. Please refresh and try again.');
}

function onLogout() {
    if (stompClient && stompClient.connected) {
        stompClient.send("/app/user.disconnectUser", {}, JSON.stringify({
            displayName: nickname,
            fullName: fullname,
            status: 'OFFLINE'
        }));
    }
    window.location.reload();
}

// Event listeners
usernameForm.addEventListener('submit', connect);
messageForm.addEventListener('submit', sendMessage);
logout.addEventListener('click', onLogout);
window.onbeforeunload = () => onLogout();
