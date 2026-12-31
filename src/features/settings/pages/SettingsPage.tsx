import { PageHeader } from '../../../shared/components/PageHeader'
import { useAuth } from '../../auth/context/useAuth'
import {
  DangerSection,
  DataSection,
  PasswordSection,
  ProfileSection,
} from '../components/AccountSections'
import { ConsistencySection, GitHubSection } from '../components/PreferenceSections'

const SECTIONS = [
  { id: 'consistency', label: 'Consistency' },
  { id: 'integrations', label: 'GitHub' },
  { id: 'profile', label: 'Profile' },
  { id: 'security', label: 'Password' },
  { id: 'data', label: 'Your data' },
  { id: 'danger', label: 'Delete account' },
]

export function SettingsPage() {
  const { user } = useAuth()
  if (!user) return null // the route is guarded; this narrows the type

  return (
    <>
      <PageHeader
        documentTitle="Settings"
        eyebrow="Settings"
        title="Your account"
        subtitle={`Signed in as ${user.email}.`}
      />

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {SECTIONS.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.label}
            </a>
          ))}
        </nav>

        <div>
          <ConsistencySection user={user} />
          <GitHubSection user={user} />
          <ProfileSection user={user} />
          <PasswordSection />
          <DataSection />
          <DangerSection />
        </div>
      </div>
    </>
  )
}
