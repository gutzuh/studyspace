export function getAuthenticatedUserId(request: Request): string | null {
  const explicitUserId = request.headers.get("x-user-id")?.trim();
  if (explicitUserId) {
    return explicitUserId;
  }

  const authHeader = request.headers.get("authorization")?.trim();
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}
