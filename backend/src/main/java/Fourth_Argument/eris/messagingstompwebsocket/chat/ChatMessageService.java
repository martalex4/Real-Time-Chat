package Fourth_Argument.eris.messagingstompwebsocket.chat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import Fourth_Argument.eris.messagingstompwebsocket.chatroom.ChatRoomService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatMessageService {

    private final Map<String, ChatMessage> messages = new ConcurrentHashMap<>();
    private final ChatRoomService chatRoomService;

    public ChatMessage save(ChatMessage chatMessage) {
        var chatId = chatRoomService.getChatRoomId(
            chatMessage.getSenderId(),
            chatMessage.getRecipientId(),
            true
        ).orElseThrow(() -> new IllegalStateException("Chat room not found"));
        
        chatMessage.setChatId(chatId);
        chatMessage.setId(UUID.randomUUID().toString());
        
        messages.put(chatMessage.getId(), chatMessage);
        System.out.println("📨 Message saved: " + chatMessage.getContent());
        
        return chatMessage;
    }

    public List<ChatMessage> findByChatMessages(String senderId, String recipientId) {
        var chatId = chatRoomService.getChatRoomId(senderId, recipientId, false);
        
        return chatId.map(id -> 
            messages.values().stream()
                .filter(msg -> msg.getChatId().equals(id))
                .collect(Collectors.toList())
        ).orElse(new ArrayList<>());
    }
}