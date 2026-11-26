import { useEffect, useState } from 'react';

type PageStyleKey =
    | 'adminCss'
    | 'agGridCustomCss'
    | 'agGridCss'
    | 'agGridThemeAlpineCss'
    | 'calendarCss'
    | 'customCss'
    | 'headerCss'
    | 'inboxCss'
    | 'scheduleCss'
    | 'settingsCss'
    | 'signInCss'
    | 'responsiveCss';

const styleLoaders: Record<PageStyleKey, () => Promise<unknown>> = {
    adminCss: () => import('@styles/admin.css'),
    agGridCustomCss: () => import('@styles/ag-grid-custom.css'),
    agGridCss: () => import('ag-grid-community/styles/ag-grid.css'),
    agGridThemeAlpineCss: () => import('ag-grid-community/styles/ag-theme-alpine.css'),
    calendarCss: () => import('@styles/calendar.style.css'),
    customCss: () => import('@styles/custom.css'),
    headerCss: () => import('@styles/header-main-style.css'),
    inboxCss: () => import('@styles/inbox-style.css'),
    scheduleCss: () => import('@styles/schedule.css'),
    settingsCss: () => import('@styles/setting-style.css'),
    signInCss: () => import('@styles/sign-in-style.css'),
    responsiveCss: () => import('@styles/responsive.css'),
};

/**
 * These sheets restyle global elements (body, img, .search-icon, sidebar).
 * They are removed when the last admin screen unmounts so the mailbox
 * does not keep the admin layout.
 */
const ephemeralStyleKeys = new Set<PageStyleKey>([
    'adminCss',
    'agGridCss',
    'agGridCustomCss',
    'agGridThemeAlpineCss',
]);

type StyleRecord = { nodes: HTMLElement[]; refs: number };

const styleRecords = new Map<PageStyleKey, StyleRecord>();
const styleInflight = new Map<PageStyleKey, Promise<void>>();

function styleNodes(): HTMLElement[] {
    return Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'));
}

async function acquireStyle(key: PageStyleKey) {
    if (!styleRecords.has(key)) {
        let pending = styleInflight.get(key);
        if (!pending) {
            pending = (async () => {
                const before = new Set(styleNodes());
                await styleLoaders[key]();
                const added = styleNodes().filter((node) => !before.has(node));
                added.forEach((node) => node.setAttribute('data-ms-style', key));
                styleRecords.set(key, { nodes: added, refs: 0 });
            })().finally(() => styleInflight.delete(key));
            styleInflight.set(key, pending);
        }
        await pending;
    }

    const record = styleRecords.get(key);
    if (!record) return;
    record.refs += 1;
    record.nodes.forEach((node) => {
        if (!node.isConnected) document.head.appendChild(node);
    });
}

function releaseStyle(key: PageStyleKey) {
    const record = styleRecords.get(key);
    if (!record || record.refs === 0) return;
    record.refs -= 1;
    if (record.refs === 0 && ephemeralStyleKeys.has(key)) {
        record.nodes.forEach((node) => node.remove());
    }
}

/** Keys for usePageStylesheet — use dynamic import so Vite rewrites CSS image URLs in production. */
export const pageStyles: Record<PageStyleKey, PageStyleKey> = {
    adminCss: 'adminCss',
    agGridCustomCss: 'agGridCustomCss',
    agGridCss: 'agGridCss',
    agGridThemeAlpineCss: 'agGridThemeAlpineCss',
    calendarCss: 'calendarCss',
    customCss: 'customCss',
    headerCss: 'headerCss',
    inboxCss: 'inboxCss',
    scheduleCss: 'scheduleCss',
    settingsCss: 'settingsCss',
    signInCss: 'signInCss',
    responsiveCss: 'responsiveCss',
};

// export function usePageStylesheet(keys: PageStyleKey | PageStyleKey[]): boolean {
//     const stylesheets = Array.isArray(keys) ? keys : [keys];
//     const [loaded, setLoaded] = useState(false);

//     useEffect(() => {
//         if (stylesheets.length === 0) {
//             setLoaded(true);
//             return;
//         }

//         let cancelled = false;

//         Promise.all(stylesheets.map((key) => styleLoaders[key]()))
//             .then(() => {
//                 if (!cancelled) setLoaded(true);
//             })
//             .catch(() => {
//                 if (!cancelled) setLoaded(true);
//             });

//         return () => {
//             cancelled = true;
//             // setLoaded(false);
//         };
//     }, [stylesheets.join(',')]);

//     return loaded;
// }





export function usePageStylesheet(keys: PageStyleKey | PageStyleKey[]): boolean {
    const stylesheets = Array.isArray(keys) ? keys : [keys];
    const signature = stylesheets.join(',');
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        const requested = signature ? signature.split(',') as PageStyleKey[] : [];
        if (requested.length === 0) {
            setLoaded(true);
            return;
        }
        let active = true;
        const acquired: PageStyleKey[] = [];
        const loadStylesSequentially = async () => {
            try {
                for (const key of requested) {
                    await acquireStyle(key);
                    if (!active) {
                        releaseStyle(key);
                        return;
                    }
                    acquired.push(key);
                }
                if (active) setLoaded(true);
            } catch {
                if (active) setLoaded(true);
            }
        };
        loadStylesSequentially();
        return () => {
            active = false;
            acquired.forEach(releaseStyle);
        };
    }, [signature]);
    return loaded;
}