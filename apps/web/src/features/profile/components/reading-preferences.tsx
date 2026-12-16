import { genreLabel, recapStyleLabel } from '@gist/contracts'
import { BooksIcon } from '@phosphor-icons/react/dist/csr/Books'
import { ChatCircleTextIcon } from '@phosphor-icons/react/dist/csr/ChatCircleText'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EditPreferencesDialog } from './edit-preferences-dialog'
import { PreferenceRow } from './preference-row'
import { useProfile } from '../hooks/use-profile'

// The reader's genres and recap style. Either row opens the editor.
export function ReadingPreferences() {
  const { data: profile, isPending, isError } = useProfile()
  const [editing, setEditing] = useState(false)

  // No visible caption, so the section is named for assistive tech only.
  return (
    <section aria-label="Reading preferences">
      {isPending ? (
        <Skeleton className="h-28 w-full" />
      ) : isError || !profile ? (
        <Alert variant="destructive">
          <AlertDescription>We couldn't load your reading preferences. Refresh to try again.</AlertDescription>
        </Alert>
      ) : (
        <>
          <Card variant="list">
            <PreferenceRow
              icon={<BooksIcon />}
              label="Genres"
              value={profile.genres.map(genreLabel).join(', ')}
              aria-haspopup="dialog"
              onClick={() => setEditing(true)}
            />
            <PreferenceRow
              icon={<ChatCircleTextIcon />}
              label="Recap style"
              value={recapStyleLabel(profile.recapStyle)}
              aria-haspopup="dialog"
              onClick={() => setEditing(true)}
            />
          </Card>
          <EditPreferencesDialog profile={profile} open={editing} onOpenChange={setEditing} />
        </>
      )}
    </section>
  )
}
