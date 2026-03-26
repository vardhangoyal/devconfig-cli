#!/usr/bin/env node

const { program } = require('commander');
const chalk = require('chalk');
const { runInteractive } = require('../src/index');
const { generateSingle } = require('../src/generators');
const pkg = require('../package.json');

const banner = `
${chalk.bold.cyan('╔══════════════════════════════════════════╗')}
${chalk.bold.cyan('║')}  ${chalk.bold.white('⚡ devconfig')} ${chalk.gray(`v${pkg.version}`)}                      ${chalk.bold.cyan('║')}
${chalk.bold.cyan('║')}  ${chalk.gray('Generate project configs in seconds')}     ${chalk.bold.cyan('║')}
${chalk.bold.cyan('╚══════════════════════════════════════════╝')}
`;

program
  .name('devconfig')
  .description('Interactive CLI to generate project config files')
  .version(pkg.version);

program
  .command('init')
  .description('Interactive setup — pick configs and generate them all')
  .option('-d, --dir <path>', 'Output directory', '.')
  .action(async (opts) => {
    console.log(banner);
    await runInteractive(opts.dir);
  });

program
  .command('add <config>')
  .description('Generate a single config (eslint, prettier, typescript, docker, githubactions, editorconfig, gitignore, jest, husky, lint-staged)')
  .option('-d, --dir <path>', 'Output directory', '.')
  .option('--framework <framework>', 'Framework: react, vue, node, nextjs', 'node')
  .option('--ts', 'Enable TypeScript support', false)
  .action(async (config, opts) => {
    console.log(banner);
    await generateSingle(config, opts);
  });

program
  .command('list')
  .description('List all available config generators')
  .action(() => {
    console.log(banner);
    console.log(chalk.bold.white('  Available configs:\n'));
    const configs = [
      ['eslint', 'ESLint configuration with framework-specific rules'],
      ['prettier', 'Prettier code formatting config'],
      ['typescript', 'tsconfig.json with sensible defaults'],
      ['docker', 'Dockerfile + .dockerignore for your stack'],
      ['githubactions', 'CI/CD workflow for GitHub Actions'],
      ['editorconfig', 'EditorConfig for consistent coding styles'],
      ['gitignore', '.gitignore tailored to your stack'],
      ['jest', 'Jest testing configuration'],
      ['husky', 'Git hooks with Husky'],
      ['lint-staged', 'Run linters on staged files'],
    ];
    configs.forEach(([name, desc]) => {
      console.log(`  ${chalk.cyan('●')} ${chalk.bold(name.padEnd(16))} ${chalk.gray(desc)}`);
    });
    console.log();
  });

// Default to interactive mode if no command given
if (process.argv.length <= 2) {
  console.log(banner);
  runInteractive('.').catch(console.error);
} else {
  program.parse();
}
