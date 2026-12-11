import { ExternalLink } from 'lucide-react'
import { SectionCard } from '../../components/SectionCard'
import './AboutPage.css'

export function AboutPage() {
  return (
    <SectionCard title="About">
      <div className="about-page">
        <div className="about-story">
          <p>
            There is a small girl. She reaches for the piano
            without being asked and plays notes that have no name. Little and naive spells
            she lights one at a time, then watches drift off into the air. She treats every
            tone as though it deserves to enchant one day, and she is goddamn right.
          </p>
          <p>
            StaffSmith began as a question she made obvious. What if any tune she could hum or play, you
            could quickly catch and pin to the staff before it fades from memory?
          </p>
          <p>
            I&rsquo;m a physician, I program out of necessity, and I make music for fun. This is a small, loving attempt, to bring light to when the time is right.
          </p>
        </div>

        <div className="about-links">
          <a
            className="about-link"
            href="https://legal.bluesix.dev"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={15} aria-hidden="true" />
            Legal
          </a>
        </div>
      </div>
    </SectionCard>
  )
}
