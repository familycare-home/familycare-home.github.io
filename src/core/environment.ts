export function assertSafeEnvironment(
  topWindow: Window | null,
  currentWindow: Window,
  subtle: SubtleCrypto | undefined,
): void {
  if (topWindow !== currentWindow) throw new Error('IFRAME_NOT_ALLOWED')
  if (!subtle) throw new Error('WEB_CRYPTO_REQUIRED')
}
