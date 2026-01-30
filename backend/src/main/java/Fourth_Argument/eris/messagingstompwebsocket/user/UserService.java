package Fourth_Argument.eris.messagingstompwebsocket.user;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

@Service
public class UserService {

    // Stockage en mémoire
    private final Map<String, User> users = new ConcurrentHashMap<>();
    
    public void saveUser(User user) {
        user.setStatus(UserStatus.ONLINE);
        users.put(user.getDisplayName(), user);
        System.out.println("✅ User saved: " + user.getDisplayName() + " (" + user.getFullName() + ")");
    }

    public void disconnect(User user) {
        User storedUser = users.get(user.getDisplayName());
        if (storedUser != null) {
            storedUser.setStatus(UserStatus.OFFLINE);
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
}