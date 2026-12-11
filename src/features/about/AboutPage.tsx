import { ExternalLink } from 'lucide-react'
import { SectionCard } from '../../components/SectionCard'
import './AboutPage.css'

export function AboutPage() {
  return (
    <SectionCard title="About">
      <div className="about-page">
        <div className="about-story">
          <p>
            StaffSmith is for my daughter. She reaches for the piano without being asked, plays
            notes that have no name yet, and treats every sound as though it deserves to exist.
            I wanted any tune she hums to be something she could also write down.
          </p>
          <p>
            I&rsquo;m a physician, and a hobby programmer and musician, among a dozen other
            hobbies. This is a small project made with love, and it is still growing.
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
