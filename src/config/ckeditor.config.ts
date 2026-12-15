import {
    Essentials,
    Paragraph,
    Bold,
    Italic,
    Heading,
    FontColor,
    SourceEditing,
    FontSize,
    Underline,
    Table,
    TableProperties,
    TableCellProperties,
    TableToolbar,
    Link,
     LinkUI,
    LinkEditing,
    ContextualBalloon,
    Alignment,
    List,
    Strikethrough,
    Code,
    HorizontalLine,
    GeneralHtmlSupport,
    Autoformat,
    AutoLink,
    Autosave,
    CodeBlock,
    FontBackgroundColor,
    FontFamily,
    ImageBlock,
    ImageEditing,
    ImageInline,
    ImageStyle,
    ImageToolbar,
    ImageResize,
    ImageUpload,
    ImageUtils,
    // MediaEmbed,
    PasteFromMarkdownExperimental,
    PasteFromOffice,
    PlainTableOutput,
    TableColumnResize,
    ShowBlocks,
    Indent,
    IndentBlock,
    Highlight,
    ButtonView,
    createDropdown,
    addToolbarToDropdown,
    BlockQuote,
    ColorGridView,
    View,
} from 'ckeditor5';
import { config } from "./config"
import { MyCustomMediaPlugin } from '../components/ui/CkEditor/ckEditorExtraPlugin';
 
/**
 * Clipboard screenshots usually arrive as a File with a generic browser name
 * (e.g. "image.png"). Real inserts/pastes of files keep the original name
 * (e.g. "Vacation.jpg"), which the backend needs via data-filename.
 */
function getOriginalImageFilename(file: File | undefined): string | undefined {
    const name = file?.name?.trim();
    if (!name) return undefined;
    if (/^image\.(png|jpe?g|gif|webp|bmp|tiff?)$/i.test(name)) return undefined;
    return name;
}
 
// Base64 Upload Adapter Plugin
function createBase64UploadAdapter(loader: any) {
    return {
        upload: function () {
            return loader.file.then(function (file: File) {
                return new Promise(function (resolve, reject) {
                    var reader = new FileReader();
                    reader.onload = function () {
                        const response: Record<string, unknown> = { default: reader.result };
                        const filename = getOriginalImageFilename(file);
                        if (filename) {
                            response.filename = filename;
                        }
                        resolve(response);
                    };
                    reader.onerror = function (err) {
                        reject(err);
                    };
                    reader.readAsDataURL(file);
                });
            });
        },
        abort: function () {
            // Nothing to abort for Base64 uploads
        }
    };
}
 
function Base64UploadAdapterPlugin(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = function (loader: any) {
        return createBase64UploadAdapter(loader);
    };
}
 
/**
 * Keeps original file names on inserted/pasted images as data-filename so the
 * backend can recover names like Vacation.jpg from compose HTML (base64 alone
 * has no filename; nameless clipboard screenshots are left without the attr).
 */
function ImageFilenamePlugin(editor: any) {
    const IMAGE_TYPES = ['imageInline', 'imageBlock'] as const;
 
    for (const imageType of IMAGE_TYPES) {
        if (editor.model.schema.isRegistered(imageType)) {
            editor.model.schema.extend(imageType, {
                allowAttributes: ['dataFilename'],
            });
        }
    }
 
    editor.conversion.for('upcast').attributeToAttribute({
        view: {
            name: 'img',
            key: 'data-filename',
        },
        model: 'dataFilename',
    });
 
    editor.conversion.for('downcast').add((dispatcher: any) => {
        for (const imageType of IMAGE_TYPES) {
            dispatcher.on(
                `attribute:dataFilename:${imageType}`,
                (evt: any, data: any, conversionApi: any) => {
                    if (!conversionApi.consumable.consume(data.item, evt.name)) {
                        return;
                    }
 
                    const viewElement = conversionApi.mapper.toViewElement(data.item);
                    if (!viewElement) return;
 
                    const imageUtils = editor.plugins.get('ImageUtils');
                    const img = imageUtils?.findViewImgElement(viewElement);
                    if (!img) return;
 
                    if (data.attributeNewValue != null && data.attributeNewValue !== '') {
                        conversionApi.writer.setAttribute(
                            'data-filename',
                            data.attributeNewValue,
                            img
                        );
                    } else {
                        conversionApi.writer.removeAttribute('data-filename', img);
                    }
                }
            );
        }
    });
 
    const imageUploadEditing = editor.plugins.get('ImageUploadEditing');
    if (!imageUploadEditing) return;
 
    imageUploadEditing.on('uploadComplete', (_evt: any, { data, imageElement }: any) => {
        const filename = typeof data?.filename === 'string' ? data.filename.trim() : '';
        if (!filename) return;
 
        editor.model.change((writer: any) => {
            writer.setAttribute('dataFilename', filename, imageElement);
        });
    });
}
 
const COPY_LINK_ICON =
    '<svg viewBox="0 0 20 20" xmlns="http://www.w3.org"><path d="M7 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2M17 3H9a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"/></svg>';
const COPIED_LINK_ICON =
    '<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4.16669 11.6667L7.08335 14.5833L15.8334 5.41667" stroke="#0073B6" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 
/**
 * Builds a 20 x 20 stroke icon (design style: 1.25 stroke, round caps/joins).
 * Every path gets fill="none" so the global `.ck-icon :not([fill]) { fill }` rules
 * never fill it in; the stroke follows the CSS `color` (normal / hover / active blue).
 */
