package Fourth_Argument.eris.messagingstompwebsocket.user;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
public class UserController {
    private final UserService service;
    private final SimpMessagingTemplate messagingTemplate; // ✅ AJOUT

    @MessageMapping("/user.addUser")
    @SendTo("/topic/public")
    public User addUser(@Payload User user) {
        service.saveUser(user);
        return user;
    }

    @MessageMapping("/user.disconnectUser")
    @SendTo("/topic/public")
    public User disconnect(@Payload User user) {
        service.disconnect(user);
        return user;
    }

    @GetMapping("/users")
    public ResponseEntity<List<User>> findConnectedUsers() {
        return ResponseEntity.ok(service.findConnectedUsers());
    }
    
    // ✅ NOUVELLE MÉTHODE
    @MessageMapping("/user.typing")
    public void handleTyping(@Payload TypingNotification notification) {
        System.out.println("⌨️ Typing notification from: " + notification.getSenderId() + 
                           " to: " + notification.getRecipientId() + 
                           " | Status: " + notification.getTyping());
        
        // Optionnel : Sauvegarder le statut en mémoire
        TypingStatus status = notification.getTyping().equals("TYPING") 
            ? TypingStatus.TYPING 
            : TypingStatus.NOT_TYPING;
        service.setTypingStatus(notification.getSenderId(), status);
        
        // Transférer au destinataire
        messagingTemplate.convertAndSend(
            "/user/" + notification.getRecipientId() + "/queue/typing",
            notification
        );
        
        System.out.println("✅ Typing notification sent to: " + notification.getRecipientId());
    }
}