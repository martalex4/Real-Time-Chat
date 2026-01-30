package Fourth_Argument.eris.messagingstompwebsocket.user;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class User {
    private String displayName;
    private String fullName;
    private UserStatus status;
    private TypingStatus typing;
}