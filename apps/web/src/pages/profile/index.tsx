import { PageHeader } from '@/components/app-frame/page-header'
import { AccountDetails } from '@/features/profile/components/account-details'
import { ReadingPreferences } from '@/features/profile/components/reading-preferences'
import { SignOutRow } from '@/features/profile/components/sign-out-row'

// The You tab: who is signed in, their reading preferences, and the account group with Sign out.
export function ProfilePage() {
  return (
    <>
      <PageHeader title="You" />
      <div className="flex justify-center px-6 pt-1 pb-6 md:pt-8 md:pb-12">
        <div className="flex w-full max-w-180 flex-col gap-6">
          <AccountDetails />
          <ReadingPreferences />
          <SignOutRow />
        </div>
      </div>
    </>
  )
}
