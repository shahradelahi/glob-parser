<h1 align="center">
  <sup>@se-oss/glob-parser</sup>
  <br>
  <a href="https://github.com/shahradelahi/glob-parser/actions/workflows/ci.yml"><img src="https://github.com/shahradelahi/glob-parser/actions/workflows/ci.yml/badge.svg?branch=main&event=push" alt="CI"></a>
  <a href="https://www.npmjs.com/package/@se-oss/glob-parser"><img src="https://img.shields.io/npm/v/@se-oss/glob-parser.svg" alt="NPM Version"></a>
  <a href="/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat" alt="MIT License"></a>
  <a href="https://bundlephobia.com/package/@se-oss/glob-parser"><img src="https://img.shields.io/bundlephobia/minzip/@se-oss/glob-parser" alt="npm bundle size"></a>
  <a href="https://packagephobia.com/result?p=@se-oss/glob-parser"><img src="https://packagephobia.com/badge?p=@se-oss/glob-parser" alt="Install Size"></a>
</h1>

_@se-oss/glob-parser_ is a high-performance parser and lexer for glob patterns, built to construct compliant Abstract Syntax Trees (AST).

---

- [Installation](#-installation)
- [Usage](#-usage)
- [Documentation](#-documentation)
- [Contributing](#-contributing)
- [License](#license)

## 📦 Installation

```bash
npm install @se-oss/glob-parser
```

<details>
<summary>Install using your favorite package manager</summary>

**pnpm**

```bash
pnpm install @se-oss/glob-parser
```

**yarn**

```bash
yarn add @se-oss/glob-parser
```

</details>

## 📖 Usage

### Basic Usage

Convert a glob pattern into a list of tokens and compile it into a standard AST.

```ts
import { Lexer, Parser } from '@se-oss/glob-parser';

const tokens = new Lexer('src/**/*.ts').tokenize();
const ast = new Parser(tokens).parse();
```

### Advanced Options

Toggle features like Windows path normalization and disabling extglobs.

```ts
const lexer = new Lexer('foo\\*bar', {
  windows: false, // Do not normalize backslash to forward slash
  unescape: true, // Retain escape characters in tokens
});
```

### AST Optimization

The parser automatically compresses redundant globstars and consecutive wildcards.

```ts
// "foo/**/**/**/bar" resolves to a single globstar segment
const tokens = new Lexer('foo/**/**/**/bar').tokenize();
const ast = new Parser(tokens).parse();
```

### Strict Syntax Validation

Enable strict checks to throw syntax errors on unbalanced braces, brackets, or extglobs.

```ts
import { Lexer, Parser } from '@se-oss/glob-parser';

try {
  const tokens = new Lexer('{foo,bar').tokenize();
  const ast = new Parser(tokens, { strict: true }).parse();
} catch (err) {
  console.error(err.message);
  // Unclosed brace "{" at position 0
}
```

## 📚 Documentation

For all configuration options, please see [the API docs](https://www.jsdocs.io/package/@se-oss/glob-parser).

## 🤝 Contributing

Want to contribute? Awesome! To show your support is to star the project, or to raise issues on [GitHub](https://github.com/shahradelahi/glob-parser).

Thanks again for your support, it is much appreciated! 🙏

## License

[MIT](/LICENSE) © [Shahrad Elahi](https://github.com/shahradelahi) and [contributors](https://github.com/shahradelahi/glob-parser/graphs/contributors).
