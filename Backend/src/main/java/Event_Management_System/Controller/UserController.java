package Event_Management_System.Controller;

import Event_Management_System.DTO.RequestDTO.UserRequest;
import Event_Management_System.DTO.ResponseDTO.UserResponse;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.UserRepository;
import Event_Management_System.Service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody UserRequest dto) {
        return ResponseEntity.ok(userService.createUser(dto));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id, Authentication authentication) {
        requireSelfOrAdmin(id, authentication);
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<UserResponse> updateUser(@PathVariable Long id,
                                              @Valid @RequestBody UserRequest dto,
                                              Authentication authentication) {
        boolean isAdmin = isAdmin(authentication);
        requireSelfOrAdmin(id, authentication, isAdmin);

        if (!isAdmin) {

            User existing = userRepository.findById(id)
                    .orElseThrow(() -> new NotFoundException("User not found with id: " + id));
            dto.setRole(existing.getRole());
        }

        return ResponseEntity.ok(userService.updateUser(id, dto));
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    private void requireSelfOrAdmin(Long targetId, Authentication authentication) {
        requireSelfOrAdmin(targetId, authentication, isAdmin(authentication));
    }

    private void requireSelfOrAdmin(Long targetId, Authentication authentication, boolean isAdmin) {
        if (isAdmin) {
            return;
        }
        User currentUser = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Logged-in user not found"));
        if (!currentUser.getUserId().equals(targetId)) {
            throw new AccessDeniedException("You can only access your own account");
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.ok("User deleted successfully");
    }

    @GetMapping("/role/{role}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserResponse>> getUsersByRole(@PathVariable String role) {
        return ResponseEntity.ok(userService.getUsersByRole(role));
    }

}
