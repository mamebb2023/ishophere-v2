import { useCallback, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  className?: string
}

export function SearchBar({ className }: SearchBarProps = {}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const handleSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault()
      const q = query.trim()
      if (!q) return
      navigate(`/items?q=${encodeURIComponent(q)}`)
    },
    [query, navigate],
  )

  return (
    <form
      onSubmit={handleSubmit}
      className={cn('flex w-full items-center gap-2', className)}
    >
      <Input
        type="search"
        placeholder="Search products…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="w-full"
      />
      <Button type="submit" variant="outline" size="sm">
        <Search className="h-4 w-4" />
        <span className="sr-only">Search</span>
      </Button>
    </form>
  )
}
