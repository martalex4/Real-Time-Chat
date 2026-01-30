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
    nickname = document.querySelector('#nickname').value.trim();
    fullname = document.querySelector('#fullname').value.trim();

    if (nickname && fullname) {
        usernamePage.classList.add('hidden');
        chatPage.classList.remove('hidden');

        const socket = new SockJS('/ws');
        stompClient = Stomp.over(socket);

        stompClient.connect({}, onConnected, onError);
    }
    event.preventDefault();
}

function onConnected() {
    console.log('WebSocket connected!');
    
    // S'abonner aux messages
    stompClient.subscribe(`/user/${nickname}/queue/messages`, onMessageReceived);
    stompClient.subscribe(`/user/public`, onMessageReceived);

    // Enregistrer l'utilisateur
    stompClient.send("/app/user.addUser",
        {},
        JSON.stringify({
            displayName: nickname,
            fullName: fullname,
            status: 'ONLINE'
        })
    );
    
    document.querySelector('#connected-user-fullname').textContent = fullname;
    
    // ✅ CORRECTION : Attendre un peu que le serveur enregistre l'utilisateur
    setTimeout(() => {
        findAndDisplayConnectedUsers();
    }, 500);
}

async function findAndDisplayConnectedUsers() {
    try {
        console.log('Fetching connected users...');
        const connectedUsersResponse = await fetch('/users');
        
        if (!connectedUsersResponse.ok) {
            throw new Error(`HTTP error! status: ${connectedUsersResponse.status}`);
        }
        
        let connectedUsers = await connectedUsersResponse.json();
        console.log('Connected users:', connectedUsers);
        
        // Filtrer l'utilisateur actuel
        connectedUsers = connectedUsers.filter(user => user.displayName !== nickname);
        
        const connectedUsersList = document.getElementById('connectedUsers');
        connectedUsersList.innerHTML = '';

        if (connectedUsers.length === 0) {
            const emptyMessage = document.createElement('li');
            emptyMessage.textContent = 'No other users online';
            emptyMessage.style.color = '#fff';
            emptyMessage.style.fontStyle = 'italic';
            connectedUsersList.appendChild(emptyMessage);
            return;
        }

        connectedUsers.forEach((user, index) => {
            appendUserElement(user, connectedUsersList);
            if (index < connectedUsers.length - 1) {
                const separator = document.createElement('li');
                separator.classList.add('separator');
                connectedUsersList.appendChild(separator);
            }
        });
    } catch (error) {
        console.error('Error fetching connected users:', error);
    }
}

function appendUserElement(user, connectedUsersList) {
    const listItem = document.createElement('li');
    listItem.classList.add('user-item');
    listItem.id = user.displayName;

    const userImage = document.createElement('img');
    userImage.src = '../img/user_icon.png';
    userImage.alt = user.fullName;
    // ✅ Gestion d'erreur si l'image n'existe pas
    userImage.onerror = function() {
        this.style.display = 'none';
    };

    const usernameSpan = document.createElement('span');
    usernameSpan.textContent = user.fullName || user.displayName;

    const receivedMsgs = document.createElement('span');
    receivedMsgs.textContent = '0';
    receivedMsgs.classList.add('nbr-msg', 'hidden');

    listItem.appendChild(userImage);
    listItem.appendChild(usernameSpan);
    listItem.appendChild(receivedMsgs);

    listItem.addEventListener('click', userItemClick);

    connectedUsersList.appendChild(listItem);
}

function userItemClick(event) {
    document.querySelectorAll('.user-item').forEach(item => {
        item.classList.remove('active');
    });
    messageForm.classList.remove('hidden');

    const clickedUser = event.currentTarget;
    clickedUser.classList.add('active');

    selectedUserId = clickedUser.getAttribute('id');
    fetchAndDisplayUserChat().then();

    const nbrMsg = clickedUser.querySelector('.nbr-msg');
    if (nbrMsg) {
        nbrMsg.classList.add('hidden');
        nbrMsg.textContent = '0';
    }
}

function displayMessage(senderId, content) {
    const messageContainer = document.createElement('div');
    messageContainer.classList.add('message');
    if (senderId === nickname) {
        messageContainer.classList.add('sender');
    } else {
        messageContainer.classList.add('receiver');
    }
    const message = document.createElement('p');
    message.textContent = content;
    messageContainer.appendChild(message);
    chatArea.appendChild(messageContainer);
}

async function fetchAndDisplayUserChat() {
    try {
        const userChatResponse = await fetch(`/messages/${nickname}/${selectedUserId}`);
        const userChat = await userChatResponse.json();
        chatArea.innerHTML = '';
        userChat.forEach(chat => {
            displayMessage(chat.senderId, chat.content);
        });
        chatArea.scrollTop = chatArea.scrollHeight;
    } catch (error) {
        console.error('Error fetching chat messages:', error);
    }
}

function onError(error) {
    console.error('WebSocket error:', error);
    alert('Could not connect to WebSocket server. Please refresh this page to try again!');
}

function sendMessage(event) {
    const messageContent = messageInput.value.trim();
    if (messageContent && stompClient) {
        const chatMessage = {
            senderId: nickname,
            recipientId: selectedUserId,
            content: messageInput.value.trim(),
            timestamp: new Date()
        };
        stompClient.send("/app/chat", {}, JSON.stringify(chatMessage));
        displayMessage(nickname, messageInput.value.trim());
        messageInput.value = '';
    }
    chatArea.scrollTop = chatArea.scrollHeight;
    event.preventDefault();
}

async function onMessageReceived(payload) {
    console.log('Message received', payload);
    
    // Rafraîchir la liste des utilisateurs
    await findAndDisplayConnectedUsers();
    
    const message = JSON.parse(payload.body);
    
    // Si c'est juste une notification de connexion/déconnexion
    if (message.displayName) {
        return;
    }
    
    // Si c'est un message de chat
    if (selectedUserId && selectedUserId === message.senderId) {
        displayMessage(message.senderId, message.content);
        chatArea.scrollTop = chatArea.scrollHeight;
    }

    if (selectedUserId) {
        const activeUser = document.querySelector(`#${selectedUserId}`);
        if (activeUser) {
            activeUser.classList.add('active');
        }
    } else {
        messageForm.classList.add('hidden');
    }

    const notifiedUser = document.querySelector(`#${message.senderId}`);
    if (notifiedUser && !notifiedUser.classList.contains('active')) {
        const nbrMsg = notifiedUser.querySelector('.nbr-msg');
        if (nbrMsg) {
            nbrMsg.classList.remove('hidden');
            nbrMsg.textContent = '1';
        }
    }
}

function onLogout() {
    if (stompClient && stompClient.connected) {
        stompClient.send("/app/user.disconnectUser",
            {},
            JSON.stringify({
                displayName: nickname,
                fullName: fullname,
                status: 'OFFLINE'
            })
        );
    }
    window.location.reload();
}

usernameForm.addEventListener('submit', connect, true);
messageForm.addEventListener('submit', sendMessage, true);
logout.addEventListener('click', onLogout, true);
window.onbeforeunload = () => onLogout();