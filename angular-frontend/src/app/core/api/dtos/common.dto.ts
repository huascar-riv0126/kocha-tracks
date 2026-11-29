/** `PointDTO` del backend: la longitud se serializa como `long`. */
export interface PointDto {
  lat: number;
  long: number;
}

/** `ErrorResponse` del `GlobalExceptionHandler` del backend. */
export interface ErrorResponseDto {
  status: number;
  message: string;
  errors?: { field: string; message: string }[];
}
