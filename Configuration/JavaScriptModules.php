<?php

/**
 * This file is part of the "yoast_seo_visual_editor" extension for TYPO3 CMS.
 *
 * For the full copyright and license information, please read the
 * LICENSE.txt file that was distributed with this source code.
 */

return [
    'dependencies' => ['core', 'backend', 'visual_editor', 'yoast_seo'],
    'imports' => [
        '@maxserv/yoast-seo-visual-editor/' => 'EXT:yoast_seo_visual_editor/Resources/Public/JavaScript/',
    ],
];
