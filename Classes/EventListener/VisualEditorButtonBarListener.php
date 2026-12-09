<?php

/**
 * This file is part of the "yoast_seo_visual_editor" extension for TYPO3 CMS.
 *
 * For the full copyright and license information, please read the
 * LICENSE.txt file that was distributed with this source code.
 */

declare(strict_types=1);

namespace MaxServ\YoastSeoVisualEditor\EventListener;

use Psr\Http\Message\ServerRequestInterface;
use TYPO3\CMS\Backend\Module\ModuleData;
use TYPO3\CMS\Backend\Module\ModuleInterface;
use TYPO3\CMS\Backend\Routing\UriBuilder;
use TYPO3\CMS\Backend\Template\Components\ButtonBar;
use TYPO3\CMS\Backend\Template\Components\Buttons\GenericButton;
use TYPO3\CMS\Backend\Template\Components\ModifyButtonBarEvent;
use TYPO3\CMS\Backend\Utility\BackendUtility;
use TYPO3\CMS\Core\Authentication\BackendUserAuthentication;
use TYPO3\CMS\Core\Configuration\Features;
use TYPO3\CMS\Core\Imaging\IconFactory;
use TYPO3\CMS\Core\Imaging\IconSize;
use TYPO3\CMS\Core\Information\Typo3Version;
use TYPO3\CMS\Core\Page\PageRenderer;
use TYPO3\CMS\Core\Type\Bitmask\Permission;
use TYPO3\CMS\Core\Utility\GeneralUtility;
use TYPO3\CMS\Core\View\ViewFactoryData;
use TYPO3\CMS\Core\View\ViewFactoryInterface;
use YoastSeoForTypo3\YoastSeo\Dto\RequestData;
use YoastSeoForTypo3\YoastSeo\Service\PageLayoutHeader\PageDataService;
use YoastSeoForTypo3\YoastSeo\Service\PageLayoutHeader\VisibilityChecker;
use YoastSeoForTypo3\YoastSeo\Service\SnippetPreview\SnippetPreviewConfigurationBuilder;
use YoastSeoForTypo3\YoastSeo\Service\SnippetPreviewService;

/**
 * Adds the Yoast SEO panel to the EXT:visual_editor page module.
 */
final class VisualEditorButtonBarListener
{
    private const VISUAL_EDITOR_MODULE = 'web_edit';
    private const LANGUAGE_FILE = 'LLL:EXT:yoast_seo_visual_editor/Resources/Private/Language/locallang.xlf:';
    private const PANEL_TEMPLATE = 'EXT:yoast_seo_visual_editor/Resources/Private/Templates/Panel.html';

    private bool $isInitialized = false;

    public function __construct(
        private readonly SnippetPreviewService $snippetPreviewService,
        private readonly SnippetPreviewConfigurationBuilder $snippetPreviewConfigurationBuilder,
        private readonly VisibilityChecker $visibilityChecker,
        private readonly PageDataService $pageDataService,
        private readonly IconFactory $iconFactory,
        private readonly PageRenderer $pageRenderer,
        private readonly UriBuilder $uriBuilder,
        private readonly Typo3Version $typo3Version,
        private readonly ViewFactoryInterface $viewFactory,
        private readonly Features $features,
    ) {}

