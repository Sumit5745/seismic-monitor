export type ApiErrorCode =
  | 'ABORTED'
  | 'TIMEOUT'
  | 'HTTP_ERROR'
  | 'NETWORK'
  | 'INVALID_PAYLOAD';

export class EarthquakeApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;

  constructor(message: string, code: ApiErrorCode, status?: number) {
    super(message);
    this.name = 'EarthquakeApiError';
    this.code = code;
    this.status = status;
  }
}
