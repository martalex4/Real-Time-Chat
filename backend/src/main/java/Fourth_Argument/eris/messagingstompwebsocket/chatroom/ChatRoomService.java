package Fourth_Argument.eris.messagingstompwebsocket.chatroom;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

@Service
public class ChatRoomService {

    private final Map<String, ChatRoom> chatRooms = new ConcurrentHashMap<>();
    
    public Optional<String> getChatRoomId(
        String senderId,
        String recipientId,
        boolean createNewRoomIfNotExists
    ) {
        // ✅ CORRECTION : Utiliser une clé ordonnée
        String key = generateOrderedKey(senderId, recipientId);
        
        System.out.println("🔍 Looking for chat room with key: " + key);
        
        if (chatRooms.containsKey(key)) {
            String chatId = chatRooms.get(key).getChatId();
            System.out.println("✅ Found existing room: " + chatId);
            return Optional.of(chatId);
        }
        
        if (createNewRoomIfNotExists) {
            String chatId = createChatId(senderId, recipientId);
            System.out.println("🆕 Created new room: " + chatId);
            return Optional.of(chatId);
        }
        
        System.out.println("❌ No room found");
        return Optional.empty();
    }

    // ✅ NOUVELLE MÉTHODE : Générer une clé ordonnée alphabétiquement
    private String generateOrderedKey(String user1, String user2) {
        if (user1.compareTo(user2) < 0) {
            return user1 + "_" + user2;
        } else {
            return user2 + "_" + user1;
        }
    }

    private String createChatId(String senderId, String recipientId) {
        // ✅ UTILISER LA CLÉ ORDONNÉE
        String chatId = generateOrderedKey(senderId, recipientId);
        String key = generateOrderedKey(senderId, recipientId);

        ChatRoom room = ChatRoom.builder()
                .id(UUID.randomUUID().toString())
                .chatId(chatId)
                .senderId(senderId)
                .recipientId(recipientId)
                .build();

        // ✅ STOCKER AVEC UNE SEULE CLÉ ORDONNÉE
        chatRooms.put(key, room);
        
        System.out.println("💬 Chat room created | chatId: " + chatId + " | key: " + key);
        return chatId;
    }
}
