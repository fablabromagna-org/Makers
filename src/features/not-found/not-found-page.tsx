import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

export function NotFoundPage() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Pagina non trovata</EmptyTitle>
        <EmptyDescription>
          La pagina che cerchi non esiste o è stata spostata.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link to="/" />}>Torna alla home</Button>
      </EmptyContent>
    </Empty>
  )
}
