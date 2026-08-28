const IGNORED_CONSOLE_PATTERNS = [
  /Download the React DevTools/i,
  /props\.pointerEvents is deprecated/i,
  /shadow.*style props are deprecated/i,
  /Use "boxShadow"/i,
  /style\.resizeMode is deprecated/i,
  /style\.tintColor is deprecated/i,
  /useNativeDriver/i,
  /native animated module is missing/i,
  /Running application "main"/i,
  /Development-level warnings/i,
  /Performance optimizations/i,
];

function shouldIgnoreConsoleMessage(message: string): boolean {
  return IGNORED_CONSOLE_PATTERNS.some((pattern) => pattern.test(message));
}

function patchConsoleMethod(method: 'warn' | 'error' | 'log' | 'info'): void {
  const original = console[method].bind(console);
  console[method] = (...args: unknown[]) => {
    const message = args.map((arg) => String(arg ?? '')).join(' ');
    if (shouldIgnoreConsoleMessage(message)) return;
    original(...args);
  };
}

/** Suppress known react-native-web / React dev noise in the browser console. */
export function setupDevConsole(): void {
  if (!__DEV__ || typeof document === 'undefined') return;

  patchConsoleMethod('warn');
  patchConsoleMethod('error');
  patchConsoleMethod('log');
  patchConsoleMethod('info');
}

setupDevConsole();
