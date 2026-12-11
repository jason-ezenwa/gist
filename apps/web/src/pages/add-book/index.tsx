import { PageHeader } from '@/components/app-frame/page-header'

// Where a reader adds a book. Uploading lands with the books work; for now it is the page onboarding hands over to.
export function AddBookPage() {
  return (
    <>
      <PageHeader title="Add book" />
      <div className="flex justify-center px-6 pt-6 pb-8 md:pt-12">
        <h2 className="w-full max-w-180 text-title">What are we gisting about?</h2>
      </div>
    </>
  )
}
