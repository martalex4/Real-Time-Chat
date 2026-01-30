package Fourth_Argument.eris.messagingstompwebsocket.user;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class TypingNotification {
    private String senderId;
    private String recipientId;
    private String typing; // "TYPING" ou "NOT_TYPING"
}