import { FileDrop } from '@/components/ui/file-drop'
import { BOOK_ACCEPT } from '../add-book.constants'

// The empty Add book page: drop a book, or browse for one.
export function BookDrop({ onFile }: { onFile: (file: File) => void }) {
  return (
    <FileDrop
      size="lg"
      file={null}
      accept={BOOK_ACCEPT}
      title="Drop an EPUB or PDF"
      onFileChange={(file) => {
        if (file) onFile(file)
      }}
    />
  )
}