function strokeIcon(...paths: string[]): string {
    const body = paths
        .map((d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>`)
        .join('');
    return `<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

/**
 * Saare toolbar icons ek jagah.
 * Key = CKEditor component name (toolbar items wala naam).
 * Icon badalna ho to sirf yahan SVG badlo. SVG me fill/stroke attribute mat rakhna,
 * tabhi hover/active/disabled ka color apne aap aayega.
 */
const TOOLBAR_ICONS: Record<string, string> = {
    // "More options" group ka icon (toolbar config me use hota hai)
    // Footer "A" (Formatting options) - exact design path
    moreOptions: strokeIcon(
        'M3 17L8.833 3.424C9.17 2.859 10.83 2.859 11.167 3.424L14.083 10.212L17 17M6 10.5L14.083 10.5'
    ),

    // Footer link (horizontal chain) - exact design paths
    link: strokeIcon(
        'M7.834 10H12.834',
        'M7.833 15H7C4.239 15 2 12.761 2 10C2 7.239 4.239 5 7 5H7.833',
        'M12.834 5H13.667C16.429 5 18.667 7.239 18.667 10C18.667 12.761 16.429 15 13.667 15H12.834'
    ),

    // Formatting bar icons (design: stroke 1.25, round caps, 20 x 20 box)
    fontSize: strokeIcon(
        'M3.332 12.667L6.025 6.207C6.05 6.146 6.093 6.094 6.147 6.057C6.202 6.021 6.267 6.001 6.332 6.001C6.398 6.001 6.462 6.021 6.517 6.057C6.572 6.094 6.615 6.146 6.64 6.207L9.332 12.667',
        'M4.199 10.667H8.461',
        'M12 12.666L13.691 7.781C13.737 7.647 13.824 7.531 13.939 7.449C14.054 7.367 14.192 7.323 14.333 7.323C14.475 7.323 14.613 7.367 14.728 7.449C14.843 7.531 14.93 7.647 14.976 7.781L16.667 12.666',
        'M12.463 11.333H16.2'
    ),
    bold: strokeIcon(
        'M6 10H12C12.707 10 13.386 10.281 13.886 10.781C14.386 11.281 14.667 11.959 14.667 12.667C14.667 13.374 14.386 14.052 13.886 14.552C13.386 15.052 12.707 15.333 12 15.333H6.667C6.49 15.333 6.32 15.263 6.195 15.138C6.07 15.013 6 14.843 6 14.667V5.333C6 5.156 6.07 4.987 6.195 4.862C6.32 4.737 6.49 4.667 6.667 4.667H11.333C12.041 4.667 12.719 4.947 13.219 5.448C13.719 5.948 14 6.626 14 7.333C14 8.04 13.719 8.719 13.219 9.219C12.719 9.719 12.041 10 11.333 10'
    ),
    italic: strokeIcon('M14.668 4.667H8.668', 'M11.332 15.333H5.332', 'M12 4.667L8 15.333'),
    underline: strokeIcon(
        'M6 4.667V8.667C6 9.727 6.421 10.745 7.172 11.495C7.922 12.245 8.939 12.667 10 12.667C11.061 12.667 12.078 12.245 12.828 11.495C13.579 10.745 14 9.727 14 8.667V4.667',
        'M4.668 15.333H15.335'
    ),
    strikethrough: strokeIcon(
        'M12.668 4.667H8.001C7.681 4.666 7.366 4.743 7.081 4.89C6.797 5.037 6.552 5.25 6.367 5.511C6.182 5.773 6.063 6.074 6.019 6.391C5.975 6.708 6.008 7.031 6.114 7.333',
        'M11.333 10C12.041 10 12.719 10.281 13.219 10.781C13.719 11.281 14 11.959 14 12.667C14 13.374 13.719 14.052 13.219 14.552C12.719 15.052 12.041 15.333 11.333 15.333H6',
        'M4.668 10H15.335'
    ),
    blockQuote: strokeIcon(
        'M6 13C6.53 13 7.039 12.789 7.414 12.414C7.789 12.039 8 11.53 8 11V9M8 9V7H6V9H8Z',
        'M12 13C12.53 13 13.039 12.789 13.414 12.414C13.789 12.039 14 11.53 14 11V9M14 9V7H12V9H14Z'
    ),
    insertTable: strokeIcon(
        'M5.333 4H14.667C15.403 4 16 4.597 16 5.333V14.667C16 15.403 15.403 16 14.667 16H5.333C4.597 16 4 15.403 4 14.667V5.333C4 4.597 4.597 4 5.333 4Z',
        'M4 8H16', 'M4 12H16', 'M8 8V16', 'M12 8V16'
    ),
    undo: strokeIcon(
        'M8.001 11.333L4.668 8L8.001 4.667',
        'M4.668 8H11.668C12.149 8 12.626 8.095 13.071 8.279C13.516 8.463 13.92 8.733 14.261 9.074C14.601 9.414 14.871 9.819 15.056 10.263C15.24 10.708 15.335 11.185 15.335 11.667C15.335 12.148 15.24 12.625 15.056 13.07C14.871 13.515 14.601 13.919 14.261 14.259C13.92 14.6 13.516 14.87 13.071 15.054C12.626 15.238 12.149 15.333 11.668 15.333H9.335'
    ),
    horizontalLine: strokeIcon('M4 10H16'),
    redo: strokeIcon(
        'M12 11.333L15.333 8L12 4.667',
        'M15.335 8H8.335C7.362 8 6.43 8.386 5.742 9.074C5.054 9.762 4.668 10.694 4.668 11.667C4.668 12.148 4.763 12.625 4.947 13.07C5.131 13.515 5.401 13.919 5.742 14.259C6.43 14.947 7.362 15.333 8.335 15.333H10.668'
    ),
};

/** Icons used inside dropdowns (alignment / lists / code). Same stroke style, 20 x 20. */
const FORMAT_ICONS = {
    alignLeft: strokeIcon('M16 5.333H4', 'M12 10H4', 'M13.333 14.667H4'),
    alignCenter: strokeIcon('M16 5.333H4', 'M13.335 10H6.668', 'M14.665 14.667H5.332'),
    alignRight: strokeIcon('M16 5.333H4', 'M16 10H8', 'M16.001 14.667H6.668'),
    alignJustify: strokeIcon('M16 5.333H4', 'M16 10H4', 'M16 14.667H4'),
    bulletedList: strokeIcon(
        'M4.004 5.333H4.011', 'M4.004 10H4.011', 'M4.004 14.667H4.011',
        'M7.336 5.333H16.003', 'M7.336 10H16.003', 'M7.336 14.667H16.003'
    ),
    numberedList: strokeIcon(
        'M9.332 5.333H15.999', 'M9.332 10H15.999', 'M9.332 14.667H15.999',
        'M4.664 4.667H5.331V8', 'M4.664 8H5.997',
        'M6.328 15.333H4.262C4.262 14.667 5.995 14.05 5.995 13C5.995 12.799 5.935 12.603 5.821 12.437C5.708 12.271 5.547 12.142 5.36 12.069C5.173 11.996 4.968 11.98 4.772 12.025C4.576 12.07 4.398 12.173 4.262 12.32'
    ),
    code: strokeIcon('M12.664 13L15.664 10L12.664 7', 'M7.336 7L4.336 10L7.336 13'),
    source: strokeIcon(
        'M5.668 10.1V4.667C5.668 4.313 5.808 3.974 6.058 3.724C6.309 3.474 6.648 3.334 7.001 3.334H12.335C12.546 3.333 12.755 3.374 12.95 3.455C13.146 3.536 13.323 3.655 13.472 3.804L15.864 6.196C16.014 6.345 16.132 6.523 16.213 6.718C16.294 6.913 16.335 7.122 16.335 7.334V15.334C16.335 15.687 16.194 16.026 15.944 16.276C15.694 16.526 15.355 16.667 15.001 16.667H12.768',
        'M12.332 3.333V6.667C12.332 6.844 12.402 7.013 12.527 7.138C12.652 7.263 12.822 7.333 12.999 7.333H16.332',
        'M6.332 12.667L4.332 14.667L6.332 16.667',
        'M9 16.667L11 14.667L9 12.667'
    ),
};

/**
 * Design chevrons (stroke #717D84 via CSS color). They replace CKEditor's filled arrow.
 * Bar: 4 x 2 chevron in an 8 x 8 box. Footer color button: slightly larger, 10 x 10 box.
 */
const CHEVRON_ICON =
    '<svg viewBox="0 0 8 8" xmlns="http://www.w3.org/2000/svg"><path d="M6 3C6 3 4.527 5 4 5C3.473 5 2 3 2 3" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FOOTER_CHEVRON_ICON =
    '<svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg"><path d="M7.335 3.733C7.335 3.733 5.616 6.066 5.001 6.066C4.386 6.066 2.668 3.733 2.668 3.733" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function applyDesignChevron(view: any, name: string) {
    const arrowView = view?.buttonView?.arrowView;
    if (!arrowView) return;
    arrowView.content = name === 'textColors' ? FOOTER_CHEVRON_ICON : CHEVRON_ICON;
}

const ALIGNMENT_ICONS: Record<string, string> = {
    left: FORMAT_ICONS.alignLeft,
    center: FORMAT_ICONS.alignCenter,
    right: FORMAT_ICONS.alignRight,
    justify: FORMAT_ICONS.alignJustify,
};

const ALIGNMENT_ICONS_BY_LABEL: Record<string, string> = {
    'Align left': FORMAT_ICONS.alignLeft,
    'Align center': FORMAT_ICONS.alignCenter,
    'Align right': FORMAT_ICONS.alignRight,
    'Justify': FORMAT_ICONS.alignJustify,
};

/**
 * Alignment dropdown: its button icon is bound to the alignment command and its panel
 * buttons are created internally (not through the component factory), so swap both here.
 */
function applyAlignmentIcons(editor: any, dropdownView: any) {
    const command = editor.commands.get('alignment');
    const buttonView = dropdownView.buttonView;

    if (command && buttonView) {
        try { buttonView.unbind('icon'); } catch (_e) { /* not bound */ }
        buttonView.bind('icon').to(command, 'value', (value: string) =>
            ALIGNMENT_ICONS[value] || ALIGNMENT_ICONS.left
        );
    }

    // Panel buttons are created lazily on first open
    dropdownView.on('change:isOpen', () => {
        const items = dropdownView.toolbarView?.items;
        if (!items) return;
        Array.from(items).forEach((item: any) => {
            const icon = ALIGNMENT_ICONS_BY_LABEL[item?.label];
            if (icon && item.icon !== icon) item.icon = icon;
        });
    });
}
 
/**
 * Common plugin: TOOLBAR_ICONS ma jetla keys chhe te badha components no icon override kare.
 * Normal button (bold, link, undo...) ane dropdown (fontColor, insertTable...) banne handle kare chhe.
 */
function ToolbarIconsPlugin(editor: any) {
    const factory = editor.ui.componentFactory;
    const originalCreate = factory.create.bind(factory);
 
    factory.create = (name: string) => {
        const view: any = originalCreate(name);

        applyDesignChevron(view, name);

        if (name === 'alignment' && view?.buttonView) {
            applyAlignmentIcons(editor, view);
            return view;
        }

        const icon = TOOLBAR_ICONS[name];

        if (icon && view) {
            if (view.buttonView) {
                // Dropdown (fontColor, insertTable, alignment...)
                view.buttonView.icon = icon;
            } else if ('icon' in view) {
                // Normal button (link, bold, undo...)
                view.icon = icon;
            }
        }
 
        return view;
    };
}
 
function copyTextToClipboard(text: string) {
    const writeWithFallback = () => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.top = '0';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);
        document.execCommand('copy');
        document.body.removeChild(textarea);
    };
 
    if (navigator?.clipboard?.writeText) {
        return navigator.clipboard.writeText(text).catch(writeWithFallback);
    }
 
    writeWithFallback();
    return Promise.resolve();
}
 
