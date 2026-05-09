import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { Key, ArrowLeft, Plus, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApiKeyHandle } from "@/components/api-handle/api-key-handle"
import { useConfirmDialog } from "@/components/context/confirm-dialog-context"
import { ApiKeyCard } from "./api-key-card"
import { ApiKeyDetail } from "./api-key-detail"
import { CreateApiKeyDialog } from "./create-api-key-dialog"
import type { APIKey } from "@/lib/types/api-key"


interface ApiKeyManagerProps {
  onBack: () => void
}

export function ApiKeyManager({ onBack }: ApiKeyManagerProps) {
  const { t } = useTranslation()
  const { handleListKeys, handleToggleDisable, handleDeleteKey } = useApiKeyHandle()
  const { openConfirmDialog } = useConfirmDialog()

  const [keys, setKeys] = useState<APIKey[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)

  const fetchKeys = useCallback(() => {
    setLoading(true)
    handleListKeys(
      (data) => {
        setKeys(data)
        setLoading(false)
      },
      () => setLoading(false),
    )
  }, [handleListKeys])

  useEffect(() => {
    fetchKeys()
  }, [fetchKeys])

  const handleDelete = (key: APIKey) => {
    openConfirmDialog(
      t("ui.apiKey.confirmDelete").replace("{{name}}", key.name),
      "confirm",
      () => handleDeleteKey(key.id, fetchKeys),
    )
  }

  const onToggleDisable = (id: number) => {
    handleToggleDisable(id, fetchKeys)
  }

  return (
    <div className="w-full space-y-6 pt-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner">
            <Key className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t("ui.apiKey.title")}</h2>
            <p className="text-sm text-muted-foreground">{t("ui.apiKey.description")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-10 rounded-xl shadow-sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {t("ui.common.back")}
          </Button>
          <Button className="h-10 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all font-bold px-4" onClick={() => setCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" />
            {t("ui.apiKey.createNew")}
          </Button>
        </div>
      </div>

      {/* Key list */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : keys.length === 0 ? (
        <div className="rounded-xl border border-border bg-card py-16 px-8 text-center">
          <div className="p-4 rounded-full bg-muted w-16 h-16 flex items-center justify-center mx-auto mb-4">
            <Key className="h-8 w-8 text-muted-foreground" />
          </div>
          <p className="text-lg font-medium text-foreground">{t("ui.apiKey.noKeys")}</p>
          <p className="text-sm text-muted-foreground mt-1">{t("ui.apiKey.noKeysHelp")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {keys.map((key) => (
            <ApiKeyCard
              key={key.id}
              apiKey={key}
              isExpanded={expandedId === key.id}
              onToggleExpand={() => setExpandedId(expandedId === key.id ? null : key.id)}
              onToggleDisable={() => onToggleDisable(key.id)}
              onDelete={() => handleDelete(key)}
            >
              <ApiKeyDetail apiKey={key} onRefresh={fetchKeys} />
            </ApiKeyCard>
          ))}
        </div>
      )}

      <CreateApiKeyDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={fetchKeys}
      />
    </div>
  )
}
