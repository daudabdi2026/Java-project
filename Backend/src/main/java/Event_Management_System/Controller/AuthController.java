package Event_Management_System.Controller;

import Event_Management_System.DTO.ResponseDTO.LoginResponse;
import Event_Management_System.DTO.ResponseDTO.RegisterResponse;
import Event_Management_System.DTO.RequestDTO.LoginRequest;
import Event_Management_System.DTO.RequestDTO.RegisterRequest;
import Event_Management_System.Service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }
}
