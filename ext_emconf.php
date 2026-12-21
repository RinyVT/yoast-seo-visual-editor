<?php

/**
 * This file is part of the "yoast_seo_visual_editor" extension for TYPO3 CMS.
 *
 * For the full copyright and license information, please read the
 * LICENSE.txt file that was distributed with this source code.
 */

$EM_CONF[$_EXTKEY] = [
    'title' => 'Yoast SEO for TYPO3: Visual editor',
    'description' => 'Shows the Yoast SEO analysis in the visual editor and highlights its findings in the page.',
    'category' => 'be',
    'author' => 'MaxServ',
    'author_company' => 'MaxServ B.V.',
    'author_email' => 'support@maxserv.com',
    'state' => 'beta',
    'version' => '0.1.2',
    'constraints' => [
        'depends' => [
            'frontend_request' => '2.0.2-2.99.99',
            'typo3' => '13.4.22-14.3.99',
            'visual_editor' => '1.12.0-1.99.99',
            'yoast_seo' => '12.3.0-12.99.99',
        ],
    ],
    'autoload' => [
        'psr-4' => ['MaxServ\\YoastSeoVisualEditor\\' => 'Classes'],
    ],
];
