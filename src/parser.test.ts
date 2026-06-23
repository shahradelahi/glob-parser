import { describe, expect, it } from 'vitest';

import { Lexer } from './lexer';
import { Parser } from './parser';

describe('Parser', () => {
  it('should parse basic path', () => {
    const tokens = new Lexer('foo/bar').tokenize();
    const ast = new Parser(tokens).parse();
    expect(ast).toEqual({
      type: 'Root',
      value: '',
      children: [
        { type: 'Text', value: 'foo' },
        { type: 'Slash', value: '/' },
        { type: 'Text', value: 'bar' },
      ],
    });
  });

  it('should parse wildcards', () => {
    const tokens = new Lexer('src/**/*.ts').tokenize();
    const ast = new Parser(tokens).parse();
    expect(ast).toEqual({
      type: 'Root',
      value: '',
      children: [
        { type: 'Text', value: 'src' },
        { type: 'Slash', value: '/' },
        { type: 'Globstar', value: '**' },
        { type: 'Slash', value: '/' },
        { type: 'Star', value: '*' },
        { type: 'Text', value: '.ts' },
      ],
    });
  });

  it('should parse range braces', () => {
    const tokens = new Lexer('{1..10}').tokenize();
    const ast = new Parser(tokens).parse();
    expect(ast).toEqual({
      type: 'Root',
      value: '',
      children: [{ type: 'Brace', value: '1..10' }],
    });
  });

  it('should parse list braces with nested expressions', () => {
    const tokens = new Lexer('{a,b,c}').tokenize();
    const ast = new Parser(tokens).parse();
    expect(ast).toEqual({
      type: 'Root',
      value: '',
      children: [
        {
          type: 'Brace',
          value: '',
          children: [
            { type: 'Root', value: '', children: [{ type: 'Text', value: 'a' }] },
            { type: 'Root', value: '', children: [{ type: 'Text', value: 'b' }] },
            { type: 'Root', value: '', children: [{ type: 'Text', value: 'c' }] },
          ],
        },
      ],
    });
  });

  it('should parse brackets with negation', () => {
    const tokens = new Lexer('[!a-z]').tokenize();
    const ast = new Parser(tokens).parse();
    expect(ast).toEqual({
      type: 'Root',
      value: '',
      children: [{ type: 'Bracket', value: 'a-z', negated: true }],
    });

    const tokensCaret = new Lexer('[^0-9]').tokenize();
    const astCaret = new Parser(tokensCaret).parse();
    expect(astCaret).toEqual({
      type: 'Root',
      value: '',
      children: [{ type: 'Bracket', value: '0-9', negated: true }],
    });
  });

  it('should parse extglobs with multiple options', () => {
    const tokens = new Lexer('!(foo|bar)').tokenize();
    const ast = new Parser(tokens).parse();
    expect(ast).toEqual({
      type: 'Root',
      value: '',
      children: [
        {
          type: 'Extglob',
          value: '',
          modifier: '!',
          children: [
            { type: 'Root', value: '', children: [{ type: 'Text', value: 'foo' }] },
            { type: 'Root', value: '', children: [{ type: 'Text', value: 'bar' }] },
          ],
        },
      ],
    });
  });

  it('should handle unbalanced braces, brackets, and extglobs by downgrading them to literal text', () => {
    const unbalBrace = new Parser(new Lexer('{foo,bar').tokenize()).parse();
    expect(unbalBrace).toEqual({
      type: 'Root',
      value: '',
      children: [
        { type: 'Text', value: '{' },
        { type: 'Text', value: 'foo' },
        { type: 'Text', value: ',' },
        { type: 'Text', value: 'bar' },
      ],
    });

    const unbalBracket = new Parser(new Lexer('[a-z').tokenize()).parse();
    expect(unbalBracket).toEqual({
      type: 'Root',
      value: '',
      children: [
        { type: 'Text', value: '[' },
        { type: 'Text', value: 'a-z' },
      ],
    });

    const unbalExtglob = new Parser(new Lexer('!(foo|bar').tokenize()).parse();
    expect(unbalExtglob).toEqual({
      type: 'Root',
      value: '',
      children: [
        { type: 'Text', value: '!(' },
        { type: 'Text', value: 'foo' },
        { type: 'Text', value: '|' },
        { type: 'Text', value: 'bar' },
      ],
    });
  });

  it('should optimize consecutive globstars and adjacent wildcards in AST', () => {
    // 1. Collapse adjacent wildcards within segments (e.g. ***)
    const tokens1 = new Lexer('foo/***').tokenize();
    const ast1 = new Parser(tokens1).parse();
    expect(ast1).toEqual({
      type: 'Root',
      value: '',
      children: [
        { type: 'Text', value: 'foo' },
        { type: 'Slash', value: '/' },
        { type: 'Star', value: '*' },
      ],
    });

    // 2. Collapse consecutive globstar segments (e.g. **/**/**)
    const tokens2 = new Lexer('foo/**/**/**/bar').tokenize();
    const ast2 = new Parser(tokens2).parse();
    expect(ast2).toEqual({
      type: 'Root',
      value: '',
      children: [
        { type: 'Text', value: 'foo' },
        { type: 'Slash', value: '/' },
        { type: 'Globstar', value: '**' },
        { type: 'Slash', value: '/' },
        { type: 'Text', value: 'bar' },
      ],
    });
  });

  it('should throw SyntaxError in strict mode for unbalanced symbols', () => {
    expect(() =>
      new Parser(new Lexer('{foo,bar').tokenize(), { strict: true }).parse()
    ).toThrowError(/Unclosed brace "{" at position 0/);

    expect(() => new Parser(new Lexer('[a-z').tokenize(), { strict: true }).parse()).toThrowError(
      /Unclosed bracket "\[" at position 0/
    );

    expect(() =>
      new Parser(new Lexer('!(foo|bar').tokenize(), { strict: true }).parse()
    ).toThrowError(/Unclosed extglob "!\(" at position 0/);
  });
});
