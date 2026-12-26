import { ArrowDown02Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUp02Icon, HandIcon, PauseIcon, PlayIcon, RefreshIcon, VolumeHighIcon, VolumeMute02Icon } from '@hugeicons/core-free-icons'

type Icon = readonly (readonly [string, { readonly [key: string]: string | number }])[]
/** Hugeicons are `[tag, attributes][]` trees: render one to an inline SVG string that inherits `currentColor` and the font size. */
const svg = (icon: Icon) =>
  `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" aria-hidden="true" focusable="false">${icon
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${v}"`).join(' ')}/>`)
    .join('')}</svg>`

export const icons = {
  pause: svg(PauseIcon), play: svg(PlayIcon), sound: svg(VolumeHighIcon), muted: svg(VolumeMute02Icon), reset: svg(RefreshIcon),
  left: svg(ArrowLeft01Icon), right: svg(ArrowRight01Icon), up: svg(ArrowUp02Icon), down: svg(ArrowDown02Icon), handbrake: svg(HandIcon),
  star: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m12 2.8 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.5l-5.8 3.1 1.1-6.4-4.7-4.6 6.5-.9z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4" y="10.5" width="16" height="11" rx="2" fill="currentColor"/></svg>',
  // Coloured by --c: a costume on its hanger, a prop crate for its set, and a star's trailer.
  costume: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="none" stroke="#fff6e4" stroke-width="2.2" d="M12 7V5.5a2 2 0 1 0-2-2"/><path fill="var(--c)" d="M9 6h6l7.5 5-2.5 4-3-1.5V23H7v-9.500L4 15l-2.500-4z"/></svg>',
  crate: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="#c39a63" d="M1.5 3.5h21v18h-21z"/><path fill="#fff" d="M4.5 6h15v13h-15z"/><path fill="var(--c)" d="M5.7 7.2h12.6v10.6H5.7z"/></svg>',
  trailer: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M4 4h16a3 3 0 0 1 3 3v10h-8.2a3.5 3.5 0 0 0-6.6 0H1V7a3 3 0 0 1 3-3zm7.5 4-1 2.2-2.4.3 1.8 1.6-.5 2.4 2.1-1.2 2.1 1.2-.5-2.4 1.8-1.6-2.4-.3z"/><circle cx="11.5" cy="18.5" r="2.5" fill="currentColor"/></svg>',
}
