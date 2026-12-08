// @ts-check
/// <reference types="node" />
import eslint from '@eslint/js';
import angular from 'angular-eslint';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Repository boundaries, enforced with no-restricted-imports.
// For the same rule, a later config block replaces an earlier one instead of merging,
// so each app's block lists the shared patterns together with its own.
const sharedTypesImportPatterns = [
  {
    regex: 'packages/shared-types',
    message: 'Import from "@shoply/shared-types", not from its source path.',
  },
  {
    regex: '^@shoply/shared-types/.+',
    message: 'Import from "@shoply/shared-types" itself; its subpaths are not exported.',
  },
];

export default defineConfig(
  // Generated output and third-party agent skills are never linted.
  globalIgnores(['**/dist/', '**/coverage/', '**/.angular/', '**/.agents/', '**/.claude/']),

  // Every JavaScript and TypeScript file: the recommended rule sets.
  {
    files: ['**/*.{js,mjs,cjs,ts}'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended],
  },

  // TypeScript files: rules that need type information. projectService finds the
  // nearest tsconfig for each file, so every workspace uses its own settings.
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // A Promise that is neither awaited nor handled hides failures.
      // Promise 沒有被處理，例如在該 await 的地方沒有加 await
      '@typescript-eslint/no-floating-promises': 'error',
      // Passing an async function where a plain callback is expected.
      // 在不該用 Promise 的地方用了 Promise，例如：把 Promise 當成條件判斷、把 async 函式傳給不會等待它的地方，像是 forEach
      '@typescript-eslint/no-misused-promises': 'error',
      // Awaiting something that is not a Promise is usually a mistake.
      // await 了不是 Promise 的東西
      '@typescript-eslint/await-thenable': 'error',
    },
  },

  // Angular: TypeScript rules, plus inline templates checked as templates.
  {
    files: ['apps/web/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
    },
  },

  // Angular templates: template rules and accessibility rules.
  {
    files: ['apps/web/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },

  // The API and plain config scripts run on Node.js.
  {
    files: ['apps/api/**/*.ts', '**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },

  // shared-types is the contract both apps rely on, so it depends on nothing.
  {
    files: ['packages/shared-types/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\.)',
              message:
                'shared-types must stay dependency-free: import only its own files (paths starting with ".").',
            },
          ],
        },
      ],
    },
  },

  // The web app may share code with the API only through shared-types.
  {
    files: ['apps/web/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...sharedTypesImportPatterns,
            {
              regex: '(^|/)api/src(/|$)|^api(/|$)',
              message:
                'The web app must not import API code. Share types through @shoply/shared-types.',
            },
          ],
        },
      ],
    },
  },

  // The API may share code with the web app only through shared-types.
  {
    files: ['apps/api/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...sharedTypesImportPatterns,
            {
              regex: '(^|/)web/src(/|$)|^web(/|$)',
              message:
                'The API must not import web app code. Share types through @shoply/shared-types.',
            },
          ],
        },
      ],
    },
  },

  // Last: turn off every rule that conflicts with Prettier.
  prettier,
);
