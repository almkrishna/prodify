import { MeshGradient, PulsingBorder } from '@paper-design/shaders-react'
import { motion, MotionConfig, useInView, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'

const NAV_ITEMS = [
  { label: 'Features', href: '#features' },
  { label: 'Analytics', href: '#preview' },
  { label: 'About', href: '#about' },
]

export function ShaderHero() {
  const heroRef = useRef<HTMLDivElement | null>(null)
  const isVisible = useInView(heroRef)
  const prefersReducedMotion = useReducedMotion()
  // Speed 0 stops the render loop: no GPU work once scrolled past, no motion when unwanted.
  const speed = isVisible && !prefersReducedMotion ? 1 : 0

  const particles = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        id: i,
        left: 20 + ((i * 17) % 60),
        top: 20 + ((i * 23) % 60),
        drift: ((i * 11) % 20) - 10,
      })),
    [],
  )

  return (
    <MotionConfig reducedMotion="user">
      <div ref={heroRef} className="relative flex min-h-svh flex-col overflow-hidden bg-black">
        <svg className="absolute inset-0 h-0 w-0" aria-hidden="true">
          <defs>
            <filter id="glass-effect" x="-50%" y="-50%" width="200%" height="200%">
              <feTurbulence baseFrequency="0.005" numOctaves="1" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.3" />
              <feColorMatrix
                type="matrix"
                values="1 0 0 0 0.02
                      0 1 0 0 0.02
                      0 0 1 0 0.05
                      0 0 0 0.9 0"
                result="tint"
              />
            </filter>
            <filter id="gooey-filter" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9"
                result="gooey"
              />
              <feComposite in="SourceGraphic" in2="gooey" operator="atop" />
            </filter>
            <filter id="logo-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>
            <filter id="text-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        </svg>

        <MeshGradient
          className="absolute inset-0 h-full w-full"
          colors={['#000000', '#06b6d4', '#0891b2', '#164e63', '#f97316']}
          speed={0.3 * speed}
        />
        <MeshGradient
          className="absolute inset-0 h-full w-full opacity-60"
          colors={['#000000', '#ffffff', '#06b6d4', '#f97316']}
          speed={0.2 * speed}
          distortion={0.85}
          grainOverlay={0.12}
        />

        <header className="relative z-20 flex items-center justify-between gap-4 p-4 sm:p-6">
          <motion.div
            className="group relative flex cursor-pointer items-center"
            whileHover={{ scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 400, damping: 10 }}
          >
            <motion.svg
              fill="currentColor"
              viewBox="0 0 100 100"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Prodify"
              role="img"
              className="size-10 text-white transition-all duration-300 group-hover:drop-shadow-lg"
              style={{ filter: 'url(#logo-glow)' }}
              whileHover={{
                fill: 'url(#logo-gradient)',
                rotate: [0, -2, 2, 0],
                transition: {
                  fill: { duration: 0.3 },
                  rotate: { duration: 0.6, ease: 'easeInOut' },
                },
              }}
            >
              <motion.path
                d="M22 85V15h30c16 0 26 9 26 23s-10 23-26 23H36v24H22zm14-36h15c8 0 13-4 13-11s-5-11-13-11H36v22z"
                initial={{ pathLength: 1 }}
                whileHover={{
                  pathLength: [1, 0, 1],
                  transition: { duration: 1.2, ease: 'easeInOut' },
                }}
              />
            </motion.svg>

            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              {particles.map((particle) => (
                <motion.div
                  key={particle.id}
                  className="absolute size-1 rounded-full bg-white/60"
                  style={{
                    left: `${particle.left}%`,
                    top: `${particle.top}%`,
                  }}
                  animate={{
                    y: [-10, -20, -10],
                    x: [0, particle.drift, 0],
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Number.POSITIVE_INFINITY,
                    delay: particle.id * 0.2,
                    ease: 'easeInOut',
                  }}
                />
              ))}
            </div>
          </motion.div>

          <nav className="hidden items-center space-x-2 sm:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="rounded-full px-3 py-2 text-xs font-light text-white/80 transition-all duration-200 hover:bg-white/10 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div
            className="group relative flex items-center"
            style={{ filter: 'url(#gooey-filter)' }}
          >
            <Link
              to="/register"
              className="absolute right-0 z-0 flex h-8 -translate-x-10 cursor-pointer items-center justify-center rounded-full bg-white px-2.5 py-2 text-xs font-normal text-black transition-all duration-300 group-hover:-translate-x-16 hover:bg-white/90 sm:group-hover:-translate-x-19"
              aria-label="Create an account"
            >
              <ArrowUpRight className="size-3" />
            </Link>
            <Link
              to="/login"
              className="z-10 flex h-8 cursor-pointer items-center rounded-full bg-white px-6 py-2 text-xs font-normal text-black transition-all duration-300 hover:bg-white/90"
            >
              Login
            </Link>
          </div>
        </header>

        <div className="relative z-20 mt-auto max-w-2xl px-4 pt-10 pb-6 sm:px-8 sm:pb-8">
          <div className="text-left">
            <motion.div
              className="relative mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 backdrop-blur-sm sm:mb-6"
              style={{ filter: 'url(#glass-effect)' }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <div className="absolute left-1 right-1 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
              <Sparkles className="relative z-10 size-4 text-cyan-100" aria-hidden="true" />
              <span className="relative z-10 text-sm font-medium tracking-wide text-white/90">
                Personal Productivity Intelligence
              </span>
            </motion.div>

            <motion.h1
              className="mb-5 text-5xl font-bold leading-none tracking-normal text-white sm:mb-6 sm:text-6xl md:text-7xl lg:text-8xl"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              <span
                className="mb-2 block text-3xl font-light tracking-normal text-white/90 sm:text-4xl md:text-5xl lg:text-6xl"
                style={{
                  background:
                    'linear-gradient(135deg, #ffffff 0%, #06b6d4 30%, #f97316 70%, #ffffff 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'url(#text-glow)',
                }}
              >
                PRODIFY
              </span>
              <span className="block font-black text-white drop-shadow-2xl">Track. Analyze.</span>
              <span className="block font-light italic text-white/80">Improve.</span>
            </motion.h1>

            <motion.p
              className="mb-6 max-w-xl text-base font-light leading-relaxed text-white/70 sm:mb-8 sm:text-lg"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8 }}
            >
              Transform your daily learning into meaningful insights through beautiful analytics.
            </motion.p>

            <motion.div
              className="flex flex-wrap items-center gap-4 sm:gap-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.0 }}
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <a
                  href="#preview"
                  className="inline-flex cursor-pointer rounded-full border-2 border-white/30 bg-transparent px-7 py-3 text-sm font-medium text-white backdrop-blur-sm transition-all duration-300 hover:border-cyan-400/50 hover:bg-white/10 hover:text-cyan-100 sm:px-10 sm:py-4"
                >
                  View Demo
                </a>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/register"
                  className="inline-flex cursor-pointer rounded-full bg-gradient-to-r from-cyan-500 to-orange-500 px-7 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:from-cyan-400 hover:to-orange-400 hover:shadow-xl sm:px-10 sm:py-4"
                >
                  Get Started
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </div>

        <div className="absolute bottom-8 right-8 z-30 hidden sm:block" aria-hidden="true">
          <div className="relative flex size-20 items-center justify-center">
            <PulsingBorder
              colors={['#06b6d4', '#0891b2', '#f97316', '#00FF88', '#FFD700', '#FF6B35', '#ffffff']}
              colorBack="#00000000"
              speed={1.5 * speed}
              roundness={1}
              thickness={0.1}
              softness={0.2}
              intensity={5}
              spots={5}
              spotSize={0.1}
              pulse={0.1}
              smoke={0.5}
              smokeSize={4}
              scale={0.65}
              rotation={0}
              frame={9161408.251009725}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
              }}
            />

            <motion.svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 100 100"
              animate={speed ? { rotate: 360 } : undefined}
              transition={{
                duration: 20,
                repeat: Number.POSITIVE_INFINITY,
                ease: 'linear',
              }}
              style={{ transform: 'scale(1.6)' }}
            >
              <defs>
                <path id="circle" d="M 50, 50 m -38, 0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0" />
              </defs>
              <text className="fill-white/80 text-sm font-medium">
                <textPath href="#circle" startOffset="0%">
                  Track · Analyze · Improve · Track · Analyze · Improve ·
                </textPath>
              </text>
            </motion.svg>
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
