import * as React from "react"

function useNow(intervalMs = 1_000) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(interval)
  }, [intervalMs])
  return now
}

const pad = (value: number) => String(value).padStart(2, "0")

/** Formats a duration as HH:MM:SS (hours can exceed 24). */
export function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000))
  const hours = Math.floor(totalSeconds / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

/** Live counter of the time elapsed since `since`, updated every second. */
export function ElapsedTime({
  since,
  className,
}: {
  since: string
  className?: string
}) {
  const now = useNow()
  const elapsed = formatDuration(now - new Date(since).getTime())
  return (
    <time dateTime={since} className={className}>
      {elapsed}
    </time>
  )
}
