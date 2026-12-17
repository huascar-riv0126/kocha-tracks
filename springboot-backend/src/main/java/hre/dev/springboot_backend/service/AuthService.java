package hre.dev.springboot_backend.service;

import org.springframework.stereotype.Service;

import hre.dev.springboot_backend.dto.LoginRequestDTO;
import hre.dev.springboot_backend.dto.LoginResponseDTO;
import hre.dev.springboot_backend.dto.UserResponseDTO;
import hre.dev.springboot_backend.model.User;

@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS = "Credenciales inválidas";
    private static final long MILLIS_PER_SECOND = 1000;

    private final UserService userService;
    private final JwtService jwtService;

    public AuthService(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    public LoginResponseDTO login(LoginRequestDTO request) {
        if (request == null
                || isBlank(request.email())
                || isBlank(request.password())) {
            throw new IllegalArgumentException(INVALID_CREDENTIALS);
        }

        User user = userService.authenticate(
                request.email().trim(),
                request.password()
        );

        String token = jwtService.generateToken(user);

        return new LoginResponseDTO(
                token,
                "Bearer",
                jwtService.getExpirationMs() / MILLIS_PER_SECOND,
                UserResponseDTO.fromEntity(user)
        );
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
