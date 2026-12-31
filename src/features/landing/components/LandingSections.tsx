import {
  BarChart3,
  Brain,
  CalendarCheck,
  Download,
  GitBranch,
  type LucideIcon,
  ShieldCheck,
  Target,
  Timer,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '../../../shared/components/Logo'
import { Heatmap } from '../../analytics/components/Heatmap'
import { RankedBars } from '../../analytics/components/RankedBars'
import { ConsistencyCard } from '../../dashboard/components/ConsistencyCard'
import { sampleConsistency, sampleHeatmap, sampleSubjects, sampleToday } from '../lib/sampleData'

const FEATURES: { icon: LucideIcon; title: string; text: string; tone?: string }[] = [
  {
    icon: Timer,
    title: 'Log in seconds',
    text: 'Run the focus timer or tap a duration when you finish. Your last session is already filled in.',
  },
  {
    icon: CalendarCheck,
    title: 'A weekly target you can keep',
    text: 'Choose how many days a week count as a good week. One missed day does not reset everything.',
    tone: 'success',
  },
  {
    icon: Brain,
    title: 'Recall checks',
    text: 'Write one line about what you learned. Prodify asks you about it after 3, 7 and 30 days.',
  },
  {
    icon: BarChart3,
    title: 'Analytics from real sessions',
    text: 'See where the hours go by day, subject and language, and which weekday works for you.',
  },
  {
    icon: Target,
    title: 'Goals that track themselves',
    text: 'Set 40 hours of SQL by June. Progress and the pace you need follow from what you log.',
    tone: 'warning',
  },
  {
    icon: GitBranch,
    title: 'GitHub import',
    text: 'Public pushes turn into suggested coding sessions. You confirm the time, nothing is guessed.',
    tone: 'coding',
  },
]

const STEPS = [
  { title: 'Log a session', text: 'With the timer, quick log or a GitHub push.' },
  { title: 'See the pattern', text: 'Charts and streaks are worked out from your sessions.' },
  { title: 'Review the week', text: 'What changed, and one or two things worth doing next.' },
  { title: 'Remember it', text: 'Recall checks bring back what you learned before it fades.' },
]

const PROMISES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ShieldCheck,
    title: 'Your sessions stay yours',
    text: 'No ads and no tracking scripts. The GitHub import only reads what is already public.',
  },
  {
    icon: Download,
    title: 'Leave whenever you like',
    text: 'Export everything as JSON or CSV, or delete the account with all its data.',
  },
]

function Section({
  id,
  eyebrow,
  title,
  text,
  children,
}: {
  id?: string
  eyebrow: string
  title: string
  text?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-6 px-4 py-16 sm:px-8 sm:py-24">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="max-w-3xl text-3xl leading-tight font-bold sm:text-5xl">{title}</h2>
      {text ? (
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">{text}</p>
      ) : null}
      <div className="mt-10">{children}</div>
    </section>
  )
}

function IconTile({ icon: Icon, tone = '' }: { icon: LucideIcon; tone?: string }) {
  return (
    <div className={`metric-icon large ${tone}`.trim()}>
      <Icon size={19} aria-hidden="true" />
    </div>
  )
}

/** The real dashboard components with sample data, so the preview cannot go out of date. */
function ProductPreview() {
  const [heatmap] = useState(() => sampleHeatmap(new Date()))

  return (
    <figure>
      <div className="rounded-3xl border border-white/10 bg-[var(--bg)] p-3 shadow-2xl sm:p-6">
        <div inert>
          <ConsistencyCard consistency={sampleConsistency} today={sampleToday} />
          <div className="grid gap-[18px] lg:grid-cols-[1fr_2fr]">
            <div className="panel mb-0!">
              <h3 className="mb-5">Subjects</h3>
              <RankedBars items={sampleSubjects} color="#06a3c4" />
            </div>
            <div className="panel mb-0! min-w-0">
              <h3 className="mb-3">Twelve months</h3>
              <Heatmap points={heatmap} />
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 text-sm text-white/55">
        Sample data: the weekly target, time per subject and a year of active days.
      </figcaption>
    </figure>
  )
}

export function LandingSections() {
  return (
    <div className="bg-black text-white">
      <Section
        eyebrow="Why Prodify"
        title="Most trackers stop at collecting. This one tells you what to do next."
        text="Hours in a spreadsheet do not change how you work. Prodify turns them into a weekly target, a short review and questions that make the learning stick."
      >
        <div id="features" className="grid scroll-mt-10 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
            >
              <IconTile icon={feature.icon} tone={feature.tone} />
              <h3 className="mt-4 text-lg">{feature.title}</h3>
              <p className="mt-2 leading-relaxed text-white/65">{feature.text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section
        id="preview"
        eyebrow="Analytics"
        title="Your week and your year on one screen."
        text="No setup and nothing to maintain. Every number comes straight from the sessions you logged."
      >
        <ProductPreview />
      </Section>

      <Section eyebrow="How it works" title="Track. Analyze. Improve.">
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t border-white/15 pt-5">
              <span className="text-sm font-bold text-cyan-300">{index + 1}</span>
              <h3 className="mt-2 text-lg">{step.title}</h3>
              <p className="mt-1 leading-relaxed text-white/65">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="about" eyebrow="About" title="Built for people who teach themselves.">
        <div className="grid gap-8 sm:grid-cols-2">
          {PROMISES.map((promise) => (
            <div key={promise.title} className="flex gap-4">
              <IconTile icon={promise.icon} />
              <div>
                <h3 className="text-lg">{promise.title}</h3>
                <p className="mt-1 leading-relaxed text-white/65">{promise.text}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <section className="px-4 pb-16 sm:px-8 sm:pb-24">
        <div className="mx-auto max-w-6xl rounded-3xl bg-gradient-to-r from-cyan-500 to-orange-500 px-6 py-14 text-center text-[var(--on-gradient)] sm:py-20">
          <h2 className="text-3xl leading-tight font-bold sm:text-5xl">
            Ready to understand your progress?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg">
            Create an account and log your first session in the next minute.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex rounded-full bg-black px-8 py-4 text-sm font-semibold text-white transition-colors hover:bg-black/80 hover:text-white"
          >
            Create free account
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-10 sm:px-8">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-white/55">Track. Analyze. Improve.</p>
          </div>
          <nav className="flex flex-wrap gap-6 text-sm" aria-label="Footer">
            {[
              ['#features', 'Features'],
              ['#preview', 'Analytics'],
              ['#about', 'About'],
            ].map(([href, label]) => (
              <a key={href} href={href} className="text-white/70 hover:text-white">
                {label}
              </a>
            ))}
            <Link to="/login" className="text-white/70 hover:text-white">
              Log in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
