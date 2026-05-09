import { useState, useEffect, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { Folder, FolderOpen, ChevronRight, ChevronDown, Check, X, RotateCcw } from "lucide-react"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectSeparator,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useApiKeyHandle } from "@/components/api-handle/api-key-handle"
import type {
  PermissionNode,
  APIKeyPolicyItem,
  FolderTreeNode,
  FolderTreeResponse,
} from "@/lib/types/api-key"

// =============================================================================
// Data conversion helpers
// =============================================================================

/**
 * Convert backend policies + folder tree into a PermissionNode tree.
 */
export function toPermissionTree(
  policies: APIKeyPolicyItem[],
  folderTree: FolderTreeResponse["data"],
): PermissionNode[] {
  // pathPrefix -> { noteAction, fileAction }
  const permMap = new Map<string, { noteAction?: string; fileAction?: string }>()

  for (const p of policies) {
    if (!permMap.has(p.pathPrefix)) permMap.set(p.pathPrefix, {})
    const entry = permMap.get(p.pathPrefix)!
    if (p.resourceType === "note") entry.noteAction = p.action
    else entry.fileAction = p.action
  }

  function derive(noteAction?: string, fileAction?: string): PermissionNode["permission"] {
    if (noteAction === "*" && fileAction === "*") return "read-write"
    if (noteAction === "read" && fileAction === "read") return "read-only"
    return "none"
  }

  // Root
  const rootEntry = permMap.get("*")
  const rootPerm = rootEntry ? derive(rootEntry.noteAction, rootEntry.fileAction) : "none"

  function convertFolder(node: FolderTreeNode, parentPerm: string): PermissionNode {
    const key = `${node.path}/*`
    const entry = permMap.get(key)
    const overridden = !!entry
    const perm = overridden ? derive(entry.noteAction, entry.fileAction) : parentPerm

    return {
      path: node.path,
      name: node.name,
      type: "folder",
      noteCount: node.noteCount,
      fileCount: node.fileCount,
      permission: perm,
      isOverridden: overridden,
      children: node.children.map((c) => convertFolder(c, perm)),
    }
  }

  const root: PermissionNode = {
    path: "",
    name: "root",
    type: "folder",
    noteCount: folderTree.rootNoteCount,
    fileCount: folderTree.rootFileCount,
    permission: rootPerm,
    isOverridden: !!rootEntry,
    children: folderTree.folders.map((f) => convertFolder(f, rootPerm)),
  }

  return [root]
}

/**
 * Convert a PermissionNode tree back into flat APIKeyPolicyItem[] for saving.
 * Only generates policies for overridden nodes or the root.
 */
export function toPolicyItems(
  vaultName: string,
  nodes: PermissionNode[],
  parentPermission: string = "none",
): APIKeyPolicyItem[] {
  const policies: APIKeyPolicyItem[] = []

  for (const node of nodes) {
    const effective = node.isOverridden ? node.permission : parentPermission
    const isRoot = node.path === ""

    if (isRoot || node.isOverridden) {
      if (effective !== "none") {
        const pathPrefix = isRoot ? "*" : `${node.path}/*`
        if (effective === "read-write") {
          policies.push(
            { apiKeyId: 0, vaultName, resourceType: "note", action: "*", effect: "allow", pathPrefix, status: 1 },
            { apiKeyId: 0, vaultName, resourceType: "file", action: "*", effect: "allow", pathPrefix, status: 1 },
          )
        } else {
          policies.push(
            { apiKeyId: 0, vaultName, resourceType: "note", action: "read", effect: "allow", pathPrefix, status: 1 },
            { apiKeyId: 0, vaultName, resourceType: "file", action: "read", effect: "allow", pathPrefix, status: 1 },
          )
        }
      }
    }

    if (node.children.length > 0) {
      policies.push(...toPolicyItems(vaultName, node.children, effective))
    }
  }

  return policies
}

/**
 * Set every node to the same permission (batch override).
 */
export function setAllPermission(
  nodes: PermissionNode[],
  permission: PermissionNode["permission"],
): PermissionNode[] {
  return nodes.map((node) => ({
    ...node,
    permission,
    isOverridden: true,
    children: node.children.length > 0 ? setAllPermission(node.children, permission) : [],
  }))
}

// =============================================================================
// Internal tree-mutation helpers
// =============================================================================

