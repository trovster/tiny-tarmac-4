/** Film props on the bed: a clapperboard, a film reel and a star. */
const PROPS = `<g transform="rotate(-6 80 100)"><g transform="translate(-6)"><rect x="18" y="64" width="70" height="52" rx="5" fill="#2c2c34"/><path fill="#f5f5f5" d="M14 38l70-14 6 22-70 14z"/><path fill="#2c2c34" d="M30 34l10 16 14-3-10-16zM56 28l10 16 14-3-10-16z"/><path stroke-width="4" d="M26 90h54M26 102h38"/></g><g transform="translate(6)"><circle cx="112" cy="88" r="27" fill="#b58cff"/><circle cx="112" cy="88" r="8" fill="#26272d"/><circle cx="128.0" cy="88.0" r="5" fill="#26272d" stroke-width="0"/><circle cx="116.9" cy="103.2" r="5" fill="#26272d" stroke-width="0"/><circle cx="99.1" cy="97.4" r="5" fill="#26272d" stroke-width="0"/><circle cx="99.1" cy="78.6" r="5" fill="#26272d" stroke-width="0"/><circle cx="116.9" cy="72.8" r="5" fill="#26272d" stroke-width="0"/></g><path transform="translate(60 41) scale(.88)" fill="#ffbe3d" d="M70.0 -36.0L79.0 -14.4L102.3 -12.5L84.6 2.7L90.0 25.5L70.0 13.3L50.0 25.5L55.4 2.7L37.7 -12.5L61.0 -14.4z"/></g>`
const FONT = 'font-family="Barlow, sans-serif" font-weight="900" font-style="italic"'
/** The truck seen from the side, about 250 × 175, wheels on y = 175. */
const truck = (load: string) => `
  <g stroke="#1d1e23" stroke-width="7" stroke-linejoin="round">
    ${load}
    <path fill="#df3b30" d="M4 118h148V52q0-12 12-12h38q12 0 18 10l22 40q4 7 4 16v38H4z"/>
    <path fill="#9fd0d8" d="M174 58h24q7 0 10 6l14 26h-48z"/>
    <path fill="#fff" stroke-width="5" d="M234 108h12v16h-12z"/><path fill="none" stroke-width="5" d="M8 131h142"/>
    <circle cx="48" cy="148" r="24" fill="#2f3138"/><circle cx="196" cy="148" r="24" fill="#2f3138"/><circle cx="48" cy="148" r="8" fill="#f3ead6"/><circle cx="196" cy="148" r="8" fill="#f3ead6"/>
  </g>`
/** The app icons: the loaded truck, about 250 × 196, from y = -20: the truck is where Tiny Tarmac's icon has it, and a tall load goes over the top. */
// The clapperboard is lighter than on the logo, or it would disappear into the background.
export const ICON = truck(PROPS.replaceAll('#2c2c34', '#69748a'))
/** The tagline, and again with a narrower outline: the wide one alone leaves see-through specks inside letters like o. */
const outlined = (text: string) => text + text.replace('stroke-width="14"', 'stroke-width="7"')
/** The title lockup: road-sign slabs, the truck, and a plate for the game's name, in the yellow of TINY. All but the truck's load and the words is the same on every Odd Job. */
export const LOGO = `<svg class="logo-art" viewBox="0 -20 1000 620" role="img" aria-label="Tiny Tarmac: Movie Studio">
  <g transform="rotate(-3 500 300)">
    <g fill="#fff" stroke="#fff" stroke-width="34" stroke-linejoin="round"><path d="M78 66h432l-22 146H56zM52 200h922l-34 224H18z"/><g transform="translate(560 27)"><path d="M2 40 30-12h70l54 50 50-2 46 66v60H4z"/></g><path d="M196 414h610l-14 102H182z"/></g>
    <path fill="#26272d" d="M78 66h432l-22 146H56zM52 200h922l-34 224H18z"/>
    <path fill="#34353d" d="M66 372h880l-8 52H18l4-24z"/>
    <g fill="#f3ead6"><path d="M66 387h70l-2 12H64zM186 387h70l-2 12h-70zM306 387h70l-2 12h-70zM426 387h70l-2 12h-70zM546 387h70l-2 12h-70zM666 387h70l-2 12h-70zM786 387h70l-2 12h-70z"/></g>
    <g ${FONT}>
      <text x="92" y="190" font-size="156" fill="#ffbe3d" textLength="372" lengthAdjust="spacingAndGlyphs">TINY</text>
      <text x="58" y="364" font-size="216" fill="#fff" textLength="872" lengthAdjust="spacingAndGlyphs">TARMAC</text>
    </g>
    <g transform="translate(562 26)">${truck(PROPS)}</g>
    <path fill="#ffbe3d" stroke="#26272d" stroke-width="10" stroke-linejoin="round" d="M196 416h610l-14 100H182z"/>
    <text x="494" y="497" text-anchor="middle" ${FONT} font-size="90" fill="#26272d" textLength="530" lengthAdjust="spacingAndGlyphs">MOVIE STUDIO</text>
    ${outlined(`<text x="494" y="578" text-anchor="middle" ${FONT} font-size="44" fill="#fff6e4" stroke="#26272d" stroke-width="14" stroke-linejoin="round" paint-order="stroke">Quiet on set.</text>`)}
  </g></svg>`
