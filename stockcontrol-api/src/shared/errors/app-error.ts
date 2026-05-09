export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(message: string, code: string, details?: unknown) {
    return new AppError(message, 400, code, details);
  }

  static unauthorized(message = "No autorizado") {
    return new AppError(message, 401, "UNAUTHORIZED");
  }

  static forbidden(message = "No tiene permisos") {
    return new AppError(message, 403, "FORBIDDEN");
  }

  static notFound(entity: string) {
    return new AppError(`${entity} no encontrado`, 404, "NOT_FOUND");
  }

  static conflict(message: string, code: string) {
    return new AppError(message, 409, code);
  }
}
