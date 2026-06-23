import { GlobOptions, Token } from './typings';

/**
 * Lexer for glob patterns. Converts raw glob strings into a list of syntax tokens.
 */
export class Lexer {
  #input: string;
  #index: number;
  #length: number;
  #options: GlobOptions;

  /**
   * Creates an instance of Lexer.
   * @param input The glob pattern to tokenize.
   * @param options Configuration options for glob parsing.
   */
  constructor(input: string, options: GlobOptions = {}) {
    this.#input = input;
    this.#index = 0;
    this.#length = input.length;
    this.#options = options;
  }

  /**
   * Tokenizes the input pattern and returns a list of tokens.
   *
   * @example
   * ```ts
   * const tokens = new Lexer('src/*.ts').tokenize();
   * ```
   */
  tokenize(): Token[] {
    const tokens: Token[] = [];
    while (this.#index < this.#length) {
      const token = this.#next();
      if (token.type === 'EOF') {
        break;
      }
      tokens.push(token);
    }
    return tokens;
  }

  #peek(offset = 0): string {
    const i = this.#index + offset;
    return i < this.#length ? (this.#input[i] ?? '') : '';
  }

  #advance(count = 1): void {
    this.#index += count;
  }

  #isSpecial(char: string, nextChar: string): boolean {
    if (
      char === '*' ||
      char === '?' ||
      char === '{' ||
      char === '}' ||
      char === '[' ||
      char === ']' ||
      char === '(' ||
      char === ')' ||
      char === '|' ||
      char === '!' ||
      char === ',' ||
      char === '/' ||
      char === '\\'
    ) {
      return true;
    }

    // Check for extglob prefixes if extglobs are enabled
    if (!this.#options.noextglob && nextChar === '(') {
      if (char === '@' || char === '+' || char === '?' || char === '!' || char === '*') {
        return true;
      }
    }

    return false;
  }

  #next(): Token {
    if (this.#index >= this.#length) {
      return { type: 'EOF', value: '', start: this.#index, end: this.#index };
    }

    const start = this.#index;
    const char = this.#peek(0);
    const nextChar = this.#peek(1);

    // 1. Handle escaping and backslashes
    if (char === '\\') {
      const windowsNormalize = this.#options.windows !== false;
      if (nextChar === '') {
        // Trailing backslash
        this.#advance(1);
        return { type: 'TEXT', value: '\\', start, end: this.#index };
      }

      // Check if next character is a special character that is being escaped
      if (this.#isSpecial(nextChar, this.#peek(2))) {
        this.#advance(2);
        // We keep the value as the escaped character. If unescape is true, we keep the backslash too.
        const val = this.#options.unescape ? '\\' + nextChar : nextChar;
        return { type: 'TEXT', value: val, start, end: this.#index };
      }

      // If it's on Windows and not escaping a special character, treat \ as a path separator
      if (windowsNormalize) {
        this.#advance(1);
        return { type: 'SLASH', value: '/', start, end: this.#index };
      }

      // Otherwise, it's just a regular escape of a non-special character
      this.#advance(2);
      const val = this.#options.unescape ? '\\' + nextChar : nextChar;
      return { type: 'TEXT', value: val, start, end: this.#index };
    }

    // 2. Slashes (Normalization)
    if (char === '/') {
      this.#advance(1);
      return { type: 'SLASH', value: '/', start, end: this.#index };
    }

    // 3. Extglobs (check before * or ? or !)
    if (!this.#options.noextglob && nextChar === '(') {
      if (char === '@' || char === '!' || char === '*' || char === '+' || char === '?') {
        this.#advance(2);
        return { type: 'EXTGLOB_OPEN', value: char + '(', start, end: this.#index };
      }
    }

    // 4. Globstars and Stars
    if (char === '*') {
      if (!this.#options.noglobstar && nextChar === '*') {
        this.#advance(2);
        return { type: 'GLOBSTAR', value: '**', start, end: this.#index };
      }
      this.#advance(1);
      return { type: 'STAR', value: '*', start, end: this.#index };
    }

    // 5. Questions
    if (char === '?') {
      this.#advance(1);
      return { type: 'QUESTION', value: '?', start, end: this.#index };
    }

    // 6. Braces
    if (char === '{' && !this.#options.nobrace) {
      this.#advance(1);
      return { type: 'BRACE_OPEN', value: '{', start, end: this.#index };
    }
    if (char === '}' && !this.#options.nobrace) {
      this.#advance(1);
      return { type: 'BRACE_CLOSE', value: '}', start, end: this.#index };
    }
    if (char === ',' && !this.#options.nobrace) {
      this.#advance(1);
      return { type: 'COMMA', value: ',', start, end: this.#index };
    }

    // 7. Brackets
    if (char === '[') {
      this.#advance(1);
      return { type: 'BRACKET_OPEN', value: '[', start, end: this.#index };
    }
    if (char === ']') {
      this.#advance(1);
      return { type: 'BRACKET_CLOSE', value: ']', start, end: this.#index };
    }

    // 8. Parentheses (if they are not part of an extglob open, e.g. normal subpatterns or literal parens)
    if (char === '(') {
      this.#advance(1);
      return { type: 'PAREN_OPEN', value: '(', start, end: this.#index };
    }
    if (char === ')') {
      this.#advance(1);
      return { type: 'PAREN_CLOSE', value: ')', start, end: this.#index };
    }

    // 9. Pipes
    if (char === '|') {
      this.#advance(1);
      return { type: 'PIPE', value: '|', start, end: this.#index };
    }

    // 10. Exclamation (Negation or brackets)
    if (char === '!') {
      this.#advance(1);
      return { type: 'EXCLAMATION', value: '!', start, end: this.#index };
    }

    // 11. Read Text Segment
    let value = '';
    while (this.#index < this.#length) {
      const c = this.#peek(0);
      const nc = this.#peek(1);
      if (this.#isSpecial(c, nc)) {
        break;
      }
      value += c;
      this.#advance(1);
    }

    return { type: 'TEXT', value, start, end: this.#index };
  }
}
