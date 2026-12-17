package hre.dev.springboot_backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import hre.dev.springboot_backend.dto.LoginRequestDTO;
import hre.dev.springboot_backend.dto.LoginResponseDTO;
import hre.dev.springboot_backend.dto.UserResponseDTO;
import hre.dev.springboot_backend.service.AuthService;

@WebMvcTest(AuthController.class)
class AuthControllerTest extends ControllerTestSupport {

    private static final String LOGIN_URL = "/api/v1/auth/login";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @Test
    @DisplayName("POST /api/v1/auth/login returns a JWT for valid credentials")
    void loginReturnsJwt() throws Exception {
        LoginResponseDTO response = new LoginResponseDTO(
                "signed.jwt.token",
                "Bearer",
                3_600L,
                new UserResponseDTO(1L, "EduardoQA", "USER")
        );
        when(authService.login(any(LoginRequestDTO.class))).thenReturn(response);

        mockMvc.perform(post(LOGIN_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "eduardo.qa@kochatracks.com",
                                    "password": "KochaTracks2026!"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("signed.jwt.token"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(3_600))
                .andExpect(jsonPath("$.user.username").value("EduardoQA"))
                .andExpect(jsonPath("$.user.role").value("USER"));
    }

    @Test
    @DisplayName("POST /api/v1/auth/login returns 401 without a token for invalid credentials")
    void invalidLoginReturnsNoToken() throws Exception {
        when(authService.login(any(LoginRequestDTO.class)))
                .thenThrow(new IllegalArgumentException("Credenciales inválidas"));

        mockMvc.perform(post(LOGIN_URL)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "eduardo.qa@kochatracks.com",
                                    "password": "wrong"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.token").doesNotExist());
    }
}
