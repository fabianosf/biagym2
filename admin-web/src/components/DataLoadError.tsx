import { RefreshCw } from 'lucide-react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'

interface DataLoadErrorProps {
  message: string
  onRetry: () => void
  loading?: boolean
}

export function DataLoadError({ message, onRetry, loading }: DataLoadErrorProps) {
  return (
    <Card>
      <div className="text-center py-8 px-4">
        <p className="text-gray-500 dark:text-gray-400 mb-4">{message}</p>
        <Button type="button" variant="secondary" onClick={onRetry} isLoading={loading}>
          <RefreshCw size={16} className="mr-2" />
          Tentar novamente
        </Button>
      </div>
    </Card>
  )
}
