import { createCodeFrame } from '@se-oss/code-frame';

/**
 * Base error class for all glob-related errors.
 */
export class GlobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GlobError';
  }
}

/**
 * Error thrown on invalid or unbalanced glob syntax under strict mode.
 */
export class GlobSyntaxError extends GlobError {
  readonly #index: number;
  readonly #pattern: string;

  constructor(message: string, index: number, pattern: string) {
    const visual = createCodeFrame(pattern, index);
    super(`${message}${visual}`);
    this.name = 'GlobSyntaxError';
    this.#index = index;
    this.#pattern = pattern;
  }

  /**
   * The 0-based character index where the syntax error was detected.
   */
  get index(): number {
    return this.#index;
  }

  /**
   * The original glob pattern that failed to parse.
   */
  get pattern(): string {
    return this.#pattern;
  }
}

/**
 * Error thrown when a parsed glob pattern exceeds safety limits.
 */
export class GlobLimitError extends GlobError {
  constructor(message: string) {
    super(message);
    this.name = 'GlobLimitError';
  }
}
