const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

// Helper to write a file and return its relative path
async function writeConfig(outputDir, filename, content) {
  const filePath = path.join(outputDir, filename);
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, 'utf-8');
  return filename;
}

// ─── ESLint ──────────────────────────────────────────────
async function generateESLint(ctx) {
  const files = [];

  if (ctx.useTypeScript) {
    // Flat config for ESLint 9+ with TypeScript
    const config = `import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? "import reactPlugin from 'eslint-plugin-react';\nimport reactHooksPlugin from 'eslint-plugin-react-hooks';" : ''}

export default [
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? "\n        ecmaFeatures: { jsx: true }," : ''}
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? "\n      'react': reactPlugin,\n      'react-hooks': reactHooksPlugin," : ''}
    },
    rules: {
      // TypeScript
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/consistent-type-imports': 'warn',

      // General
      'no-console': 'warn',
      'no-debugger': 'error',
      'prefer-const': 'error',
      'no-var': 'error',${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? "\n\n      // React\n      'react/react-in-jsx-scope': 'off',\n      'react-hooks/rules-of-hooks': 'error',\n      'react-hooks/exhaustive-deps': 'warn'," : ''}
    },
  },
  {
    ignores: ['node_modules/', 'dist/', 'build/', 'coverage/', '.next/'],
  },
];
`;
    files.push(await writeConfig(ctx.outputDir, 'eslint.config.mjs', config));
  } else {
    const config = `import js from '@eslint/js';
${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? "import reactPlugin from 'eslint-plugin-react';\nimport reactHooksPlugin from 'eslint-plugin-react-hooks';" : ''}

export default [
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? "\n      ecmaFeatures: { jsx: true }," : ''}
    },${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? `\n    plugins: {\n      'react': reactPlugin,\n      'react-hooks': reactHooksPlugin,\n    },` : ''}
    rules: {
      'no-console': 'warn',
      'no-debugger': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],${ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? "\n      'react/react-in-jsx-scope': 'off',\n      'react-hooks/rules-of-hooks': 'error',\n      'react-hooks/exhaustive-deps': 'warn'," : ''}
    },
  },
  {
    ignores: ['node_modules/', 'dist/', 'build/', 'coverage/', '.next/'],
  },
];
`;
    files.push(await writeConfig(ctx.outputDir, 'eslint.config.mjs', config));
  }

  return files;
}

// ─── Prettier ────────────────────────────────────────────
async function generatePrettier(ctx) {
  const config = {
    semi: true,
    singleQuote: true,
    tabWidth: 2,
    trailingComma: 'es5',
    printWidth: 100,
    bracketSpacing: true,
    arrowParens: 'always',
    endOfLine: 'lf',
  };

  if (ctx.projectType === 'react' || ctx.projectType === 'nextjs' || ctx.projectType === 'vue') {
    config.jsxSingleQuote = false;
    config.bracketSameLine = false;
  }

  const files = [];
  files.push(await writeConfig(ctx.outputDir, '.prettierrc', JSON.stringify(config, null, 2) + '\n'));

  const ignore = `node_modules/
dist/
build/
coverage/
.next/
*.min.js
*.min.css
package-lock.json
yarn.lock
pnpm-lock.yaml
`;
  files.push(await writeConfig(ctx.outputDir, '.prettierignore', ignore));

  return files;
}

// ─── TypeScript ──────────────────────────────────────────
async function generateTypeScript(ctx) {
  const base = {
    compilerOptions: {
      target: 'ES2022',
      module: ctx.projectType === 'nextjs' ? 'esnext' : 'commonjs',
      lib: ['ES2022'],
      strict: true,
      esModuleInterop: true,
      skipLibCheck: true,
      forceConsistentCasingInFileNames: true,
      resolveJsonModule: true,
      declaration: ctx.projectType === 'library',
      declarationMap: ctx.projectType === 'library',
      sourceMap: true,
      outDir: './dist',
      rootDir: './src',
      moduleResolution: ctx.projectType === 'nextjs' ? 'bundler' : 'node',
      allowImportingTsExtensions: false,
      isolatedModules: true,
    },
    include: ['src/**/*'],
    exclude: ['node_modules', 'dist', 'coverage'],
  };

  if (ctx.projectType === 'react' || ctx.projectType === 'nextjs') {
    base.compilerOptions.jsx = 'react-jsx';
    base.compilerOptions.lib.push('DOM', 'DOM.Iterable');
  }

  if (ctx.projectType === 'nextjs') {
    base.compilerOptions.plugins = [{ name: 'next' }];
    base.include.push('next-env.d.ts', '**/*.ts', '**/*.tsx');
  }

  const files = [];
  files.push(await writeConfig(ctx.outputDir, 'tsconfig.json', JSON.stringify(base, null, 2) + '\n'));
  return files;
}

