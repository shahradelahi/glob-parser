import { describe, expect, it } from 'vitest';

import { Lexer } from './lexer';

describe('Lexer', () => {
  it('should tokenize basic path', () => {
    const lexer = new Lexer('foo/bar');
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'TEXT', value: 'foo', start: 0, end: 3 },
      { type: 'SLASH', value: '/', start: 3, end: 4 },
      { type: 'TEXT', value: 'bar', start: 4, end: 7 },
    ]);
  });

  it('should tokenize stars and globstars', () => {
    const lexer = new Lexer('src/**/*.ts');
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'TEXT', value: 'src', start: 0, end: 3 },
      { type: 'SLASH', value: '/', start: 3, end: 4 },
      { type: 'GLOBSTAR', value: '**', start: 4, end: 6 },
      { type: 'SLASH', value: '/', start: 6, end: 7 },
      { type: 'STAR', value: '*', start: 7, end: 8 },
      { type: 'TEXT', value: '.ts', start: 8, end: 11 },
    ]);
  });

  it('should tokenize braces', () => {
    const lexer = new Lexer('{a,b,c}');
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'BRACE_OPEN', value: '{', start: 0, end: 1 },
      { type: 'TEXT', value: 'a', start: 1, end: 2 },
      { type: 'COMMA', value: ',', start: 2, end: 3 },
      { type: 'TEXT', value: 'b', start: 3, end: 4 },
      { type: 'COMMA', value: ',', start: 4, end: 5 },
      { type: 'TEXT', value: 'c', start: 5, end: 6 },
      { type: 'BRACE_CLOSE', value: '}', start: 6, end: 7 },
    ]);
  });

  it('should tokenize extglobs', () => {
    const lexer = new Lexer('!(foo|bar)');
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'EXTGLOB_OPEN', value: '!(', start: 0, end: 2 },
      { type: 'TEXT', value: 'foo', start: 2, end: 5 },
      { type: 'PIPE', value: '|', start: 5, end: 6 },
      { type: 'TEXT', value: 'bar', start: 6, end: 9 },
      { type: 'PAREN_CLOSE', value: ')', start: 9, end: 10 },
    ]);
  });

  it('should support disabling extglobs via options', () => {
    const lexer = new Lexer('!(foo|bar)', { noextglob: true });
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'EXCLAMATION', value: '!', start: 0, end: 1 },
      { type: 'PAREN_OPEN', value: '(', start: 1, end: 2 },
      { type: 'TEXT', value: 'foo', start: 2, end: 5 },
      { type: 'PIPE', value: '|', start: 5, end: 6 },
      { type: 'TEXT', value: 'bar', start: 6, end: 9 },
      { type: 'PAREN_CLOSE', value: ')', start: 9, end: 10 },
    ]);
  });

  it('should handle escape characters when windows options is false', () => {
    const lexer = new Lexer('foo\\*bar', { windows: false });
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'TEXT', value: 'foo', start: 0, end: 3 },
      { type: 'TEXT', value: '*', start: 3, end: 5 },
      { type: 'TEXT', value: 'bar', start: 5, end: 8 },
    ]);
  });

  it('should preserve escape character if unescape option is true', () => {
    const lexer = new Lexer('foo\\*bar', { windows: false, unescape: true });
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'TEXT', value: 'foo', start: 0, end: 3 },
      { type: 'TEXT', value: '\\*', start: 3, end: 5 },
      { type: 'TEXT', value: 'bar', start: 5, end: 8 },
    ]);
  });

  it('should normalize Windows backslashes as path separators if windows option is not false', () => {
    const lexer = new Lexer('foo\\bar\\baz');
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'TEXT', value: 'foo', start: 0, end: 3 },
      { type: 'SLASH', value: '/', start: 3, end: 4 },
      { type: 'TEXT', value: 'bar', start: 4, end: 7 },
      { type: 'SLASH', value: '/', start: 7, end: 8 },
      { type: 'TEXT', value: 'baz', start: 8, end: 11 },
    ]);
  });

  it('should treat backslash as escape on windows if preceding a special character', () => {
    const lexer = new Lexer('foo\\*bar');
    const tokens = lexer.tokenize();
    expect(tokens).toEqual([
      { type: 'TEXT', value: 'foo', start: 0, end: 3 },
      { type: 'TEXT', value: '*', start: 3, end: 5 },
      { type: 'TEXT', value: 'bar', start: 5, end: 8 },
    ]);
  });
});
