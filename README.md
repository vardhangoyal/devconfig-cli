# ⚡ devconfig

**Generate project config files in seconds, not hours.**

Stop copying config files from old projects. `devconfig` asks a few questions and generates production-ready configs for ESLint, Prettier, TypeScript, Docker, GitHub Actions, and more.

## The Problem

Every new project starts the same way: 30+ minutes hunting down config files, copying from old repos, googling "eslint flat config 2024", fixing incompatible versions, and wondering why Prettier and ESLint are fighting again.

**devconfig fixes this.** One command. A few questions. Done.

## Install

```bash
npm install -g devconfig-cli
```

## Usage

### Interactive Mode (recommended)

```bash
devconfig init
```

This walks you through:
1. Pick your project type (Node, React, Next.js, Vue, Library)
2. Choose TypeScript or JavaScript
3. Select which configs you need
4. Answer a few follow-up questions
5. All files are generated instantly

### Generate a Single Config

```bash
# Add ESLint to current project
devconfig add eslint --ts --framework react

# Add Docker config
devconfig add docker

# Add GitHub Actions CI
devconfig add githubactions
```

### List Available Configs

```bash
devconfig list
```

## What It Generates

| Config | Files | Description |
|--------|-------|-------------|
| **eslint** | `eslint.config.mjs` | ESLint 9 flat config with framework-specific rules |
| **prettier** | `.prettierrc`, `.prettierignore` | Consistent code formatting |
| **typescript** | `tsconfig.json` | Strict, sensible TypeScript config |
| **docker** | `Dockerfile`, `.dockerignore` | Multi-stage production Docker build |
| **githubactions** | `.github/workflows/ci.yml` | CI/CD with matrix testing |
| **gitignore** | `.gitignore` | Stack-aware gitignore |
| **editorconfig** | `.editorconfig` | Consistent editor settings |
| **jest** | `jest.config.json` | Testing config with coverage thresholds |
| **husky** | `.husky/pre-commit`, `.husky/commit-msg` | Git hooks + conventional commits |
| **lint-staged** | `.lintstagedrc` | Run linters on staged files only |

## Framework Support

Configs adapt based on your project type:

- **Node.js** — Backend-focused configs, CommonJS module settings
- **React** — JSX support, React-specific lint rules, jsdom test env
- **Next.js** — Bundler module resolution, standalone Docker output, Next.js plugins
- **Vue** — Vue-specific settings and ignores
- **Library** — Declaration files, declaration maps for publishing

## Examples

### New React + TypeScript project
```bash
mkdir my-app && cd my-app
npm init -y
devconfig init
# → Select React, TypeScript, pick your configs
# → All files generated, ready to go
```

### Add Docker to existing project
```bash
devconfig add docker --framework nextjs
```

### Quick Node.js API setup
```bash
devconfig add eslint --ts --framework node
devconfig add prettier
devconfig add gitignore
```

## Philosophy

- **Opinionated but reasonable** — Defaults follow widely-accepted community standards
- **Modern** — ESLint 9 flat config, not legacy `.eslintrc`
- **No lock-in** — Generated files are plain config files. Edit them however you want
- **Minimal dependencies** — Just the CLI tools you'd install anyway

## Contributing

PRs welcome! Some ideas:

- [ ] Add Tailwind CSS config
- [ ] Add Vitest config
- [ ] Add Biome config (ESLint + Prettier alternative)
- [ ] Add monorepo support (Turborepo / Nx)
- [ ] Add Webpack / Vite config generation
- [ ] Add `.nvmrc` / `.node-version` generation
- [ ] Framework detection from existing `package.json`

## License

MIT