// ─── Docker ──────────────────────────────────────────────
async function generateDocker(ctx) {
  const nodeVer = ctx.nodeVersion || '20';
  const files = [];

  let dockerfile;
  if (ctx.projectType === 'nextjs') {
    dockerfile = `# ── Build stage ──
FROM node:${nodeVer}-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ── Production stage ──
FROM node:${nodeVer}-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
`;
  } else {
    dockerfile = `# ── Build stage ──
FROM node:${nodeVer}-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
${ctx.useTypeScript ? 'RUN npm run build\n' : ''}
# ── Production stage ──
FROM node:${nodeVer}-alpine
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup -g 1001 -S appgroup && \\
    adduser -S appuser -u 1001

COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/${ctx.useTypeScript ? 'dist' : 'src'} ./${ctx.useTypeScript ? 'dist' : 'src'}

USER appuser

EXPOSE 3000

CMD ["node", "${ctx.useTypeScript ? 'dist' : 'src'}/index.js"]
`;
  }

  files.push(await writeConfig(ctx.outputDir, 'Dockerfile', dockerfile));

  const dockerignore = `node_modules
npm-debug.log
dist
build
.next
.git
.gitignore
.env
.env.*
*.md
coverage
.vscode
.idea
Dockerfile
docker-compose*.yml
.dockerignore
`;
  files.push(await writeConfig(ctx.outputDir, '.dockerignore', dockerignore));

  return files;
}

// ─── GitHub Actions ──────────────────────────────────────
async function generateGitHubActions(ctx) {
  const features = ctx.ciFeatures || ['lint', 'test'];
  const files = [];

  let steps = `      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci
`;

  if (features.includes('lint')) {
    steps += `
      - name: Lint
        run: npm run lint
`;
  }

  if (features.includes('test')) {
    steps += `
      - name: Run tests
        run: npm test
`;
  }

  if (features.includes('build')) {
    steps += `
      - name: Build
        run: npm run build
`;
  }

  let workflow = `name: CI

on:
  push:
    branches: [main, master]
  pull_request:
    branches: [main, master]

jobs:
  ci:
    runs-on: ubuntu-latest

    strategy:
      matrix:
        node-version: [18, 20, 22]

    steps:
${steps}`;

  if (features.includes('deploy')) {
    workflow += `
  # ── Deploy (customize for your platform) ──
  deploy:
    needs: ci
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install & Build
        run: |
          npm ci
          npm run build

      - name: Deploy
        run: echo "🚀 Add your deployment command here"
        # Examples:
        # Vercel:  npx vercel --prod --token=\${{ secrets.VERCEL_TOKEN }}
        # AWS S3:  aws s3 sync ./dist s3://your-bucket
        # Railway: railway up
`;
  }

  files.push(await writeConfig(ctx.outputDir, '.github/workflows/ci.yml', workflow));
  return files;
}

// ─── EditorConfig ────────────────────────────────────────
async function generateEditorConfig(ctx) {
  const config = `# https://editorconfig.org
root = true

[*]
indent_style = space
indent_size = 2
end_of_line = lf
charset = utf-8
trim_trailing_whitespace = true
insert_final_newline = true

[*.md]
trim_trailing_whitespace = false

[*.{yml,yaml}]
indent_size = 2

[Makefile]
indent_style = tab
`;

  return [await writeConfig(ctx.outputDir, '.editorconfig', config)];
}

// ─── Gitignore ───────────────────────────────────────────
async function generateGitignore(ctx) {
  let content = `# Dependencies
node_modules/

# Build output
dist/
build/

# Environment
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
logs/
*.log
npm-debug.log*

# Testing
coverage/

# Misc
*.tgz
.cache/
`;

  if (ctx.projectType === 'nextjs') {
    content += `
# Next.js
.next/
out/
`;
  }

  if (ctx.projectType === 'vue') {
    content += `
# Vue
.nuxt/
`;
  }

  return [await writeConfig(ctx.outputDir, '.gitignore', content)];
}

