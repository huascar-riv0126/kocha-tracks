/** `SourceResponseDTO` del backend; también se usa como body de POST/PUT. */
export interface SourceResponseDto {
  id: number;
  name: string;
  url: string;
  description: string;
}
