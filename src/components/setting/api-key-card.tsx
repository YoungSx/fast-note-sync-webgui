import { Smartphone, Bot, Laptop, Monitor, Key, ChevronDown, PowerOff, Power, Trash2 } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip } from "@/components/ui/tooltip"
import { APIKey, API_KEY_STATUS, maskToken } from "@/lib/types/api-key"
import { cn } from "@/lib/utils"
import { formatRelativeTime } from "@/lib/utils/relative-time"

interface ApiKeyCardProps {
  apiKey: APIKey
  isExpanded: boolean
  onToggleExpand: () => void
  onToggleDisable: () => void
  onDelete: () => void
  children?: React.ReactNode
}

function getIconForName(name: string) {
  const lower = name.toLowerCase()
  if (lower.includes("手机") || lower.includes("phone") || lower.includes("mobile")) return Smartphone
  if (lower.includes("ai") || lower.includes("助手") || lower.includes("bot")) return Bot
  if (lower.includes("笔记本") || lower.includes("laptop")) return Laptop
  if (lower.includes("桌面") || lower.includes("desktop") || lower.includes("电脑")) return Monitor
  return Key
}

function getDaysUntilExpiry(expiresAt: string): number {
  const now = new Date()
  const expiry = new Date(expiresAt)
  return Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

export function ApiKeyCard({
  apiKey,
  isExpanded,
  onToggleExpand,
  onToggleDisable,
  onDelete,
  children,
}: ApiKeyCardProps) {
  const { t } = useTranslation()

  const IconComponent = getIconForName(apiKey.name)

  const renderStatusBadge = () => {
    switch (apiKey.status) {
      case API_KEY_STATUS.ACTIVE:
        return <Badge variant="default">{t("ui.apiKey.status.active")}</Badge>
      case API_KEY_STATUS.DISABLED:
        return <Badge variant="secondary">{t("ui.apiKey.status.disabled")}</Badge>
      case API_KEY_STATUS.EXPIRED:
        return <Badge variant="destructive">{t("ui.apiKey.status.expired")}</Badge>
      case API_KEY_STATUS.EXPIRING: {
        const days = apiKey.expiresAt ? getDaysUntilExpiry(apiKey.expiresAt) : 0
        return (
          <Badge variant="warning">
            {t("ui.apiKey.status.expiring", { days })}
          </Badge>
        )
      }
      default:
        return null
    }
  }

  const maskedToken = maskToken(apiKey.tokenPrefix)

  const expiryDisplay = apiKey.expiresAt
    ? formatRelativeTime(apiKey.expiresAt, t)
    : t("ui.apiKey.never")

  const lastUsedDisplay = apiKey.lastUsedAt
    ? formatRelativeTime(apiKey.lastUsedAt, t)
    : t("ui.apiKey.neverUsed")

  const isActive = apiKey.status === API_KEY_STATUS.ACTIVE
  const isDisabled = apiKey.status === API_KEY_STATUS.DISABLED

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-4 rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:shadow-md hover:border-primary/30 cursor-pointer",
        isExpanded && "border-primary/40 shadow-md bg-card/80"
      )}
      onClick={onToggleExpand}
    >
      {/* Header row */}
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/5 text-primary shrink-0">
          <IconComponent className="h-5 w-5" />
        </span>
        <h3 className="text-lg font-bold truncate flex-1">{apiKey.name}</h3>
        {renderStatusBadge()}
      </header>

      {/* Info row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="font-mono">{maskedToken}</span>
        <span className="flex items-center gap-1">
          {t("ui.apiKey.expiresAt")}: {expiryDisplay}
        </span>
        <span className="flex items-center gap-1">
          {t("ui.apiKey.lastUsedAt")}: {lastUsedDisplay}
        </span>
      </div>

      {/* Action buttons — always visible when expanded, hover-reveal on desktop */}
      <div className={cn(
        "absolute top-4 right-4 flex items-center gap-1 transition-opacity",
        isExpanded ? "opacity-100" : "opacity-0 group-hover:opacity-100",
      )}>
        {(isActive || isDisabled) && (
          <Tooltip content={isActive ? t("ui.apiKey.disable") : t("ui.apiKey.enable")} side="top">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 min-w-8 min-h-8 rounded-lg hover:bg-primary/10 hover:text-primary transition-all"
              onClick={(e) => {
                e.stopPropagation()
                onToggleDisable()
              }}
            >
              {isActive ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
            </Button>
          </Tooltip>
        )}
        <Tooltip content={t("ui.apiKey.delete")} side="top">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 min-w-8 min-h-8 rounded-lg text-destructive/70 hover:text-destructive hover:bg-destructive/10 transition-all"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </Tooltip>
      </div>

      {/* Chevron indicator */}
      <div className="absolute bottom-4 right-4 text-muted-foreground/50">
        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="h-4 w-4" />
        </motion.div>
      </div>

      {/* Expanded content */}
      <AnimatePresence initial={false}>
        {isExpanded && children && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border pt-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  )
}
