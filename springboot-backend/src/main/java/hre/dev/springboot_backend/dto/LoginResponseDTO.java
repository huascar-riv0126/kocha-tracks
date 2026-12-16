package hre.dev.springboot_backend.dto;

public record LoginResponseDTO(
        String token,
        String tokenType,
        long expiresIn,
        UserResponseDTO user
) {
}
