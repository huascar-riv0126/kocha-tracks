/** `LoginRequestDTO` del backend. */
export interface LoginRequestDto {
  email: string;
  password: string;
}

/** `UserResponseDTO` del backend. */
export interface UserResponseDto {
  id: number;
  username: string;
  role: string;
}
