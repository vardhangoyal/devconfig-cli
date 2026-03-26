const inquirer = require('inquirer');
const chalk = require('chalk');
const ora = require('ora');
const path = require('path');
const { generators } = require('./generators');

async function runInteractive(outputDir) {
  // Step 1: Project type
  const { projectType } = await inquirer.prompt([
    {
      type: 'list',
      name: 'projectType',
      message: 'What kind of project is this?',
      choices: [
        { name: '🟢 Node.js (API / backend)', value: 'node' },
        { name: '⚛️  React (CRA / Vite)', value: 'react' },
        { name: '▲  Next.js', value: 'nextjs' },
        { name: '💚 Vue.js', value: 'vue' },
        { name: '📦 Library / Package', value: 'library' },
      ],
    },
  ]);

  // Step 2: TypeScript?
  const { useTypeScript } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'useTypeScript',
      message: 'Using TypeScript?',
      default: true,
    },
  ]);

  // Step 3: Pick configs
  const { selectedConfigs } = await inquirer.prompt([
    {
      type: 'checkbox',
      name: 'selectedConfigs',
      message: 'Which configs do you need?',
      choices: [
        { name: 'ESLint', value: 'eslint', checked: true },
        { name: 'Prettier', value: 'prettier', checked: true },
        { name: 'TypeScript (tsconfig.json)', value: 'typescript', checked: useTypeScript },
        { name: 'Docker', value: 'docker' },
        { name: 'GitHub Actions CI/CD', value: 'githubactions' },
        { name: '.gitignore', value: 'gitignore', checked: true },
        { name: '.editorconfig', value: 'editorconfig', checked: true },
        { name: 'Jest', value: 'jest' },
        { name: 'Husky (git hooks)', value: 'husky' },
        { name: 'lint-staged', value: 'lint-staged' },
      ],
      validate: (input) => input.length > 0 || 'Pick at least one config!',
    },
  ]);

  // Step 4: Extra options based on selections
  let extraOptions = {};

  if (selectedConfigs.includes('docker')) {
    const { nodeVersion } = await inquirer.prompt([
      {
        type: 'list',
        name: 'nodeVersion',
        message: 'Node.js version for Docker?',
        choices: ['22', '20', '18'],
        default: '20',
      },
    ]);
    extraOptions.nodeVersion = nodeVersion;
  }

  if (selectedConfigs.includes('githubactions')) {
    const { ciFeatures } = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'ciFeatures',
        message: 'What should your CI pipeline do?',
        choices: [
          { name: 'Install dependencies & lint', value: 'lint', checked: true },
          { name: 'Run tests', value: 'test', checked: true },
          { name: 'Build project', value: 'build' },
          { name: 'Deploy (placeholder)', value: 'deploy' },
        ],
      },
    ]);
    extraOptions.ciFeatures = ciFeatures;
  }

  // Step 5: Generate
  const context = {
    projectType,
    useTypeScript,
    outputDir: path.resolve(outputDir),
    ...extraOptions,
  };

  console.log();
  const spinner = ora('Generating config files...').start();

  const results = [];
  for (const configName of selectedConfigs) {
    const generator = generators[configName];
    if (generator) {
      try {
        const files = await generator(context);
        results.push({ config: configName, files, success: true });
      } catch (err) {
        results.push({ config: configName, error: err.message, success: false });
      }
    }
  }

  spinner.succeed('Done!\n');

  // Summary
  console.log(chalk.bold.white('  📁 Generated files:\n'));
  for (const result of results) {
    if (result.success) {
      for (const file of result.files) {
        console.log(`  ${chalk.green('✓')} ${chalk.white(file)}`);
      }
    } else {
      console.log(`  ${chalk.red('✗')} ${chalk.red(result.config)}: ${result.error}`);
    }
  }

  console.log();
  console.log(chalk.gray('  Run ') + chalk.cyan('npm install') + chalk.gray(' to install any new dev dependencies.'));
  console.log();
}

module.exports = { runInteractive };