function updateNodeInTree(
  nodes: PermissionNode[],
  targetPath: string,
  newPermission: PermissionNode["permission"] | "reset",
  parentPermission: string,
): PermissionNode[] {
  return nodes.map((node) => {
    if (node.path === targetPath) {
      if (newPermission === "reset") {
        return {
          ...node,
          permission: parentPermission as PermissionNode["permission"],
          isOverridden: false,
          children: propagateToChildren(node.children, parentPermission),
        }
      }
      return {
        ...node,
        permission: newPermission,
        isOverridden: true,
        children: propagateToChildren(node.children, newPermission),
      }
    }

    if (node.children.length > 0) {
      const eff = node.isOverridden ? node.permission : parentPermission
      return { ...node, children: updateNodeInTree(node.children, targetPath, newPermission, eff) }
    }

    return node
  })
}

function propagateToChildren(nodes: PermissionNode[], parentPermission: string): PermissionNode[] {
  return nodes.map((node) => {
    if (!node.isOverridden) {
      return {
        ...node,
        permission: parentPermission as PermissionNode["permission"],
        children: propagateToChildren(node.children, parentPermission),
      }
    }
    return { ...node, children: propagateToChildren(node.children, node.permission) }
  })
}

// =============================================================================
// TreeNode (recursive)
// =============================================================================

interface TreeNodeProps {
  node: PermissionNode
  depth: number
  expandedPaths: Set<string>
  onToggleExpand: (path: string) => void
  onPermissionChange: (path: string, permission: PermissionNode["permission"] | "reset") => void
}

