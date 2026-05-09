import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApiKeyHandle } from "@/components/api-handle/api-key-handle";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "@/components/common/Toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "react-i18next";
import { Copy, Check } from "lucide-react";
import * as z from "zod";


interface CreateApiKeyDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCreated: () => void
}

type Step = "form" | "token"

const EXPIRY_OPTIONS = ["never", "7d", "30d", "90d"] as const
const PERMISSION_OPTIONS = ["read-only", "read-write", "none"] as const

interface FormData {
    name: string
    expiresIn: "never" | "7d" | "30d" | "90d"
    initialPermission: "read-only" | "read-write" | "none"
}

function calculateExpiresAt(expiresIn: string): string | null {
    if (expiresIn === "never") return null
    const days = parseInt(expiresIn)
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

export function CreateApiKeyDialog({ open, onOpenChange, onCreated }: CreateApiKeyDialogProps) {
    const { t } = useTranslation()
    const { handleCreateKey } = useApiKeyHandle()
    const [step, setStep] = useState<Step>("form")
    const [token, setToken] = useState("")
    const [copied, setCopied] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const schema = useMemo(() => z.object({
        name: z.string().min(1, t("ui.apiKey.validation.nameRequired")),
        expiresIn: z.enum(["never", "7d", "30d", "90d"]),
        initialPermission: z.enum(["read-only", "read-write", "none"]),
    }), [t])

    const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: "",
            expiresIn: "never",
            initialPermission: "read-only",
        },
    })

    const expiresIn = watch("expiresIn")
    const initialPermission = watch("initialPermission")

    const handleOpenChange = useCallback((nextOpen: boolean) => {
        if (!nextOpen) {
            setStep("form")
            setToken("")
            setCopied(false)
            reset()
        }
        onOpenChange(nextOpen)
    }, [onOpenChange, reset])

    const onSubmit = useCallback((data: FormData) => {
        setSubmitting(true)
        handleCreateKey(
            {
                name: data.name,
                expiresAt: calculateExpiresAt(data.expiresIn),
                initialPermission: data.initialPermission,
            },
            (result) => {
                setToken(result.token)
                setStep("token")
                setSubmitting(false)
            },
            () => {
                setSubmitting(false)
            },
        )
    }, [handleCreateKey])

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(token)
            toast.success(t("ui.apiKey.copied"))
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch {
            toast.error("Copy failed")
        }
    }, [token, t])

    const handleDone = useCallback(() => {
        handleOpenChange(false)
        onCreated()
    }, [handleOpenChange, onCreated])

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="w-[calc(100vw-2rem)] max-w-lg mx-auto rounded-lg sm:rounded-xl">
                <DialogHeader>
                    <DialogTitle>
                        {step === "form" ? t("ui.apiKey.createNew") : t("ui.apiKey.tokenCreated")}
                    </DialogTitle>
                </DialogHeader>

                {step === "form" ? (
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
                        {/* Name */}
                        <div className="space-y-1.5">
                            <Label htmlFor="apiKey-name">{t("ui.apiKey.nameLabel")}</Label>
                            <Input
                                id="apiKey-name"
                                placeholder={t("ui.apiKey.namePlaceholder")}
                                {...register("name")}
                            />
                            <p className="text-xs text-muted-foreground">
                                {t("ui.apiKey.nameHelp")}
                            </p>
                            {errors.name && (
                                <p className="text-xs text-destructive">{errors.name.message}</p>
                            )}
                        </div>

                        {/* Expires */}
                        <div className="space-y-1.5">
                            <Label>{t("ui.apiKey.expiresLabel")}</Label>
                            <Select
                                value={expiresIn}
                                onValueChange={(v) => setValue("expiresIn", v as FormData["expiresIn"])}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {EXPIRY_OPTIONS.map((opt) => (
                                        <SelectItem key={opt} value={opt}>
                                            {t(`ui.apiKey.expires.${opt}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Initial Permission */}
                        <div className="space-y-1.5">
                            <Label>{t("ui.apiKey.initialPermission")}</Label>
                            <Select
                                value={initialPermission}
                                onValueChange={(v) => setValue("initialPermission", v as FormData["initialPermission"])}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {PERMISSION_OPTIONS.map((opt) => (
                                        <SelectItem key={opt} value={opt}>
                                            {t(`ui.apiKey.initialPermission.${opt === "read-only" ? "readOnly" : opt === "read-write" ? "readWrite" : "none"}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Buttons */}
                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleOpenChange(false)}
                            >
                                {t("ui.common.cancel")}
                            </Button>
                            <Button type="submit" disabled={submitting}>
                                {t("ui.apiKey.createNew")}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <div className="space-y-4 pt-2">
                        {/* Warning */}
                        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-200">
                            {t("ui.apiKey.tokenWarning")}
                        </div>

                        {/* Token display */}
                        <div className="flex items-center gap-2 rounded-lg border bg-muted p-3">
                            <code className="flex-1 text-sm font-mono break-all select-all">
                                {token}
                            </code>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={handleCopy}
                                className="shrink-0"
                            >
                                {copied ? (
                                    <Check className="h-4 w-4 text-green-600" />
                                ) : (
                                    <Copy className="h-4 w-4" />
                                )}
                            </Button>
                        </div>

                        {/* Help text */}
                        <p className="text-xs text-muted-foreground">
                            {t("ui.apiKey.tokenHelp")}
                        </p>

                        {/* Done button */}
                        <div className="flex justify-end pt-2">
                            <Button onClick={handleDone}>
                                {t("ui.common.done")}
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
