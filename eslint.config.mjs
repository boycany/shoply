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

// Everything the web app may not import. Blocks for web subfolders below must spread
// this again, otherwise their own no-restricted-imports would drop it.
const webImportPatterns = [
  ...sharedTypesImportPatterns,
  {
    regex: '(^|/)api/src(/|$)|^api(/|$)',
    message: 'The web app must not import API code. Share types through @shoply/shared-types.',
  },
];

// Frontend layering (see "Frontend structure and state" in AGENTS.md):
// components → stores → data-access. Only relative paths are checked, so packages such
// as "@angular/core" are never mistaken for the app's core/ folder.
const noComponentImports = {
  regex: '^\\.{1,2}/(.*/)?(core|shared|features)(/|$)',
  message: 'Stores hold state only; they must not import components (core/, shared/, features/).',
};
const noStateOrComponentImports = {
  regex: '^\\.{1,2}/(.*/)?(stores|core|shared|features)(/|$)',
  message: 'data-access only talks to the backend; it must not import stores or components.',
};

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
        [
          { type: 'element', prefix: 'app', style: 'kebab-case' },
          // Components on native elements, e.g. <button appButton>, keep their semantics.
          { type: 'attribute', prefix: 'app', style: 'camelCase' },
        ],
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      // Signals: a signal used without calling it, e.g. `if (store.product)`, is always truthy.
      '@angular-eslint/no-uncalled-signals': 'error',
      // computed(), linkedSignal(), effect() and resource params that read no signal never re-run.
      '@angular-eslint/reactive-context-must-read-signal': ['error', { checkResources: true }],
      // input(), output(), viewChild() and friends instead of the legacy decorators.
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-readonly': 'error',
    },
  },

  // Angular templates: template rules and accessibility rules.
  {
    files: ['apps/web/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      // NgOptimizedImage (ngSrc) for images: sizing, lazy loading and priority hints.
      '@angular-eslint/template/prefer-ngsrc': 'error',
      // These components put the text into the link themselves.
      '@angular-eslint/template/elements-content': ['error', { allowList: ['appLanguageLink'] }],
    },
  },

  // Text without an i18n mark is no missing translation to the build: it would show up in
  // Traditional Chinese on the English site.
  {
    files: ['apps/web/src/app/**/*.html'],
    ignores: ['**/*.spec.ts/**'],
    rules: {
      '@angular-eslint/template/i18n': [
        'error',
        {
          checkDuplicateId: false,
          // Attributes whose value is not text for people; add new ones here.
          ignoreAttributes: [
            'aria-current',
            'aria-haspopup',
            'aria-labelledby',
            'aria-live',
            'd',
            'enterkeyhint',
            'fill',
            'queryParamsHandling',
            'rel',
            'routerLink',
            'size',
            'sizes',
            'variant',
            'viewBox',
            'xmlns',
          ],
        },
      ],
    },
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
          patterns: webImportPatterns,
        },
      ],
    },
  },

  // data-access/ only talks to the backend.
  {
    files: ['apps/web/src/app/data-access/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...webImportPatterns, noStateOrComponentImports] },
      ],
    },
  },

  // stores/ hold app-wide state and never import components.
  {
    files: ['apps/web/src/app/stores/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...webImportPatterns, noComponentImports] }],
    },
  },

  // Every store file, in stores/ or next to its component: no components and no DOM.
  // This block replaces the stores/ one above for *.store.ts files, so it repeats its patterns.
  {
    files: ['apps/web/src/**/*.store.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@angular/core',
              importNames: ['ElementRef', 'Renderer2', 'DOCUMENT'],
              message: 'Stores never touch the DOM. Handle DOM work in the component.',
            },
          ],
          patterns: [...webImportPatterns, noComponentImports],
        },
      ],
      'no-restricted-globals': [
        'error',
        {
          name: 'document',
          message: 'Stores never touch the DOM. Handle DOM work in the component.',
        },
        {
          name: 'window',
          message: 'Stores never touch the DOM. Handle DOM work in the component.',
        },
      ],
    },
  },

  // Signal store and resource rules for app code (spec files may still use class test doubles).
  {
    files: ['apps/web/src/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ClassDeclaration[id.name=/Store$/]',
          message: 'Write stores with signalStore() from @ngrx/signals, not as classes.',
        },
        {
          // A resource runs these callbacks later, outside the injection context: inject() throws
          // there, and the resource swallows the error into its error state.
          selector:
            "Property[key.name=/^(stream|loader|params)$/] CallExpression[callee.name='inject']",
          message:
            'Do not call inject() inside a resource callback. Inject in the enclosing factory or field, then use the result.',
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
