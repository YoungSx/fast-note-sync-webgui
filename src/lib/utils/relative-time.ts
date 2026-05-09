type TFunction = (key: string) => string

export function formatRelativeTime(dateStr: string, t: TFunction): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const absDiffMs = Math.abs(diffMs)
  const isPast = diffMs < 0

  const seconds = Math.floor(absDiffMs / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const months = Math.floor(days / 30)

  if (isPast) {
    if (minutes < 1) return t("ui.time.justNow")
    if (minutes < 60) return t("ui.time.minutesAgo").replace("{{count}}", String(minutes))
    if (hours < 24) return t("ui.time.hoursAgo").replace("{{count}}", String(hours))
    if (days < 30) return t("ui.time.daysAgo").replace("{{count}}", String(days))
    return t("ui.time.monthsAgo").replace("{{count}}", String(months))
  }

  if (days < 30) return t("ui.time.inDays").replace("{{count}}", String(days))
  if (months < 12) return t("ui.time.inMonths").replace("{{count}}", String(months))
  return t("ui.time.inYears").replace("{{count}}", String(Math.floor(months / 12)))
}
