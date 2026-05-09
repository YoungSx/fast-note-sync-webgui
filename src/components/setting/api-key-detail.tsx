import { useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Copy, Trash2, Calendar, Clock, Key, Shield } from "lucide-react"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Tooltip } from "@/components/ui/tooltip"
import { toast } from "@/components/common/Toast"
import { useConfirmDialog } from "@/components/context/confirm-dialog-context"
import { useApiKeyHandle } from "@/components/api-handle/api-key-handle"
import { useVaultHandle } from "@/components/api-handle/vault-handle"
import { PermissionTree, toPolicyItems } from "@/components/setting/permission-tree"
import { formatRelativeTime } from "@/lib/utils/relative-time"
import { cn } from "@/lib/utils"
import type { APIKey, PermissionNode } from "@/lib/types/api-key"
import { maskToken } from "@/lib/types/api-key"
import type { VaultType } from "@/lib/types/vault"

interface ApiKeyDetailProps {
  apiKey: APIKey
  onRefresh: () => void
}

export function ApiKeyDetail({ apiKey, onRefresh }: ApiKeyDetailProps) {
  const { t } = useTranslation()
  const { handleDeleteKey, handleSavePolicies } = useApiKeyHandle()
  const { handleVaultList } = useVaultHandle()
  const { openConfirmDialog } = useConfirmDialog()

  const [permissionNodes, setPermissionNodes] = useState<PermissionNode[]>([])
  const [saving, setSaving] = useState(false)
  const [vaults, setVaults] = useState<VaultType[]>([])
  const [vault, setVault] = useState<string>("")
  const [isDirty, setIsDirty] = useState(false)
  const [savedSignal, setSavedSignal] = useState(0)

  // Load vaults on mount
  useEffect(() => {
    handleVaultList((data) => {
      setVaults(data)
      if (data.length > 0) {
        setVault(data[0].vault)
      }
    })
  }, [handleVaultList])

  const handleCopyPrefix = () => {
    navigator.clipboard.writeText(apiKey.tokenPrefix)
    toast.success(t("ui.common.copied"))
  }

  // Warn before leaving page with unsaved changes
  useEffect(() => {
    if (!isDirty) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [isDirty])

  const handleSave = () => {
    if (!vault) return
    setSaving(true)
    const policies = toPolicyItems(vault, permissionNodes)
    handleSavePolicies(
      apiKey.id,
      policies,
      () => {
        setSaving(false)
        setSavedSignal((s) => s + 1)
        setIsDirty(false)
        toast.success(t("ui.apiKey.permissionsSaved"))
      },
      () => setSaving(false),
    )
  }

  const handleDelete = () => {
    openConfirmDialog(
      t("ui.apiKey.confirmDelete").replace("{{name}}", apiKey.name),
      "confirm",
      () => handleDeleteKey(apiKey.id, onRefresh),
    )
  }

  const maskedToken = maskToken(apiKey.tokenPrefix)

  return (
    <div className="space-y-5">
      {/* Basic Info */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5">
          <Key className="h-3.5 w-3.5" />
          {t("ui.apiKey.basicInfo")}
        </h4>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt className="text-muted-foreground">{t("ui.apiKey.name")}</dt>
          <dd className="font-medium">{apiKey.name}</dd>

          <dt className="text-muted-foreground">{t("ui.apiKey.token")}</dt>
          <dd className="flex items-center gap-2">
            <code className="font-mono text-xs bg-muted px-2 py-0.5 rounded">
              {maskedToken}
            </code>
            <Tooltip content={t("ui.apiKey.copyPrefix")} side="top">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleCopyPrefix}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </Tooltip>
          </dd>

          <dt className="text-muted-foreground">{t("ui.apiKey.createdAt")}</dt>
          <dd className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            {format(new Date(apiKey.createdAt), "yyyy-MM-dd")}
          </dd>

          <dt className="text-muted-foreground">{t("ui.apiKey.expiresAt")}</dt>
          <dd className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            {apiKey.expiresAt
              ? format(new Date(apiKey.expiresAt), "yyyy-MM-dd")
              : t("ui.apiKey.never")}
          </dd>

          <dt className="text-muted-foreground">{t("ui.apiKey.lastUsedAt")}</dt>
          <dd className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            {apiKey.lastUsedAt
              ? formatRelativeTime(apiKey.lastUsedAt, t)
              : t("ui.apiKey.neverUsed")}
          </dd>
        </dl>
      </div>

      {/* Permissions */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5" />
          {t("ui.apiKey.accessPermissions")}
        </h4>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t("ui.apiKey.permissionsHelp")}
        </p>

        {/* Vault selector */}
        {vaults.length > 0 && (
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground shrink-0">
              {t("ui.apiKey.vault")}:
            </Label>
            <Select value={vault} onValueChange={setVault}>
              <SelectTrigger className="w-[200px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {vaults.map((v) => (
                  <SelectItem key={v.id} value={v.vault}>
                    {v.vault}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {vault && (
          <PermissionTree
            vault={vault}
            apiKeyId={apiKey.id}
            onPoliciesChange={setPermissionNodes}
            onDirtyChange={setIsDirty}
            savedSignal={savedSignal}
          />
        )}

        <Button
          size="sm"
          onClick={handleSave}
          disabled={saving || !vault}
          className={cn(isDirty && !saving && "ring-2 ring-primary/30")}
        >
          {saving
            ? t("ui.common.loading")
            : isDirty
              ? t("ui.apiKey.savePermissionsUnsaved")
              : t("ui.apiKey.savePermissions")}
        </Button>
      </div>

      {/* Danger zone */}
      <div className="pt-3 border-t border-border">
        <Button
          variant="destructive"
          size="sm"
          onClick={handleDelete}
        >
          <Trash2 className="h-4 w-4 mr-1.5" />
          {t("ui.apiKey.deleteKey")}
        </Button>
      </div>
    </div>
  )
}
