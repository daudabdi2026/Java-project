package Event_Management_System.Service;

import Event_Management_System.DTO.ResponseDTO.LoginResponse;
import Event_Management_System.DTO.ResponseDTO.RegisterResponse;
import Event_Management_System.DTO.RequestDTO.LoginRequest;
import Event_Management_System.DTO.RequestDTO.RegisterRequest;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.DuplicateResourceException;
import Event_Management_System.Repository.UserRepository;
import Event_Management_System.Security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public RegisterResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        String role = (userRepository.count() == 0) ? "ADMIN" : "USER";

        User user = new User();
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        User savedUser = userRepository.save(user);

        String token = jwtUtil.generateToken(savedUser.getEmail(), savedUser.getRole());
        return buildRegisterResponse(savedUser, token);
    }

    public LoginResponse login(LoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        boolean passwordMatches = passwordEncoder.matches(request.getPassword(), user.getPassword());
        if (!passwordMatches) {
            throw new BadCredentialsException("Invalid email or password");
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole());
        return buildLoginResponse(user, token);
    }

    private LoginResponse buildLoginResponse(User user, String token) {
        LoginResponse response = new LoginResponse();
        response.setToken(token);
        response.setTokenType("Bearer");
        response.setUserId(user.getUserId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setRole("ROLE_" + user.getRole());
        return response;
    }

    private RegisterResponse buildRegisterResponse(User user, String token) {
        RegisterResponse response = new RegisterResponse();
        response.setToken(token);
        response.setTokenType("Bearer");
        response.setUserId(user.getUserId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setRole("ROLE_" + user.getRole());
        return response;
    }
}
