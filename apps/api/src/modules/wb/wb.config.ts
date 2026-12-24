export function isWbMock(request: Request) {
  return process.env.NODE_ENV !== 'production' && request.headers.get('X-WB-Mock') === 'true';
}
