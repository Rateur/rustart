// What the docs' pages do once open (vite.config.ts gives it to them): the search, on its button, Ctrl+K and /; the
// copy buttons on code; the section being read, marked in "On this page"; and, once the page has been quiet a while,
// the header's glass, as on the home page. Kept small: the search and the glass load only when they are wanted.

// The search's code, and Pagefind's, come with the first sign of wanting it: a pointer on the button, its focus, a key.
let search: Promise<typeof import('./search')> | undefined
const load = () => (search ??= import('./search'))
const openSearch = () => void load().then((module) => module.openSearch())

for (const button of document.querySelectorAll('[data-search]')) {
  button.addEventListener('pointerenter', load, { once: true })
  button.addEventListener('focus', load, { once: true })
  button.addEventListener('click', openSearch)
}

addEventListener('keydown', (event) => {
  const typing = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')
  const ctrlK = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey
  const slash = event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey
  if (!ctrlK && !slash) return
  event.preventDefault()
  openSearch()
})

// Each piece of code copies itself: the buttons are drawn hidden (docs.ts), shown now that they can work.
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) button.hidden = false
addEventListener('click', async (event) => {
  const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('[data-copy]')
  if (!button) return
  const label = button.dataset.label!
  try {
    await navigator.clipboard.writeText(button.parentElement!.querySelector('pre')!.innerText)
    button.textContent = button.dataset.copied!
    setTimeout(() => (button.textContent = label), 2000)
  } catch {
    // The browser refused the clipboard: the code is still there to select.
  }
})

// The section being read, in "On this page": the last one whose title has gone up past a third of the screen.
const marks = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc] a')]
const sections = [...new Set(marks.map((one) => one.hash.slice(1)))].map((id) => document.getElementById(id)!)
let queued = false
const mark = () => {
  queued = false
  const reading = sections.findLast((section) => section.getBoundingClientRect().top < innerHeight / 3)
  for (const one of marks) {
    if (reading && one.hash === `#${reading.id}`) one.setAttribute('aria-current', 'true')
    else one.removeAttribute('aria-current')
  }
}
if (sections.length) {
  addEventListener('scroll', () => queued || ((queued = true), requestAnimationFrame(mark)), { passive: true })
  mark()
}

// The header's glass, as on the home page (main.tsx): once the page has been quiet for a while, never in the way of
// a first read. Until then, its phone menu is the CSS one, run by the page's own script.
const header = document.querySelector<HTMLElement>('[data-header]')
if (header) setTimeout(() => void import('./island').then((island) => island.wake(header)), 6000)
