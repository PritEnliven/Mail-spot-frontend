import { createPortal } from 'react-dom';

/**
 * Full-window loader. Uses the same spinner as LoadingButton (same geometry
 * and animation), in brand blue.
 * Styles stay inline because this renders before the app stylesheets load.
 */
const appLoaderStyles = `
.app-loader__track { stroke: #0097ef; stroke-opacity: 0.2; }
.app-loader__spin {
  transform-box: view-box;
  transform-origin: 10px 10px;
  will-change: transform;
  animation: app-loader-rot 2s linear infinite;
}
.app-loader__arc {
  stroke: #0097ef;
  animation: app-loader-dash 1.6s cubic-bezier(0.45, 0.05, 0.25, 1) infinite;
}
@keyframes app-loader-rot { to { transform: rotate(360deg); } }
@keyframes app-loader-dash {
  0%   { stroke-dasharray: 6 94;  stroke-dashoffset: 0; }
  50%  { stroke-dasharray: 66 34; stroke-dashoffset: -22; }
  100% { stroke-dasharray: 6 94;  stroke-dashoffset: -100; }
}
@media (prefers-reduced-motion: reduce) {
  .app-loader__spin, .app-loader__arc { animation-duration: 4s; }
}
`;

/**
 * @param portal Render into document.body. Use when the loader is shown from
 * inside page content (e.g. a table body) so it still covers the whole window.
 */
const AppLoader = ({ portal = false }: { portal?: boolean }) => {
    const loader = (
        <div
            role="status"
            aria-label="Loading"
            style={{
                position: 'fixed',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#ffffff',
                zIndex: 9999,
            }}
        >
            <style>{appLoaderStyles}</style>
            <svg width="44" height="44" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle className="app-loader__track" cx="10" cy="10" r="8.5" strokeWidth="3" />
                <g className="app-loader__spin">
                    <circle
                        className="app-loader__arc"
                        cx="10"
                        cy="10"
                        r="8.5"
                        pathLength={100}
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                </g>
            </svg>
        </div>
    );
    return portal && typeof document !== 'undefined' ? createPortal(loader, document.body) : loader;
};

export default AppLoader;