// Enhanced Link Plugin
function EnhancedLinkPlugin(editor: any) {
    editor.ui.componentFactory.add('copyLink', (locale: any) => {
        const view = new ButtonView(locale);
        const linkCommand = editor.commands.get('link');
        // Keep last known URL — balloon button clicks can clear selection before execute runs
        let lastLinkUrl = '';
        let copiedResetTimer: ReturnType<typeof setTimeout> | null = null;
 
        const resetCopyButton = () => {
            view.set({
                icon: COPY_LINK_ICON,
                label: 'Copy Link',
                withText: false,
                tooltip: true,
            });
            view.element?.classList.remove('ck-copy-link-copied');
        };
 
        const showCopiedFeedback = () => {
            if (copiedResetTimer) {
                clearTimeout(copiedResetTimer);
            }
 
            view.set({
                icon: COPIED_LINK_ICON,
                label: 'Copied..',
                withText: true,
                tooltip: false,
            });
            view.element?.classList.add('ck-copy-link-copied');
 
            copiedResetTimer = setTimeout(() => {
                resetCopyButton();
                copiedResetTimer = null;
            }, 1000);
        };
 
        view.set({
            label: 'Copy Link',
            icon: COPY_LINK_ICON,
            tooltip: true,
            withText: false,
        });
 
        linkCommand.on('change:value', (_evt: any, _name: any, value: any) => {
            if (value) {
                lastLinkUrl = typeof value === 'string' ? value : String(value);
            } else if (copiedResetTimer) {
                // Balloon closed / left link — restore default copy state
                clearTimeout(copiedResetTimer);
                copiedResetTimer = null;
                resetCopyButton();
            }
        });
 
        if (linkCommand.value) {
            lastLinkUrl = typeof linkCommand.value === 'string'
                ? linkCommand.value
                : String(linkCommand.value);
        }
 
        view.bind('isEnabled').to(linkCommand, 'value', (value: any) => !!value);
 
        // Keep selection/focus in the editor so linkCommand.value is not cleared on click
        view.on('render', () => {
            view.element?.addEventListener('mousedown', (evt: Event) => {
                evt.preventDefault();
            });
        });
 
        view.on('execute', () => {
            const selectionUrl = editor.model.document.selection.getAttribute('linkHref');
            const previewEl = document.querySelector(
                '.ck-link-toolbar a.ck-button, .ck-link-actions a.ck-button, a.ck-link-actions__preview'
            ) as HTMLAnchorElement | null;
            const previewUrl =
                previewEl?.getAttribute('href') ||
                previewEl?.textContent?.trim() ||
                '';
 
            const url =
                (typeof linkCommand.value === 'string' ? linkCommand.value : '') ||
                selectionUrl ||
                lastLinkUrl ||
                previewUrl;
 
            if (!url) return;
 
            Promise.resolve(copyTextToClipboard(String(url))).then(showCopiedFeedback);
        });
 
        return view;
    });
}
 
