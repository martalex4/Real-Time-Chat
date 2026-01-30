package Fourth_Argument.eris.messagingstompwebsocket.user;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final Map<String, User> users = new ConcurrentHashMap<>();
    
    public void saveUser(User user) {
        user.setStatus(UserStatus.ONLINE);
        user.setTyping(TypingStatus.NOT_TYPING); // ✅ Initialiser à NOT_TYPING
        users.put(user.getDisplayName(), user);
        System.out.println("✅ User saved: " + user.getDisplayName() + " (" + user.getFullName() + ")");
    }

    public void disconnect(User user) {
        User storedUser = users.get(user.getDisplayName());
        if (storedUser != null) {
            storedUser.setStatus(UserStatus.OFFLINE);
            storedUser.setTyping(TypingStatus.NOT_TYPING); // ✅ Réinitialiser
            users.put(user.getDisplayName(), storedUser);
            System.out.println("❌ User disconnected: " + user.getDisplayName());
        }
    }

    public List<User> findConnectedUsers() {
        List<User> connectedUsers = users.values().stream()
            .filter(user -> user.getStatus() == UserStatus.ONLINE)
            .collect(Collectors.toList());
        
        System.out.println("👥 Connected users: " + connectedUsers.size());
        return connectedUsers;
    }
    
    // ✅ NOUVELLE MÉTHODE
    public void setTypingStatus(String displayName, TypingStatus typingStatus) {
        User user = users.get(displayName);
        if (user != null) {
            user.setTyping(typingStatus);
            System.out.println("⌨️ User " + displayName + " typing status: " + typingStatus);
        }
    }
    
    // ✅ OPTIONNEL
    public TypingStatus getTypingStatus(String displayName) {
        User user = users.get(displayName);
        return user != null ? user.getTyping() : TypingStatus.NOT_TYPING;
    }
}