function TreeNode({ node, depth, expandedPaths, onToggleExpand, onPermissionChange }: TreeNodeProps) {
  const { t } = useTranslation()
  const expanded = expandedPaths.has(node.path)
  const hasChildren = node.children.length > 0
  const label = node.path === "" ? t("ui.apiKey.rootFolder") : node.name

  const indicator = {
    "read-write": <Check className="h-3.5 w-3.5 text-green-500" />,
    "read-only": <Check className="h-3.5 w-3.5 text-blue-500" />,
    none: <X className="h-3.5 w-3.5 text-destructive" />,
  }

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 py-1.5 pr-2 rounded-md hover:bg-muted/50 transition-colors group",
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {/* Chevron / spacer */}
        {hasChildren ? (
          <button
            type="button"
            className="h-5 w-5 shrink-0 flex items-center justify-center rounded hover:bg-muted"
            onClick={() => onToggleExpand(node.path)}
          >
            {expanded
              ? <ChevronDown className="h-4 w-4" />
              : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}

        {/* Folder icon */}
        <span
          className={cn("shrink-0 text-muted-foreground", hasChildren && "cursor-pointer")}
          onClick={() => hasChildren && onToggleExpand(node.path)}
        >
          {expanded
            ? <FolderOpen className="h-4 w-4" />
            : <Folder className="h-4 w-4" />}
        </span>

        {/* Name + counts */}
        <span className="flex-1 min-w-0 truncate text-sm">
          {label}
          {(node.noteCount > 0 || node.fileCount > 0) && (
            <span className="text-xs text-muted-foreground ml-1">
              (
              {node.noteCount > 0 && `${node.noteCount}${t("ui.apiKey.notes")}`}
              {node.noteCount > 0 && node.fileCount > 0 && ", "}
              {node.fileCount > 0 && `${node.fileCount}${t("ui.apiKey.files")}`}
              )
            </span>
          )}
        </span>

        {/* Permission select */}
        <Select
          value={node.permission}
          onValueChange={(v) =>
            onPermissionChange(node.path, v as PermissionNode["permission"] | "reset")
          }
        >
          <SelectTrigger
            className={cn(
              "w-[110px] h-7 text-xs shrink-0",
              !node.isOverridden && "opacity-70 border-dashed",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="read-write">{t("ui.apiKey.permission.readWrite")}</SelectItem>
            <SelectItem value="read-only">{t("ui.apiKey.permission.readOnly")}</SelectItem>
            <SelectItem value="none">{t("ui.apiKey.permission.none")}</SelectItem>
            {node.isOverridden && (
              <>
                <SelectSeparator />
                <SelectItem value="reset">
                  <span className="flex items-center gap-1">
                    <RotateCcw className="h-3 w-3" />
                    {t("ui.apiKey.permission.resetToInherited")}
                  </span>
                </SelectItem>
              </>
            )}
          </SelectContent>
        </Select>

        {/* Indicator */}
        {indicator[node.permission]}

        {/* Inherited badge */}
        {!node.isOverridden && (
          <Badge variant="secondary" className="text-[10px] px-1.5 shrink-0">
            {t("ui.apiKey.permission.inherited")}
          </Badge>
        )}
      </div>

      {/* Children */}
      {expanded && hasChildren && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              expandedPaths={expandedPaths}
              onToggleExpand={onToggleExpand}
              onPermissionChange={onPermissionChange}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// =============================================================================
// PermissionTree (main export)
// =============================================================================

interface PermissionTreeProps {
  vault: string
  apiKeyId: number
  onPoliciesChange: (nodes: PermissionNode[]) => void
  onDirtyChange?: (isDirty: boolean) => void
  savedSignal?: number
}

function nodesEqual(a: PermissionNode[], b: PermissionNode[]): boolean {
  // Compare only permission-related fields, ignoring display-only fields
  function extract(nodes: PermissionNode[]): Array<{ path: string; permission: string; isOverridden: boolean }> {
    const flat: Array<{ path: string; permission: string; isOverridden: boolean }> = []
    function walk(ns: PermissionNode[]) {
      for (const n of ns) {
        flat.push({ path: n.path, permission: n.permission, isOverridden: n.isOverridden })
        if (n.children.length > 0) walk(n.children)
      }
    }
    walk(nodes)
    return flat
  }
  const ja = JSON.stringify(extract(a))
  const jb = JSON.stringify(extract(b))
  return ja === jb
}

export function PermissionTree({ vault, apiKeyId, onPoliciesChange, onDirtyChange, savedSignal }: PermissionTreeProps) {
  const { t } = useTranslation()
  const { handleGetPolicies, handleGetFolderTree } = useApiKeyHandle()

  const [nodes, setNodes] = useState<PermissionNode[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set([""]))
  const [baseline, setBaseline] = useState<PermissionNode[]>([])

  // Fetch data when vault / apiKeyId changes
  useEffect(() => {
    if (!apiKeyId || !vault) return

    setLoading(true)

    const policiesP = new Promise<APIKeyPolicyItem[]>((resolve) => {
      handleGetPolicies(apiKeyId, resolve, () => resolve([]))
    })
    const treeP = new Promise<FolderTreeResponse["data"]>((resolve) => {
      handleGetFolderTree(vault, resolve, () =>
        resolve({ folders: [], rootNoteCount: 0, rootFileCount: 0 }),
      )
    })

    Promise.all([policiesP, treeP])
      .then(([policies, folderTree]) => {
        const tree = toPermissionTree(policies, folderTree)
        setNodes(tree)
        setBaseline(tree)
        setExpandedPaths(new Set([""]))
      })
      .finally(() => setLoading(false))
  }, [apiKeyId, vault, handleGetPolicies, handleGetFolderTree])

  // Bubble up changes
  useEffect(() => {
    if (nodes.length > 0) onPoliciesChange(nodes)
  }, [nodes, onPoliciesChange])

  // Emit dirty state
  useEffect(() => {
    if (baseline.length === 0) return
    onDirtyChange?.(!nodesEqual(nodes, baseline))
  }, [nodes, baseline, onDirtyChange])

  // Reset baseline on save
  useEffect(() => {
    if (savedSignal !== undefined && savedSignal > 0 && nodes.length > 0) {
      setBaseline(structuredClone(nodes))
    }
  }, [savedSignal])

  const handleToggleExpand = useCallback((path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])

  const handlePermissionChange = useCallback(
    (path: string, perm: PermissionNode["permission"] | "reset") => {
      setNodes((prev) => updateNodeInTree(prev, path, perm, "none"))
    },
    [],
  )

  const handleBatch = useCallback((perm: PermissionNode["permission"]) => {
    setNodes((prev) => setAllPermission(prev, perm))
  }, [])

  // ---- Render ----

  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-8 bg-muted rounded animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Tree */}
      <div className="border rounded-lg overflow-hidden divide-y divide-border/50">
        {nodes.map((node) => (
          <TreeNode
            key={node.path || "__root__"}
            node={node}
            depth={0}
            expandedPaths={expandedPaths}
            onToggleExpand={handleToggleExpand}
            onPermissionChange={handlePermissionChange}
          />
        ))}
      </div>

      {/* Inheritance hint */}
      <p className="text-xs text-muted-foreground leading-relaxed">
        {t("ui.apiKey.permission.inheritanceHint")}
      </p>

      {/* Quick-set bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground">{t("ui.apiKey.quickSet")}</span>
        <Button variant="outline" size="sm" onClick={() => handleBatch("read-only")}>
          {t("ui.apiKey.quickSet.allReadOnly")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleBatch("read-write")}>
          {t("ui.apiKey.quickSet.allReadWrite")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => handleBatch("none")}>
          {t("ui.apiKey.quickSet.allNone")}
        </Button>
      </div>
    </div>
  )
}
