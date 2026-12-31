// The way down the front page: the plate is cut in rings, the camera goes into an eye, and its pupil opens on the introduction until that fills the window.
// Without this script, or for somebody who wants less motion, the introduction stands below the plate.
// Only transforms, opacities and one canvas change from frame to frame, so that nothing large is painted again.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const find = (name: string) => {
        const found = document.querySelector<HTMLElement>(name)
        if (!found) throw new Error(`the front page has no ${name}`)
        return found
    }
    const [dive, stage, forest, title, scene, opening, book] = [find('.dive'), find('.stage'), find('.forest'), find('h1'), find('.scene'), find('.opening'), find('.opening .spread')]
    const root = document.documentElement
    const EYE = { x: 395 / 1564, y: 499 / 938, r: 17 / 1564 } // on the plate, its radius by the width
    const CLOSE = 13 // how much larger the eye is in the end
    const DEPTH: [HTMLElement, number][] = [[forest, 0.72], [title, 0.8], [scene, 1]]
    const RINGS = [0.72, 0.52, 0.34, 0.18, 0.08] // how much of the space between two is filled, from the disc outwards
    const CUT = 1700 // milliseconds
    const WAY = 1.9 // windows to scroll until the introduction fills the window
    const HELD = 0.3 // from this part of the way on the introduction stands still behind the plate
    const FAR = 0.7 // how large the introduction is when it is first seen
    root.classList.add('live')

    const cover = document.createElement('canvas')
    cover.className = 'cover'
    dive.after(cover)
    const drawing = cover.getContext('2d')
    if (!drawing) throw new Error('there is nothing to draw on')
    const pen = drawing

    const part = (value: number, from: number, to: number) => Math.min(Math.max((value - from) / (to - from), 0), 1)
    const smooth = (t: number) => t * t * (3 - 2 * t)
    // Sets a style only when it is another one.
    const last = new Map<HTMLElement, Map<string, string>>()
    const set = (it: HTMLElement, name: 'transform' | 'visibility' | 'opacity' | 'clip-path', value: string) => {
        const all = last.get(it) ?? new Map<string, string>()
        if (all.get(name) === value) return
        last.set(it, all.set(name, value))
        it.style.setProperty(name, value)
    }

    const sizes = () => {
        const high = innerHeight, wide = root.clientWidth, sharp = Math.min(devicePixelRatio, 1.5)
        const picture = find('.scene img'), plate = { wide: picture.offsetWidth, high: picture.offsetHeight }
        const top = Math.min(0, high - stage.offsetHeight)
        const ground = getComputedStyle(document.body).backgroundColor
        const [ink, paper] = [getComputedStyle(root).getPropertyValue('--ink'), getComputedStyle(root).getPropertyValue('--paper')]
        return { sharp, wide, high, plate, top, ground, ink, paper, left: opening.getBoundingClientRect().left, length: high * WAY, begin: dive.offsetTop - top, eye: { x: EYE.x * plate.wide, y: EYE.y * plate.high + stage.offsetHeight - plate.high } }
    }
    let box = sizes(), now = -1, began: number | undefined
    const measure = () => {
        box = sizes()
        const { wide, high, sharp, top } = box
        if (cover.width !== Math.round(wide * sharp) || cover.height !== Math.round(high * sharp)) Object.assign(cover, { width: Math.round(wide * sharp), height: Math.round(high * sharp) })
        pen.setTransform(sharp, 0, 0, sharp, 0, 0)
        stage.style.top = `${top}px`
        dive.style.height = `${box.length - top + high}px`
        root.style.setProperty('--high', `${high}px`)
        root.style.setProperty('--held', `${box.length * (1 - HELD)}px`)
        for (const [layer] of DEPTH) layer.style.transformOrigin = `${box.eye.x}px ${box.eye.y}px`
        now = -1
        ask()
    }
    // How far it is: 0 is the whole plate, and 1 is the introduction.
    const target = () => part(scrollY - box.begin, 0, box.length)
    const circle = (x: number, y: number, r: number) => { pen.beginPath(); pen.arc(x, y, Math.max(r, 0), 0, 7) }
    // Rings around a disc, that get thinner.
    const rings = (x: number, y: number, r: number, gap: number) => {
        for (const [i, thick] of RINGS.entries()) {
            pen.lineWidth = gap * thick
            circle(x, y, r + gap * (i + 0.6 + thick / 2))
            pen.stroke()
        }
    }
    // What is not cut yet is covered with the ground.
    const uncut = (x: number, y: number, done: number) => {
        const gap = 0.015 * box.wide, far = Math.hypot(Math.max(x, box.wide - x), Math.max(y, box.high - y))
        // Only the plate, and not the links above it.
        const above = dive.offsetTop - scrollY
        pen.save()
        pen.beginPath()
        pen.rect(0, above, box.wide, box.high)
        pen.clip()
        pen.strokeStyle = box.ground
        pen.lineWidth = gap * (1 - done)
        pen.beginPath()
        for (let r = gap; r < far + gap; r += gap) { pen.moveTo(x + r, y); pen.arc(x, y, r, 0, 7) }
        pen.stroke()
        pen.restore()
    }
    const draw = (time: number) => {
        const { wide, high, plate, eye, top, ink, paper } = box
        const near = part(now, 0, 0.92), large = Math.exp(Math.log(CLOSE) * near ** 1.25)
        for (const [layer, depth] of DEPTH) {
            const size = large ** depth, way = 1 - 1 / size
            set(layer, 'transform', near ? `translate(${(wide / 2 - eye.x) * way}px, ${(high / 2 - eye.y - top) * way}px) scale(${size})` : '')
        }
        const way = 1 - 1 / large, far = Math.hypot(wide, high) / 2 * 1.25
        const [x, y] = [eye.x + (wide / 2 - eye.x) * way, eye.y + top + (high / 2 - eye.y - top) * way]
        const pupil = part(now, 0.36, 0.56), open = part(now, 0.5, 0.97), cut = smooth(part(time - (began ?? time), 0, CUT))
        const covers = cut < 1 || (pupil > 0 && open < 1)
        const hole = far * open ** 1.8
        set(cover, 'visibility', covers ? 'visible' : 'hidden')
        if (covers) {
            pen.clearRect(0, 0, wide, high)
            if (cut < 1) uncut(eye.x, eye.y + dive.offsetTop - scrollY, cut)
            if (pupil) {
                const gap = 0.022 * Math.min(wide, high), inner = gap * smooth(part(open, 0, 0.3))
                const edge = Math.max(EYE.r * plate.wide * large * 0.9 - gap * (1 - pupil), hole + inner * (RINGS.length + 0.8))
                pen.fillStyle = pen.strokeStyle = ink
                circle(x, y, edge)
                pen.fill()
                rings(x, y, edge, gap * pupil)
                if (open) {
                    // These are of paper, since at night the ground is ink as well.
                    pen.strokeStyle = paper
                    rings(x, y, hole, inner)
                    pen.globalCompositeOperation = 'destination-out'
                    circle(x, y, hole)
                    pen.fill()
                    pen.globalCompositeOperation = 'source-over'
                }
            }
        }
        // The introduction is seen through the hole, and comes nearer with the plate.
        const size = open < 1 ? 1 - (1 - FAR) * (1 - open) ** 2 : 1
        set(opening, 'clip-path', open < 1 ? `circle(${hole}px at ${x - box.left}px ${y}px)` : '')
        // What is behind it would shine through between two parts of the page. It stays drawn, so that the way back is smooth.
        set(stage, 'opacity', open < 1 ? '1' : '0')
        set(book, 'transform', size < 1 ? `scale(${size})` : '')
        return cut < 1
    }
    let asked, before = 0
    const ask = () => { asked ||= requestAnimationFrame(step) }
    // A wheel moves in jumps, and the camera follows it, as fast on any screen.
    function step(time: number) {
        asked = 0
        began ??= scrollY > 10 ? -CUT : time
        const goal = target(), way = goal - now
        const follows = 1 - Math.exp(-Math.min(time - before, 50) / 45)
        before = time
        now = now < 0 || Math.abs(way) < 0.0008 || Math.abs(way) > 0.7 ? goal : now + way * follows
        if (draw(time) || now !== goal) ask()
    }
    addEventListener('scroll', ask, { passive: true })
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', measure)
    new ResizeObserver(measure).observe(document.body)
    addEventListener('resize', measure)
    // Who begins below the plate sees it first from close by, and it takes a while to draw.
    for (const picture of stage.querySelectorAll('img')) picture.decode().catch(() => undefined) // a missing picture is shown as one
    // The browser puts a page that is loaded again where it was, and must not move it when the way down gets its length.
    root.style.overflowAnchor = 'none'
    addEventListener('load', () => setTimeout(() => { root.style.overflowAnchor = '' }))
    measure()
    // The way down has just made the page longer, so a link to a part of it has missed.
    const linked = location.hash && document.getElementById(location.hash.slice(1))
    const [entry] = performance.getEntriesByType('navigation')
    if (linked && entry instanceof PerformanceNavigationTiming && entry.type === 'navigate') linked.scrollIntoView({ behavior: 'instant' })
}