// ─── Jest ────────────────────────────────────────────────
async function generateJest(ctx) {
  const config = {
    testEnvironment: ctx.projectType === 'react' || ctx.projectType === 'nextjs' ? 'jsdom' : 'node',
    roots: ['<rootDir>/src'],
    testMatch: ['**/__tests__/**/*.{js,ts,tsx}', '**/*.{spec,test}.{js,ts,tsx}'],
    collectCoverageFrom: [
      'src/**/*.{js,ts,tsx}',
      '!src/**/*.d.ts',
      '!src/**/index.{js,ts}',
    ],
    coverageThresholds: {
      global: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  };

  if (ctx.useTypeScript) {
    config.transform = { '^.+\\.tsx?$': 'ts-jest' };
    config.moduleNameMapper = { '^@/(.*)$': '<rootDir>/src/$1' };
  }

  return [await writeConfig(ctx.outputDir, 'jest.config.json', JSON.stringify(config, null, 2) + '\n')];
}

// ─── Husky ───────────────────────────────────────────────
async function generateHusky(ctx) {
  const files = [];

  const preCommit = `#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

npx lint-staged
`;
  files.push(await writeConfig(ctx.outputDir, '.husky/pre-commit', preCommit));

  const commitMsg = `#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

# Enforce conventional commits (optional — remove if not needed)
commit_regex='^(feat|fix|docs|style|refactor|perf|test|chore|ci|build|revert)(\\(.+\\))?: .{1,72}'

if ! grep -qE "$commit_regex" "$1"; then
  echo ""
  echo "❌ Invalid commit message format."
  echo ""
  echo "Expected: type(scope): description"
  echo "Examples:"
  echo "  feat(auth): add login endpoint"
  echo "  fix: resolve memory leak in parser"
  echo "  docs: update README installation steps"
  echo ""
  exit 1
fi
`;
  files.push(await writeConfig(ctx.outputDir, '.husky/commit-msg', commitMsg));

  return files;
}

// ─── lint-staged ─────────────────────────────────────────
async function generateLintStaged(ctx) {
  const config = {};

  if (ctx.useTypeScript) {
    config['*.{ts,tsx}'] = ['eslint --fix', 'prettier --write'];
  } else {
    config['*.{js,jsx}'] = ['eslint --fix', 'prettier --write'];
  }

  config['*.{json,md,yml,yaml,css,scss}'] = ['prettier --write'];

  return [await writeConfig(ctx.outputDir, '.lintstagedrc', JSON.stringify(config, null, 2) + '\n')];
}

// ─── Registry ────────────────────────────────────────────
const generators = {
  eslint: generateESLint,
  prettier: generatePrettier,
  typescript: generateTypeScript,
  docker: generateDocker,
  githubactions: generateGitHubActions,
  editorconfig: generateEditorConfig,
  gitignore: generateGitignore,
  jest: generateJest,
  husky: generateHusky,
  'lint-staged': generateLintStaged,
};

// Generate a single config from CLI
async function generateSingle(configName, opts) {
  const generator = generators[configName];
  if (!generator) {
    console.log(chalk.red(`  Unknown config: "${configName}"`));
    console.log(chalk.gray('  Run ') + chalk.cyan('devconfig list') + chalk.gray(' to see available configs.'));
    return;
  }

  const ctx = {
    projectType: opts.framework || 'node',
    useTypeScript: opts.ts || false,
    outputDir: path.resolve(opts.dir || '.'),
    nodeVersion: '20',
    ciFeatures: ['lint', 'test', 'build'],
  };

  const ora = require('ora');
  const spinner = ora(`Generating ${configName} config...`).start();

  try {
    const files = await generator(ctx);
    spinner.succeed(`Generated ${configName} config`);
    files.forEach((f) => console.log(`  ${chalk.green('✓')} ${f}`));
  } catch (err) {
    spinner.fail(`Failed: ${err.message}`);
  }
  console.log();
}

module.exports = { generators, generateSingle };
