import { useEffect, useRef } from 'react'

/** 极简星空：低开销 canvas，缓慢闪烁 + 轻微视差 */
export default function Starfield() {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let stars: { x: number; y: number; r: number; a: number; s: number; p: number }[] = []

    const build = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(150, Math.floor((width * height) / 14000))
      stars = Array.from({ length: count }).map(() => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.1 + 0.25,
        a: Math.random() * 0.55 + 0.12,
        s: Math.random() * 0.012 + 0.003,
        p: Math.random() * Math.PI * 2,
      }))
    }

    let t = 0
    let running = !document.hidden
    const draw = () => {
      if (!running) return
      t += 1
      ctx.clearRect(0, 0, width, height)
      for (const st of stars) {
        const alpha = st.a * (0.55 + 0.45 * Math.sin(st.p + t * st.s))
        ctx.beginPath()
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(236, 217, 176, ${alpha})`
        ctx.fill()
      }
      if (!reduce) raf = requestAnimationFrame(draw)
    }

    const onVisibility = () => {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
        return
      }
      if (!reduce) {
        running = true
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(draw)
      }
    }

    build()
    draw()
    window.addEventListener('resize', build)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', build)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-70"
      style={{ maskImage: 'radial-gradient(ellipse at 50% 35%, black 20%, transparent 78%)' }}
    />
  )
}