// Gmail-like image size / remove options shown when an image is clicked
function GmailImageOptionsPlugin(editor: any) {
    const sizeOptions: Array<{ name: string; label: string; width: string | null }> = [
        { name: 'imageSizeSmall', label: 'Small', width: '25%' },
        { name: 'imageSizeBestFit', label: 'Best fit', width: '100%' },
        { name: 'imageSizeOriginal', label: 'Original size', width: null },
    ];
  
    for (const option of sizeOptions) {
        editor.ui.componentFactory.add(option.name, (locale: any) => {
            const view = new ButtonView(locale);
            const resizeCommand = editor.commands.get('resizeImage');
 
            view.set({
                label: option.label,
                withText: true,
                tooltip: false,
                isToggleable: true,
                class: 'ck-gmail-image-option',
            });
 
            if (resizeCommand) {
                view.bind('isEnabled').to(resizeCommand, 'isEnabled');
                view.bind('isOn').to(resizeCommand, 'value', (value: any) => {
                    const currentWidth = value?.width ?? null;
                    return currentWidth === option.width;
                });
            }
 
            view.on('execute', () => {
                editor.execute('resizeImage', { width: option.width });
                editor.editing.view.focus();
            });
 
            return view;
        });
    }
 
    editor.ui.componentFactory.add('imageRemove', (locale: any) => {
        const view = new ButtonView(locale);
        const resizeCommand = editor.commands.get('resizeImage');
        const imageUtils = editor.plugins.get('ImageUtils');
 
        view.set({
            label: 'Remove',
            withText: true,
            tooltip: false,
            class: 'ck-gmail-image-option ck-gmail-image-remove',
        });
 
        if (resizeCommand) {
            view.bind('isEnabled').to(resizeCommand, 'isEnabled');
        }
 
        view.on('execute', () => {
            const imageElement = imageUtils?.getClosestSelectedImageElement(
                editor.model.document.selection
            );
            if (!imageElement) return;
 
            editor.model.change((writer: any) => {
                writer.remove(imageElement);
            });
            editor.editing.view.focus();
        });
 
        return view;
    });
}
 
/**
 * Compose modal ma toolbar ne editor ni upar thi kadhi ne niche (footer ni upar) mukse.
 *
 * KHAAS: toolbar na element ne ekli nathi khasedto, pan poori `.ck-editor__top`
 * (ck-editor__top > ck-sticky-panel > ck-sticky-panel__content > toolbar) structure
 * slot ma move kare chhe. Etle tamari ckeditor css na badha selectors
 * (".ck.ck-editor__top .ck-sticky-panel .ck-sticky-panel__content ..." vagere)
 * jem na tem lagu pade chhe - css file ma kai badalvu/umervu nahi.
 *
 * Slot (.compose-editor-toolbar-slot) na hoy (bija editors) tyare kai j change nathi thatu.
 */
const BOTTOM_TOOLBAR_STYLE_ID = 'ck-bottom-toolbar-overrides';
 
