import { Button } from '@/components/ui/button'

export function AddToShelfButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <Button variant="primary" size="xl" className="w-full" loading={loading} onClick={onClick}>
      Add to my shelf
    </Button>
  )
}
