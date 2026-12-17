package hre.dev.springboot_backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import hre.dev.springboot_backend.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

class JwtServiceTest {

    private static final String SECRET =
            "kocha-tracks-test-secret-key-with-at-least-32-bytes";
    private static final long EXPIRATION_MS = 60_000L;

    private JwtService jwtService;
    private User user;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(SECRET, EXPIRATION_MS);

        user = new User();
        user.setId(7L);
        user.setUsername("eduardo_qa");
        user.setEmail("eduardo.qa@kochatracks.com");
        user.setRole("ADMIN");
    }

    @Test
    @DisplayName("generateToken() includes user identification, roles and expiration")
    void generateTokenIncludesClaims() {
        String token = jwtService.generateToken(user);
        Claims claims = jwtService.parseToken(token);

        assertThat(claims.getSubject()).isEqualTo("7");
        assertThat(claims.get("email", String.class)).isEqualTo("eduardo.qa@kochatracks.com");
        assertThat(claims.get("username", String.class)).isEqualTo("eduardo_qa");
        assertThat(claims.get("roles", List.class)).containsExactly("ADMIN");
        assertThat(claims.getIssuedAt()).isNotNull();
        assertThat(claims.getExpiration()).isNotNull();
        assertThat(
                claims.getExpiration().toInstant().toEpochMilli()
                        - claims.getIssuedAt().toInstant().toEpochMilli()
        ).isEqualTo(EXPIRATION_MS);
    }

    @Test
    @DisplayName("isValidToken() accepts a token signed by this service")
    void validTokenIsAccepted() {
        String token = jwtService.generateToken(user);

        assertThat(jwtService.isValidToken(token)).isTrue();
    }

    @Test
    @DisplayName("isValidToken() rejects an expired token")
    void expiredTokenIsRejected() {
        JwtService expiredJwtService = new JwtService(SECRET, -1_000L);
        String expiredToken = expiredJwtService.generateToken(user);

        assertThat(jwtService.isValidToken(expiredToken)).isFalse();
        assertThatThrownBy(() -> jwtService.parseToken(expiredToken))
                .isInstanceOf(JwtException.class);
    }

    @Test
    @DisplayName("parseToken() rejects a token signed with another secret")
    void tokenWithAnotherSecretIsRejected() {
        JwtService otherService = new JwtService(
                "another-secret-key-that-is-long-enough-for-hs256",
                EXPIRATION_MS
        );
        String token = otherService.generateToken(user);

        assertThat(jwtService.isValidToken(token)).isFalse();
        assertThatThrownBy(() -> jwtService.parseToken(token))
                .isInstanceOf(JwtException.class);
    }

    @Test
    @DisplayName("isValidToken() rejects malformed tokens")
    void malformedTokenIsRejected() {
        assertThat(jwtService.isValidToken("not-a-jwt")).isFalse();
    }
}
