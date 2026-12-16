package hre.dev.springboot_backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import hre.dev.springboot_backend.dto.LoginRequestDTO;
import hre.dev.springboot_backend.dto.LoginResponseDTO;
import hre.dev.springboot_backend.model.User;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserService userService;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setUsername("EduardoQA");
        user.setEmail("eduardo.qa@kochatracks.com");
        user.setRole("USER");
    }

    @Test
    @DisplayName("login() returns a signed token and the authenticated user")
    void loginReturnsTokenAndUser() {
        when(userService.authenticate("eduardo.qa@kochatracks.com", "KochaTracks2026!"))
                .thenReturn(user);
        when(jwtService.generateToken(user)).thenReturn("signed.jwt.token");
        when(jwtService.getExpirationMs()).thenReturn(3_600_000L);

        LoginResponseDTO response = authService.login(
                new LoginRequestDTO("eduardo.qa@kochatracks.com", "KochaTracks2026!")
        );

        assertThat(response.token()).isEqualTo("signed.jwt.token");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(3_600L);
        assertThat(response.user().id()).isEqualTo(1L);
        assertThat(response.user().username()).isEqualTo("EduardoQA");
        assertThat(response.user().role()).isEqualTo("USER");
    }

    @Test
    @DisplayName("login() propagates invalid credentials without creating a token")
    void loginWithInvalidCredentialsDoesNotCreateToken() {
        when(userService.authenticate("eduardo.qa@kochatracks.com", "wrong"))
                .thenThrow(new IllegalArgumentException("Credenciales inválidas"));

        assertThatThrownBy(() -> authService.login(
                new LoginRequestDTO("eduardo.qa@kochatracks.com", "wrong")
        )).isInstanceOf(IllegalArgumentException.class);

        verifyNoInteractions(jwtService);
    }

    @Test
    @DisplayName("login() rejects blank credentials without querying users")
    void loginWithBlankCredentialsDoesNotCreateToken() {
        assertThatThrownBy(() -> authService.login(new LoginRequestDTO(" ", "")))
                .isInstanceOf(IllegalArgumentException.class);

        verifyNoInteractions(userService, jwtService);
    }
}
