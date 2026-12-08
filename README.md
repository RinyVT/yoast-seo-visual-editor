# Yoast SEO for TYPO3: Visual editor

Shows the [Yoast SEO](https://github.com/Yoast/Yoast-SEO-for-TYPO3) analysis, snippet preview
and insights in the [visual editor](https://github.com/FriendsOfTYPO3/visual-editor) and
highlights assessment findings in the edited page.

## Requirements

- TYPO3 13.4 or 14.3
- `friendsoftypo3/visual-editor` ^1.12
- `yoast-seo-for-typo3/yoast_seo` ^12.3

## Installation

```bash
composer require maxserv/yoast-seo-visual-editor
```

A "Yoast SEO" button appears in the visual editor's doc header for pages where the Yoast
analysis or snippet preview is enabled. It opens a resizable panel with the tabs Analysis,
Preview and Insights.

## Development

TypeScript sources live in `Build/typescript/src`; the compiled JavaScript in
`Resources/Public/JavaScript` is committed. Types for the yoast_seo modules come from the
installed package (`Resources/Private/TypeScript`), so run `composer install` first.

```bash
composer install
cd Build/typescript && yarn install && yarn build
```
