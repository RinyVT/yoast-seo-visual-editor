# Yoast SEO for TYPO3: Visual editor

Shows the [Yoast SEO](https://github.com/Yoast/Yoast-SEO-for-TYPO3) analysis, snippet preview
and insights in the [visual editor](https://github.com/FriendsOfTYPO3/visual-editor) and
highlights assessment findings in the edited page.

## Requirements

- TYPO3 13.4 or 14.3
- `friendsoftypo3/visual-editor` ^1.12
- `yoast-seo-for-typo3/yoast_seo` ^12.3

## Installation

Until the package is on Packagist, add the GitHub repository first:

```bash
composer config repositories.yoast-seo-visual-editor vcs https://github.com/RinyVT/yoast-seo-visual-editor
composer require maxserv/yoast-seo-visual-editor:^0.1
```

A "Yoast SEO" button appears in the visual editor's doc header for pages where the Yoast
analysis or snippet preview is enabled. It opens a resizable panel with the tabs Analysis,
Preview and Insights.

## Development

### DDEV

```bash
ddev start
ddev install-all   # or: ddev install-v13 / ddev install-v14
```

| TYPO3 | Backend                                  |
|-------|------------------------------------------|
| 13.4  | https://v13.yoast-seo-ve.ddev.site/typo3/ |
| 14.3  | https://v14.yoast-seo-ve.ddev.site/typo3/ |

Login: `admin` / `Password:joh316`. Each install starts from scratch in `.Build/v13` or
`.Build/v14`, with yoast_seo from Packagist and two demo pages: "Herbal tea" scores well,
"About" scores poorly. Open them in the Edit module (visual editor).

To develop against a local yoast_seo checkout, create `.ddev/docker-compose.yoast-seo.yaml`
(gitignored), adjust the source path and run `ddev restart`:

```yaml
services:
  web:
    volumes:
      - ../../Yoast-SEO-for-TYPO3:/var/www/yoast_seo
```

Then switch an install to it. The fixed version satisfies this extension's `^12.3`
constraint, whatever branch is checked out:

```bash
ddev exec -d /var/www/html/v14 composer config repositories.yoast_seo '{"type": "path", "url": "/var/www/yoast_seo", "options": {"versions": {"yoast-seo-for-typo3/yoast_seo": "12.99.99"}}}'
ddev exec -d /var/www/html/v14 composer require yoast-seo-for-typo3/yoast_seo:12.99.99
```

### Checks

The GitHub workflow runs PHP lint, php-cs-fixer, PHPStan (level 6) and the TypeScript lint
and build. Locally:

```bash
composer install
.Build/bin/php-cs-fixer fix
.Build/bin/phpstan analyse -c Build/phpstan.neon
```

### TypeScript

TypeScript sources live in `Build/typescript/src`; the compiled JavaScript in
`Resources/Public/JavaScript` is committed. Types for the yoast_seo modules come from the
installed package (`Resources/Private/TypeScript`), so run `composer install` first.

```bash
composer install
cd Build/typescript && yarn install && yarn build
```
