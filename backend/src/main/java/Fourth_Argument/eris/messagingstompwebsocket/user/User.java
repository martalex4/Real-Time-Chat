package Fourth_Argument.eris.messagingstompwebsocket.user;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.Data;

@Data
@Document
public class User {
    @Id
    private String displayName;  // nickname
    private String fullName;      // ✅ AJOUT
    private UserStatus status;
    private TypingStatus typing;
}