    public function __invoke(ModifyButtonBarEvent $event): void
    {
        // v13's event has no getRequest()
        $request = method_exists($event, 'getRequest') // @phpstan-ignore function.alreadyNarrowedType, function.impossibleType (result depends on the TYPO3 major)
            ? $event->getRequest()
            : ($GLOBALS['TYPO3_REQUEST'] ?? null);
        $module = $request?->getAttribute('module');
        if (!$module instanceof ModuleInterface || $module->getIdentifier() !== self::VISUAL_EDITOR_MODULE) {
            return;
        }

        $pageId = (int)($request->getQueryParams()['id'] ?? 0);
        $moduleData = $request->getAttribute('moduleData');
        // The visual editor can show several languages side by side; the panel analyses the first one
        $languageId = $moduleData instanceof ModuleData ? (int)($moduleData->get('languages')[0] ?? 0) : 0;
        $currentPage = $this->pageDataService->getCurrentPage($pageId, $languageId);
        $isAvailable = is_array($currentPage) && $this->visibilityChecker->shouldShowHeader($pageId, $currentPage);

        $requestData = new RequestData($pageId, $languageId);
        $additionalConfiguration = $isAvailable
            ? $this->snippetPreviewConfigurationBuilder->buildConfigurationForPage($pageId, $currentPage, $languageId)
            : [];
        // Also without Yoast SEO on this page: the editor can navigate to a page that has it without a reload
        if (!$this->isInitialized) {
            $this->isInitialized = true;
            $this->snippetPreviewService->buildSnippetPreview(
                $requestData,
                $currentPage ?? [],
                $additionalConfiguration,
                '@maxserv/yoast-seo-visual-editor/visual-editor.js',
            );
            $this->pageRenderer->addCssFile('EXT:yoast_seo_visual_editor/Resources/Public/Css/visual-editor.css');
            $this->pageRenderer->loadJavaScriptModule($this->isTypo3V13() ? '@typo3/backend/tabs.js' : '@typo3/backend/tab.js');
            if (!$this->isTypo3V13()) {
                $this->pageRenderer->loadJavaScriptModule('@typo3/backend/element/contextual-record-edit-trigger.js');
            }
            // The visual editor only swaps the doc header on navigation, so the panel outlives it
            $this->pageRenderer->addFooterData($this->renderPanel($request));
        }
        if (!$isAvailable) {
            return;
        }

        $attributes = [
            'data-yoast-visual-editor-toggle' => 'true',
            // On navigation the visual editor only swaps in the new doc header, so the new page's settings travel with it
            'data-yoast-configuration' => json_encode(
                $this->snippetPreviewService->getConfiguration($requestData, $currentPage, $additionalConfiguration),
                JSON_THROW_ON_ERROR
            ),
            'data-yoast-snippet-preview' => $this->visibilityChecker->isSnippetPreviewEnabled($pageId, $currentPage) ? '1' : '0',
        ];
        if ($this->isPageEditable($pageId, $languageId)) {
            $editUrl = $this->buildEditUrl('record_edit', $request, (int)$currentPage['uid']);
            // Attributes of the edit link in Panel.html
            $attributes['data-yoast-edit-link'] = json_encode(
                $this->isTypo3V13()
                    ? ['href' => $editUrl]
                    : ['url' => $this->buildEditUrl('record_edit_contextual', $request, (int)$currentPage['uid']), 'edit-url' => $editUrl],
                JSON_THROW_ON_ERROR
            );
        }

        $buttons = $event->getButtons();
        $buttons[ButtonBar::BUTTON_POSITION_RIGHT][0][] = GeneralUtility::makeInstance(GenericButton::class)
            ->setTag('button')
            ->setLabel('Yoast SEO')
            ->setTitle('Yoast SEO')
            ->setIcon($this->iconFactory->getIcon('extension-yoast', IconSize::SMALL))
            ->setAttributes($attributes)
            ->setShowLabelText(true);
        $event->setButtons($buttons);
    }

    private function renderPanel(ServerRequestInterface $request): string
    {
        $view = $this->viewFactory->create(new ViewFactoryData(
            templatePathAndFilename: self::PANEL_TEMPLATE,
            request: $request,
        ));
        $view->assignMultiple([
            'lll' => self::LANGUAGE_FILE,
            'analysisTypes' => $this->features->isFeatureEnabled('yoastSeoInclusiveLanguage')
                ? ['seo', 'readability', 'inclusiveLanguage']
                : ['seo', 'readability'],
            'isTypo3V13' => $this->isTypo3V13(),
        ]);
        return $view->render();
    }

    // Same checks as the visual editor's own page properties button
    private function isPageEditable(int $pageId, int $languageId): bool
    {
        $backendUser = $this->getBackendUser();
        return $backendUser->check('tables_modify', 'pages')
            && $backendUser->checkLanguageAccess($languageId)
            && $backendUser->doesUserHaveAccess(BackendUtility::getRecord('pages', $pageId) ?? [], Permission::PAGE_EDIT);
    }

    private function buildEditUrl(string $route, ServerRequestInterface $request, int $pageUid): string
    {
        return (string)$this->uriBuilder->buildUriFromRoute($route, [
            'returnUrl' => $request->getAttribute('normalizedParams')?->getRequestUri(),
            'edit' => ['pages' => [$pageUid => 'edit']],
            'columnsOnly' => ['pages' => implode(',', $this->getSeoFields())],
            'module' => self::VISUAL_EDITOR_MODULE,
        ]);
    }

    /**
     * @return list<string>
     */
    private function getSeoFields(): array
    {
        $columns = $GLOBALS['TCA']['pages']['columns'] ?? [];
        $settings = $columns['tx_yoastseo_snippetpreview']['config']['settings'] ?? [];
        $fields = [
            'tx_yoastseo_snippetpreview',
            (string)($settings['titleField'] ?? 'seo_title'),
            (string)($settings['descriptionField'] ?? 'description'),
            'tx_yoastseo_focuskeyword',
            'tx_yoastseo_focuskeyword_synonyms',
            'tx_yoastseo_cornerstone',
        ];
        return array_values(array_filter($fields, static fn(string $field): bool => isset($columns[$field])));
    }

    private function isTypo3V13(): bool
    {
        return $this->typo3Version->getMajorVersion() <= 13;
    }

    private function getBackendUser(): BackendUserAuthentication
    {
        return $GLOBALS['BE_USER'];
    }
}