// Matra "upar khulva" mate ni nani rules (tamari main css ma "niche khulva" ni rules chhe).
function ensureBottomToolbarStyles() {
    if (typeof document === 'undefined' || document.getElementById(BOTTOM_TOOLBAR_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = BOTTOM_TOOLBAR_STYLE_ID;
 
}
 
 
 
const TOOLTIP_DISABLED_ATTR = 'data-cke-tooltip-disabled';

/**
 * When the dropdown panel opens, CKEditor focuses its first button and TooltipManager
 * would pin a tooltip for it (focus without hover => shown immediately).
 * We use the official `data-cke-tooltip-disabled` attribute on that first focused
 * element. A capture listener on `window` runs before TooltipManager's own capture
 * listener on `document`, so the attribute is already set when TooltipManager checks it.
 */
function suppressTooltipOnFirstPanelFocus(dropdownView: any) {
    function finish() {
        window.removeEventListener('focus', onFocus, true);
    }

    function onFocus(evt: FocusEvent) {
        const target = evt.target as HTMLElement | null;
        const panelEl: HTMLElement | undefined = dropdownView.panelView?.element;

        if (!(target instanceof HTMLElement) || !panelEl || !panelEl.contains(target)) return;

        target.setAttribute(TOOLTIP_DISABLED_ATTR, 'true');
        // Hover tooltips work again from the next frame
        requestAnimationFrame(() => target.removeAttribute(TOOLTIP_DISABLED_ATTR));
        finish();
    }

    window.addEventListener('focus', onFocus, true);

    // Safety: stop listening even if the panel never received focus
    requestAnimationFrame(() => requestAnimationFrame(finish));
}

/**
 * "More options" (A) formatting dropdown:
 * - Open / close only when the A icon is clicked
 * - Do NOT close on outside click, blur, or when using tools inside the panel
 * - Opening focuses the first icon (Font Family); no tooltip should be pinned for that
 *   programmatic focus, tooltips should appear only on intentional hover
 */
function pinMoreOptionsDropdown(dropdownView: any) {
    if (!dropdownView || typeof dropdownView.on !== 'function') return;

    // Stable hook for the white formatting bar styles (see header-main-style.css §25)
    dropdownView.element?.classList.add('ck-formatting-options-dropdown');

    let allowCloseFromButton = false;

    dropdownView.listenTo(dropdownView.buttonView, 'open', () => {
        // Currently open → user is toggling closed via the A icon
        if (dropdownView.isOpen) {
            allowCloseFromButton = true;
        }
    }, { priority: 'highest' });

    dropdownView.on('set:isOpen', (evt: any, _name: string, value: boolean) => {
        if (value === false && !allowCloseFromButton) {
            // Outside click / blur / execute inside panel — keep open
            evt.return = true;
        }
        allowCloseFromButton = false;
    }, { priority: 'high' });

    // 'highest' => runs before CKEditor focuses the first panel button
    dropdownView.on('change:isOpen', () => {
        if (dropdownView.isOpen) {
            suppressTooltipOnFirstPanelFocus(dropdownView);
        }
    }, { priority: 'highest' });
}

function isMoreOptionsDropdown(view: any): boolean {
    if (!view?.buttonView) return false;
    const label = view.buttonView.label;
    if (label === 'Formatting options') return true;
    const el: HTMLElement | undefined = view.buttonView.element;
    if (el?.getAttribute('data-cke-tooltip-text') === 'Formatting options') return true;
    // Do not treat Lists/Code (or other) grouped dropdowns as the pinned "Formatting options" panel.
    return false;
}

function PinMoreOptionsDropdownPlugin(editor: any) {
    editor.on('ready', () => {
        const toolbar = editor.ui?.view?.toolbar;
        if (!toolbar?.items) return;

        const pinIfNeeded = (item: any) => {
            if (isMoreOptionsDropdown(item)) {
                pinMoreOptionsDropdown(item);
            }
        };

        Array.from(toolbar.items).forEach(pinIfNeeded);
        toolbar.items.on('add', (_evt: any, item: any) => pinIfNeeded(item));
    });
}

/**
 * Toolbar tooltips (official TooltipManager data attributes):
 * - data-cke-tooltip-instant  => no hover delay
 * - data-cke-tooltip-position => 'n' (open on top)
 * - data-cke-tooltip-class    => buttons inside a dropdown panel get an extra class so the
 *   tooltip can sit a few px above the panel edge (".ck-tooltip.ck-tooltip-above-panel" in CSS)
 * Buttons inside the "Formatting options" panel render lazily, and tooltip text can be
 * set/changed later, so we re-mark on DOM changes and on `data-cke-tooltip-text` changes.
 */
function InstantTooltipsPlugin(editor: any) {
    editor.on('ready', () => {
        const root: HTMLElement | undefined = editor.ui?.view?.toolbar?.element;
        if (!root) return;

        const markInstant = () => {
            // Black tooltip only when this toolbar lives in the compose/reply footer slot
            const isCompose = !!root.closest('.compose-editor-toolbar-slot');

            root.querySelectorAll<HTMLElement>('[data-cke-tooltip-text]').forEach((el) => {
                if (el.dataset.ckeTooltipInstant !== 'true') {
                    el.dataset.ckeTooltipInstant = 'true';
                }
                if (el.dataset.ckeTooltipPosition !== 'n') {
                    el.dataset.ckeTooltipPosition = 'n';
                }

                // data-cke-tooltip-class accepts multiple space-separated classes
                const inPanel = !!el.closest('.ck-dropdown__panel');
                const tooltipClass = (inPanel
                    // White "Formatting options" bar: black tooltip, lifted above the panel edge
                    ? [isCompose ? 'ck-tooltip-black' : '', 'ck-tooltip-above-panel']
                    // Footer toolbar (font color, A, link): black tooltip
                    : [isCompose ? 'ck-tooltip-black' : '']
                ).filter(Boolean).join(' ');

                if (tooltipClass && el.dataset.ckeTooltipClass !== tooltipClass) {
                    el.dataset.ckeTooltipClass = tooltipClass;
                }
            });
        };

        markInstant();

        const observer = new MutationObserver(markInstant);
        observer.observe(root, {
            childList: true,
            subtree: true,
            // Only the text attribute is watched, so our own attribute writes above never retrigger it
            attributes: true,
            attributeFilter: ['data-cke-tooltip-text'],
        });
        editor.once('destroy', () => observer.disconnect());
    });
}


function ToolbarAtBottomPlugin(editor: any) {
    editor.on('ready', () => {
        const rootEl: HTMLElement | null = editor.ui?.view?.element ?? null;
        // Compose modal + reply/forward/reply-all all host a footer toolbar slot
        const slot = rootEl
            ?.closest('.compose-email-modal, .reply-mail-box')
            ?.querySelector('.compose-editor-toolbar-slot') as HTMLElement | null;
        if (!rootEl || !slot) return;
 
        const toolbarEl: HTMLElement | undefined = editor.ui.view.toolbar?.element;
        if (!toolbarEl) return;
 
        ensureBottomToolbarStyles();
 
        // 0) CKEditor ni tamari css ma [dir=ltr] .ck-dropdown__arrow {width:10px} jevi rules chhe.
        //    dir attribute editor root par hoy chhe; toolbar bahar nikli jata e rules lagta nahota
        //    (arrow motha, icon spacing khotu). Etle slot par dir set karo.
        slot.setAttribute('dir', editor.locale?.uiLanguageDirection || 'ltr');
 
        // 0.1) Font color marker (toolbar ma gol circle) - selected color batave.
        //      css ma `var(--ck-color-font-color-marker)` vaparyo chhe, je root par set thato hase;
        //      toolbar bahar jata e variable nahoto malto. Have slot par set kariye chhiye.
        const fontColorCommand = editor.commands.get('fontColor');
        const DEFAULT_FONT_COLOR = '#212121';
        const syncFontColorMarker = () => {
            const value = fontColorCommand?.value;
            slot.style.setProperty(
                '--ck-color-font-color-marker',
                typeof value === 'string' && value ? value : DEFAULT_FONT_COLOR
            );
        };
        if (fontColorCommand) {
            syncFontColorMarker();
            fontColorCommand.on('change:value', syncFontColorMarker);
        }
 
        // 1) Sticky panel band: toolbar niche chhe, etle "scroll par fixed thai jaay" tevu na joiye
        const stickyPanel = editor.ui.view.stickyPanel;
        if (stickyPanel) {
            try { stickyPanel.unbind('isActive'); } catch (_e) { /* already unbound */ }
            try { stickyPanel.isActive = false; } catch (_e) { /* ignore */ }
        }
 
        // 2) Poori .ck-editor__top structure slot ma move karo (css selectors same rahe)
        let topEl = toolbarEl.closest('.ck-editor__top') as HTMLElement | null;
        if (!topEl) {
            // Fallback (jo editor ma .ck-editor__top na hoy): same structure jate banavo
            topEl = document.createElement('div');
            topEl.className = 'ck ck-reset_all ck-editor__top';
            const sticky = document.createElement('div');
            sticky.className = 'ck ck-sticky-panel';
            const content = document.createElement('div');
            content.className = 'ck ck-sticky-panel__content';
            content.appendChild(toolbarEl);
            sticky.appendChild(content);
            topEl.appendChild(sticky);
        }
 
        slot.querySelectorAll(':scope > .ck-editor__top').forEach((el) => el.remove());
        slot.classList.add('ck-editor'); // ".ck-editor .ck-source-editing-button" jeva selectors mate
        slot.appendChild(topEl);
        rootEl.classList.add('ck-toolbar-at-bottom');
 
        // 3) Dropdown panels + tooltips upar ni taraf
        //    Compose footer is bottom-docked — south panels (e.g. Insert table grid)
        //    get clipped on short viewports, so force north positions.
        const openUp = (view: any) => {
            if (!view || typeof view !== 'object') return;
 
            if ('tooltipPosition' in view) view.tooltipPosition = 'n';
            if (view.buttonView && 'tooltipPosition' in view.buttonView) {
                view.buttonView.tooltipPosition = 'n';
            }
 
            if ('panelPosition' in view) {
                const forceNorthPosition = () => {
                    if (!view.isOpen) return;
                    const btnEl: HTMLElement | undefined = view.buttonView?.element ?? view.element;
                    if (!btnEl) return;
                    // Only force upward when this toolbar lives in the compose footer slot
                    if (!btnEl.closest('.compose-modal-footer')) return;
 
                    const boundsEl =
                        (btnEl.closest('.compose-modal-footer') as HTMLElement | null) ?? slot;
                    const bounds = boundsEl.getBoundingClientRect();
                    const btn = btnEl.getBoundingClientRect();
                    const panelWidthGuess = 220;
                    const roomOnRight = bounds.right - btn.left;
                    const roomOnLeft = btn.right - bounds.left;
                    // Open upward; align to trigger (ne = under left edge, nw = under right edge)
                    if (roomOnRight >= panelWidthGuess) {
                        view.panelPosition = 'ne';
                    } else if (roomOnLeft >= panelWidthGuess) {
                        view.panelPosition = 'nw';
                    } else {
                        view.panelPosition = roomOnRight >= roomOnLeft ? 'ne' : 'nw';
                    }
                };
 
                view.on('change:isOpen', forceNorthPosition, { priority: 'highest' });
                // CKEditor may recalculate to south after open — re-assert north
                view.on('change:isOpen', () => {
                    if (!view.isOpen) return;
                    requestAnimationFrame(forceNorthPosition);
                }, { priority: 'low' });
            }
 
            // "More options" jevi nested toolbar dropdown
            const nested = view.toolbarView?.items;
            if (nested) {
                Array.from(nested).forEach(openUp);
                nested.on('add', (_evt: any, item: any) => openUp(item));
            }
        };
 
        const toolbar = editor.ui.view.toolbar;
        Array.from(toolbar.items).forEach(openUp);
        toolbar.items.on('add', (_evt: any, item: any) => openUp(item));
 
        editor.once('destroy', () => topEl && topEl.remove());
    });

    
}
 
 
/**
 * Compose/reply/forward only: Lists + Code as real dropdowns (same pattern as alignment —
 * icon + chevron, vertical icon panel). Not used by settings toolbar.
 */
function ComposeFormatDropdownsPlugin(editor: any) {
    const factory = editor.ui.componentFactory;

    const bindCommandButton = (
        locale: any,
        commandName: string,
        label: string,
        icon: string,
        tooltipPosition: string
    ) => {
        const buttonView = new ButtonView(locale);
        const command = editor.commands.get(commandName);

        buttonView.set({
            label,
            icon,
            tooltip: true,
            tooltipPosition,
            isToggleable: true,
        });

        if (command) {
            buttonView.bind('isEnabled').to(command, 'isEnabled');
            buttonView.bind('isOn').to(command, 'value', (value: unknown) => !!value);
            buttonView.on('execute', () => {
                editor.execute(commandName);
                editor.editing.view.focus();
            });
        } else {
            buttonView.isEnabled = false;
        }

        return buttonView;
    };

    factory.add('listsDropdown', (locale: any) => {
        const dropdownView = createDropdown(locale);
        const tooltipPosition = locale.uiLanguageDirection === 'rtl' ? 'w' : 'e';
        const bulletedCommand = editor.commands.get('bulletedList');
        const numberedCommand = editor.commands.get('numberedList');

        addToolbarToDropdown(
            dropdownView,
            () => [
                bindCommandButton(locale, 'bulletedList', 'Bulleted List', FORMAT_ICONS.bulletedList, tooltipPosition),
                bindCommandButton(locale, 'numberedList', 'Numbered List', FORMAT_ICONS.numberedList, tooltipPosition),
            ],
            {
                enableActiveItemFocusOnDropdownOpen: true,
                isVertical: true,
                ariaLabel: 'Lists',
            }
        );

        dropdownView.buttonView.set({
            label: 'Lists',
            tooltip: true,
            icon: FORMAT_ICONS.bulletedList,
        });

        dropdownView.extendTemplate({
            attributes: {
                class: 'ck-lists-dropdown',
            },
        });

        if (bulletedCommand && numberedCommand) {
            dropdownView.bind('isEnabled').to(
                bulletedCommand,
                'isEnabled',
                numberedCommand,
                'isEnabled',
                (a: boolean, b: boolean) => a || b
            );
            dropdownView.buttonView.bind('icon').to(
                bulletedCommand,
                'value',
                numberedCommand,
                'value',
                (_bulletedOn: unknown, numberedOn: unknown) =>
                    numberedOn ? FORMAT_ICONS.numberedList : FORMAT_ICONS.bulletedList
            );
        }

        dropdownView.on('execute', () => {
            editor.editing.view.focus();
        });

        return dropdownView;
    });

    factory.add('codeDropdown', (locale: any) => {
        const dropdownView = createDropdown(locale);
        const tooltipPosition = locale.uiLanguageDirection === 'rtl' ? 'w' : 'e';
        const codeCommand = editor.commands.get('code');
        const sourceEditing = editor.plugins.has('SourceEditing')
            ? editor.plugins.get('SourceEditing')
            : null;

        // Icon-only Source toggle. Do NOT reuse factory.create('sourceEditing') with
        // withText:true inside this compact panel — and keep this dropdown enabled even
        // when SourceEditing force-disables model commands (including `code`).
        const createSourceButton = () => {
            const buttonView = new ButtonView(locale);
            buttonView.set({
                label: 'Source',
                icon: FORMAT_ICONS.source,
                tooltip: true,
                tooltipPosition,
                isToggleable: true,
                withText: false,
                class: 'ck-source-editing-button',
            });

            if (!sourceEditing) {
                buttonView.isEnabled = false;
                return buttonView;
            }

            buttonView.bind('isOn').to(sourceEditing, 'isSourceEditingMode');
            buttonView.bind('isEnabled').to(
                sourceEditing,
                'isEnabled',
                editor,
                'isReadOnly',
                (pluginEnabled: boolean, isReadOnly: boolean) => pluginEnabled && !isReadOnly
            );
            buttonView.on('execute', () => {
                sourceEditing.isSourceEditingMode = !sourceEditing.isSourceEditingMode;
            });

            return buttonView;
        };

        addToolbarToDropdown(
            dropdownView,
            () => [
                createSourceButton(),
                bindCommandButton(locale, 'code', 'Code', FORMAT_ICONS.code, tooltipPosition),
            ],
            {
                // Avoid auto-focusing Source (and stealing editable focus) when the menu opens.
                enableActiveItemFocusOnDropdownOpen: false,
                isVertical: true,
                ariaLabel: 'Code',
            }
        );

        dropdownView.buttonView.set({
            label: 'Code',
            tooltip: true,
            icon: FORMAT_ICONS.source,
        });

        dropdownView.extendTemplate({
            attributes: {
                class: 'ck-code-options-dropdown',
            },
        });

        // Keep the dropdown usable in source mode so the user can toggle Source off.
        // (Binding to codeCommand.isEnabled would disable this control when Source is on.)
        // Do NOT bind buttonView.isOn — createDropdown already binds it to dropdown isOpen
        // (rebind throws observable-bind-rebind and Watchdog restarts the editor).
        dropdownView.bind('isEnabled').to(editor, 'isReadOnly', (isReadOnly: boolean) => !isReadOnly);

        const syncCodeDropdownIcon = () => {
            const sourceOn = !!sourceEditing?.isSourceEditingMode;
            dropdownView.buttonView.icon = sourceOn ? FORMAT_ICONS.source : FORMAT_ICONS.code;
        };
        syncCodeDropdownIcon();
        codeCommand?.on('change:value', syncCodeDropdownIcon);
        sourceEditing?.on('change:isSourceEditingMode', syncCodeDropdownIcon);

        if (sourceEditing) {
            sourceEditing.on('change:isSourceEditingMode', () => {
                // Only close this Code menu — do not touch Formatting options.
                dropdownView.isOpen = false;
            });
        }

        dropdownView.on('execute', () => {
            // Source mode focuses its own textarea — don't steal focus back to the editable.
            if (sourceEditing?.isSourceEditingMode) return;
            editor.editing.view.focus();
        });

        return dropdownView;
    });
}

/**
 * Palette used by the compose "Text color / Background color" panel (design: 6 x 2 circles)
 * and by the plain fontColor / fontBackgroundColor dropdowns (settings editor).
 */
const COLOR_PALETTE: Array<{ color: string; label: string; hasBorder?: boolean }> = [
    { color: '#FFFFFF', label: 'White', hasBorder: true },
    { color: '#212121', label: 'Black' },
    { color: '#808080', label: 'Grey' },
    { color: '#EA3843', label: 'Red' },
    { color: '#FF8A00', label: 'Orange' },
    { color: '#FFB800', label: 'Yellow' },
    { color: '#49BA14', label: 'Light green' },
    { color: '#398415', label: 'Green' },
    { color: '#00A3EF', label: 'Light blue' },
    { color: '#0073B6', label: 'Blue' },
    { color: '#263DB8', label: 'Dark blue' },
    { color: '#FF5BA0', label: 'Pink' },
];

const DEFAULT_TEXT_COLOR = '#212121';
const DEFAULT_BACKGROUND_COLOR = '#FFFFFF';

/**
 * Compose/reply only: one footer dropdown (colored circle + chevron) whose panel shows
 * two grids side by side — "Text color" (fontColor) and "Background color"
 * (fontBackgroundColor). The current color of each gets a ring around its circle.
 */
function TextColorsDropdownPlugin(editor: any) {
    editor.ui.componentFactory.add('textColors', (locale: any) => {
        const dropdownView = createDropdown(locale);
        const fontColorCommand = editor.commands.get('fontColor');
        const colorDefinitions = COLOR_PALETTE.map((item) => ({
            color: item.color,
            label: item.label,
            options: { hasBorder: !!item.hasBorder },
        }));

        const toGridValue = (value: unknown, fallback: string) =>
            typeof value === 'string' && value ? value.toUpperCase() : fallback;

        const createSection = (title: string, commandName: string, fallback: string) => {
            const command = editor.commands.get(commandName);
            const grid: any = new ColorGridView(locale, { colorDefinitions, columns: 6 });

            if (command) {
                grid.bind('selectedColor').to(command, 'value', (value: unknown) =>
                    toGridValue(value, fallback)
                );
            }

            grid.on('execute', (_evt: any, data: any) => {
                if (!command?.isEnabled) return;
                // Picking the default color clears the attribute instead of hard-coding it
                editor.execute(commandName, {
                    value: data.value === fallback ? undefined : data.value,
                });
                editor.editing.view.focus();
            });

            const section = new View(locale);
            section.setTemplate({
                tag: 'div',
                attributes: { class: ['ck', 'ck-text-colors__section'] },
                children: [
                    {
                        tag: 'div',
                        attributes: { class: ['ck', 'ck-text-colors__title'] },
                        children: [{ text: title }],
                    },
                    grid,
                ],
            });

            return { section, grid };
        };

        const text = createSection('Text color', 'fontColor', DEFAULT_TEXT_COLOR);
        const background = createSection('Background color', 'fontBackgroundColor', DEFAULT_BACKGROUND_COLOR);

        const panelContent: any = new View(locale);
        panelContent.setTemplate({
            tag: 'div',
            attributes: { class: ['ck', 'ck-text-colors-panel'] },
            children: [text.section, background.section],
        });
        // DropdownPanelView#focus() delegates to its first child
        panelContent.focus = () => text.grid.focus();
        panelContent.focusLast = () => background.grid.focusLast();

        dropdownView.panelView.children.add(panelContent);

        dropdownView.buttonView.set({
            label: 'Text color',
            tooltip: true,
            withText: false,
        });

        dropdownView.extendTemplate({
            attributes: { class: 'ck-text-colors-dropdown' },
        });

        if (fontColorCommand) {
            dropdownView.bind('isEnabled').to(fontColorCommand, 'isEnabled');

            // The button circle uses var(--ck-color-font-color-marker); set it on the
            // dropdown itself so it works in every host (compose footer, settings bar).
            const syncMarker = () => {
                const value = fontColorCommand.value;
                dropdownView.element?.style.setProperty(
                    '--ck-color-font-color-marker',
                    typeof value === 'string' && value ? value : DEFAULT_TEXT_COLOR
                );
            };
            fontColorCommand.on('change:value', syncMarker);
            editor.on('ready', syncMarker);
        }

        return dropdownView;
    });
}

/**
 * Compose/reply only: Font family dropdown shows the current font name as text
 * ("DM Sans ▾") instead of the generic icon.
 */
const DEFAULT_FONT_FAMILY_LABEL = 'Sans Serif';

function FontFamilyTextLabelPlugin(editor: any) {
    const factory = editor.ui.componentFactory;
    const originalCreate = factory.create.bind(factory);

    factory.create = (name: string) => {
        const view: any = originalCreate(name);
        if (name !== 'fontFamily' || !view?.buttonView) return view;

        const command = editor.commands.get('fontFamily');
        const options: any[] = editor.config.get('fontFamily.options') || [];

        const titleFor = (value: unknown) => {
            if (typeof value !== 'string' || !value) return DEFAULT_FONT_FAMILY_LABEL;
            const match = options.find((opt) => typeof opt === 'object' && opt.model === value);
            if (match?.title) return match.title;
            // Pasted / unknown fonts: show the first family name
            return value.split(',')[0].replace(/["']/g, '').trim() || DEFAULT_FONT_FAMILY_LABEL;
        };

        view.buttonView.set({ withText: true, icon: undefined, tooltip: 'Font family' });
        if (command) {
            view.buttonView.bind('label').to(command, 'value', titleFor);
        } else {
            view.buttonView.label = DEFAULT_FONT_FAMILY_LABEL;
        }

        return view;
    };
}

const ckEditorConfig: any = {
    licenseKey: config.CKEDITOR_LICENSE_KEY,
    fontColor: {
        colors: COLOR_PALETTE,
        columns: 6,
        documentColors: 0
    },
    fontBackgroundColor: {
        colors: COLOR_PALETTE,
        columns: 6,
        documentColors: 0
    },
    alignment: {
        options: ['left', 'center', 'right'],
    },
    toolbar: {
        items: [
            'textColors',
            '|',
            {
                label: 'Formatting options',
                icon: TOOLBAR_ICONS.moreOptions,
                items: [
                    'fontFamily', '|',
                    'fontSize', '|',
                    'bold', 'italic', 'underline', 'strikethrough', '|',
                    'alignment', 'listsDropdown', '|',
                    'blockQuote', '|',
                    'insertTable', '|',
                    'codeDropdown', '|',
                    'undo', 'redo',
                ]
            },
            'link',
        ],
        shouldNotGroupWhenFull: true,
        // removePlugins: ['ToolbarItemsTexts']
    },
    extraPlugins: [Base64UploadAdapterPlugin, ImageFilenamePlugin, EnhancedLinkPlugin, GmailImageOptionsPlugin, MyCustomMediaPlugin, ToolbarAtBottomPlugin, ToolbarIconsPlugin, FontFamilyTextLabelPlugin, PinMoreOptionsDropdownPlugin, InstantTooltipsPlugin, ComposeFormatDropdownsPlugin, TextColorsDropdownPlugin],

    plugins: [
        Essentials, Paragraph, Autoformat, AutoLink, Autosave,
        Bold, Italic, Underline, Strikethrough, Code, CodeBlock, BlockQuote,
        FontColor, FontBackgroundColor, FontFamily, FontSize,
        Heading, Highlight, HorizontalLine,
        Alignment, List,
        Link,LinkUI, LinkEditing, ContextualBalloon,
        ImageBlock, ImageEditing, ImageInline, ImageStyle, ImageToolbar, ImageResize, ImageUpload, ImageUtils,
        // MediaEmbed,
        Indent, IndentBlock,
        Table, TableToolbar, TableColumnResize, PlainTableOutput, TableProperties, TableCellProperties,
        PasteFromMarkdownExperimental, PasteFromOffice,
        ShowBlocks, SourceEditing,
        GeneralHtmlSupport,
        EnhancedLinkPlugin,
        GmailImageOptionsPlugin
    ],
    language: 'en',
    fontFamily: {
        options: [
            'default',
            { title: 'Sans Serif', model: 'Arial, Helvetica, sans-serif' },
            { title: 'Serif', model: 'Times New Roman, Times, serif' },
            { title: 'Fixed Width', model: 'Courier New, Courier, monospace' },
            { title: 'Wide', model: 'Arial Black, Gadget, sans-serif' },
            { title: 'Narrow', model: 'Arial Narrow, Arial, sans-serif' },
            { title: 'Comic Sans MS', model: 'Comic Sans MS, cursive' },
            { title: 'Garamond', model: 'Garamond, serif' },
            { title: 'Georgia', model: 'Georgia, serif' },
            { title: 'Tahoma', model: 'Tahoma, Geneva, sans-serif' },
            { title: 'Trebuchet MS', model: 'Trebuchet MS, Helvetica, sans-serif' },
            { title: 'Verdana', model: 'Verdana, Geneva, sans-serif' },
            { title: 'DM Sans', model: 'DM Sans, sans-serif' },
        ],
        supportAllValues: true,
    },
   fontSize: {
    options: [
        { title: 'Small', model: '10px', view: { name: 'span', styles: { 'font-size': '10px' } } },
        'default',
        { title: 'Large', model: '18px', view: { name: 'span', styles: { 'font-size': '18px' } } },
        { title: 'Huge',  model: '32px', view: { name: 'span', styles: { 'font-size': '32px' } } },
    ],
    supportAllValues: true,
},
    fullscreen: {
        onEnterCallback: (container: any) => {
            container.classList.add('editor-container', 'editor-container_classic-editor', 'editor-container_include-fullscreen', 'main-container');
        }
    },
    heading: {
        options: [{
            model: 'paragraph',
            title: 'Paragraph',
            class: 'ck-heading_paragraph'
        },
        {
            model: 'heading1',
            view: 'h1',
            title: 'Heading 1',
            class: 'ck-heading_heading1'
        },
        {
            model: 'heading2',
            view: 'h2',
            title: 'Heading 2',
            class: 'ck-heading_heading2'
        },
        {
            model: 'heading3',
            view: 'h3',
            title: 'Heading 3',
            class: 'ck-heading_heading3'
        },
        {
            model: 'heading4',
            view: 'h4',
            title: 'Heading 4',
            class: 'ck-heading_heading4'
        },
        {
            model: 'heading5',
            view: 'h5',
            title: 'Heading 5',
            class: 'ck-heading_heading5'
        },
        {
            model: 'heading6',
            view: 'h6',
            title: 'Heading 6',
            class: 'ck-heading_heading6'
        }
        ] as any
    },
    htmlSupport: {
        // Broad allow-list so pasted HTML email templates aren't unwrapped
        // before GHS's runtime dataFilter (see onReady in CkEditorRichText)
        // ever gets a chance to run. Emails commonly use 'center' (legacy but
        // still the most Outlook-safe centering wrapper), 'figure' for image
        // blocks, 'colgroup'/'col' for column widths, plain lists/headings,
        // and legacy 'font'/'u'/'b'/'i' tags — any tag NOT on this list gets
        // unwrapped on paste, and its style/class/attributes are lost with it.
        allow: [{
            name: /^(table|thead|tbody|tfoot|tr|td|th|colgroup|col|img|a|span|div|p|br|strong|em|b|i|u|s|font|center|figure|figcaption|ul|ol|li|h1|h2|h3|h4|h5|h6|hr|blockquote|pre|code)$/,
            attributes: true,
            classes: true,
            styles: true
        }] as any
    },
    image: {
        // Paste / upload as inline so multiple images can sit side-by-side like Gmail
        insert: {
            type: 'inline'
        },
        resizeUnit: '%',
        resizeOptions: [
            { name: 'resizeImage:small', value: '25', label: 'Small', icon: 'small' },
            { name: 'resizeImage:bestFit', value: '100', label: 'Best fit', icon: 'large' },
            { name: 'resizeImage:original', value: null, label: 'Original size', icon: 'original' },
        ],
        toolbar: [
            'imageSizeSmall',
            'imageSizeBestFit',
            'imageSizeOriginal',
            '|',
            'imageRemove'
        ]
    },
    placeholder: 'Type or paste your content here!',
    table: {
        contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells', 'tableProperties', 'tableCellProperties', 'tableC'],
        tableProperties: {
            defaultProperties: {
                borderStyle: 'solid',
                borderColor: '#BBC0C4',
                borderWidth: '1px',
            },
        },
        tableCellProperties: {
            defaultProperties: {
                borderStyle: 'solid',
                borderColor: '#BBC0C4',
                borderWidth: '1px',
                padding: '4px',
            },
        },
    },
    link: {
        toolbar: ['linkPreview', '|', 'editLink', 'copyLink', 'unlink'],
        addTargetToExternalLinks: true,
        defaultProtocol: 'https://',
        decorators: {
            // Empty to remove downloadable option  
        }
    },
    ui: {
        Dialog: {
            Position: 'editor-center'
        }
    }
}
 
/**
 * Signature settings: the same white formatting bar as compose, docked on top of the editor
 * (no footer here, so text color + link live in the bar):
 * | Font ▾ | AA ▾ | ● ▾ | B I U S | Align ▾ List ▾ | Quote | Table | Link | </> ▾ | — |  ...  | Undo Redo |
 */
export const ckEditorSettingsConfig: any = {
    ...ckEditorConfig,
    toolbar: {
        items: [
            'fontFamily', '|',
            'fontSize', '|',
            'textColors', '|',
            'bold', 'italic', 'underline', 'strikethrough', '|',
            'alignment', 'listsDropdown', '|',
            'blockQuote', '|',
            'insertTable', '|',
            'link', '|',
            'codeDropdown', '|',
            'horizontalLine', '|',
            'undo', 'redo',
        ],
        shouldNotGroupWhenFull: true,
    },
    // Keep toolbar on top in settings (no compose footer slot)
    extraPlugins: [
        Base64UploadAdapterPlugin,
        ImageFilenamePlugin,
        EnhancedLinkPlugin,
        GmailImageOptionsPlugin,
        MyCustomMediaPlugin,
        ToolbarIconsPlugin,
        FontFamilyTextLabelPlugin,
        InstantTooltipsPlugin,
        ComposeFormatDropdownsPlugin,
        TextColorsDropdownPlugin,
    ],
};

export default ckEditorConfig;