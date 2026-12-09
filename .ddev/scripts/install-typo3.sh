#!/bin/bash
# Usage: install-typo3.sh <13|14>
set -e

VERSION=v$1
SITE_URL="https://${VERSION}.${DDEV_SITENAME}.ddev.site/"
DIR=/var/www/html/$VERSION
EXT_DIR=/var/www/yoast_seo_visual_editor

rm -rf "${DIR:?}"/* "$DIR"/.[!.]*
mkdir -p "$DIR"
echo "{}" > "$DIR/composer.json"
composer config extra.typo3/cms.web-dir public -d "$DIR"
composer config repositories.yoast_seo_visual_editor path "$EXT_DIR" -d "$DIR"
composer config repositories.sitepackage path "$EXT_DIR/Build/extensions/sitepackage" -d "$DIR"
composer config --no-plugins allow-plugins.typo3/cms-composer-installers true -d "$DIR"
composer config --no-plugins allow-plugins.typo3/class-alias-loader true -d "$DIR"
# v13 fluid_styled_content templates lack f:render.text, so the addon is needed for inline editing
EXTRA_PACKAGES=()
[ "$1" = 13 ] && EXTRA_PACKAGES+=(andersundsehr/visual-editor-fluid-styled-content-addon:^1.0)
composer req "typo3/minimal:^$1" "typo3/cms-lowlevel:^$1" "typo3/cms-setup:^$1" maxserv/yoast-seo-visual-editor:'*@dev' maxserv/yoast-seo-visual-editor-sitepackage:'*@dev' "${EXTRA_PACKAGES[@]}" --no-progress -n -d "$DIR"

cd "$DIR"

mysql -h db -u root -proot -e "DROP DATABASE IF EXISTS ${VERSION}; CREATE DATABASE ${VERSION};"
vendor/bin/typo3 setup -n --dbname="$VERSION" --password="$TYPO3_DB_PASSWORD" --create-site="$SITE_URL" --admin-user-password="$TYPO3_SETUP_ADMIN_PASSWORD"

# Setup writes TypoScript (v13: sys_template record, v14: site files) that replaces the sitepackage PAGE
mysql -h db -u root -proot "$VERSION" -e "DELETE FROM sys_template;"
rm -f config/sites/main/*.typoscript
cat > config/sites/main/config.yaml <<YAML
base: '${SITE_URL}'
rootPageId: 1
dependencies:
  - maxserv/yoast-seo-visual-editor-sitepackage
languages:
  -
    title: English
    enabled: true
    languageId: 0
    base: /
    locale: en_US.UTF-8
    navigationTitle: English
    flag: us
YAML

mysql -h db -u root -proot "$VERSION" < "$EXT_DIR/Build/extensions/sitepackage/Resources/Private/Data/demo.sql"

cat > config/system/additional.php <<'PHP'
<?php

$GLOBALS['TYPO3_CONF_VARS']['BE']['debug'] = true;
$GLOBALS['TYPO3_CONF_VARS']['FE']['debug'] = true;
$GLOBALS['TYPO3_CONF_VARS']['SYS']['devIPmask'] = '*';
$GLOBALS['TYPO3_CONF_VARS']['SYS']['displayErrors'] = 1;
$GLOBALS['TYPO3_CONF_VARS']['SYS']['trustedHostsPattern'] = '.*';
$GLOBALS['TYPO3_CONF_VARS']['MAIL']['transport'] = 'smtp';
$GLOBALS['TYPO3_CONF_VARS']['MAIL']['transport_smtp_server'] = 'localhost:1025';
PHP

cp ~/favicon.ico public/
vendor/bin/typo3 cache:flush

echo "TYPO3 $1 ready: ${SITE_URL}typo3/ (admin / $TYPO3_SETUP_ADMIN_PASSWORD)"
