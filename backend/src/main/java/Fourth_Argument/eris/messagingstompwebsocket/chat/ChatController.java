package Fourth_Argument.eris.messagingstompwebsocket.chat;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
public class ChatController {
    
    private final SimpMessagingTemplate messagingTemplate;
    private final ChatMessageService chatMessageService;

    @MessageMapping("/chat")
    public void processMessage(@Payload ChatMessage chatMessage) {
        System.out.println("📥 Received message: " + chatMessage.getContent() + " | from: " + chatMessage.getSenderId() + " to: " + chatMessage.getRecipientId());
        
        ChatMessage savedMsg = chatMessageService.save(chatMessage);
        
        System.out.println("📤 Sending to user: " + chatMessage.getRecipientId() + " via /user/" + chatMessage.getRecipientId() + "/queue/messages");
        
        // ✅ IMPORTANT : Envoyer le message COMPLET
        messagingTemplate.convertAndSendToUser(
            chatMessage.getRecipientId(),
            "/queue/messages",
            savedMsg
        );
        
        System.out.println("✅ Message sent!");
    }

    @GetMapping("/messages/{senderId}/{recipientId}")
    public ResponseEntity<List<ChatMessage>> findChatMessages(
        @PathVariable("senderId") String senderId,
        @PathVariable("recipientId") String recipientId
    ) {
        return ResponseEntity.ok(chatMessageService.findByChatMessages(senderId, recipientId));
    }
}