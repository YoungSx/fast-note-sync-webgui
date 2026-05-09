/**
 * API Key 实体
 */
export interface APIKey {
  id: number
  name: string
  /** Token 前缀，用于显示（如 "fns_a1b2c3"） */
  tokenPrefix: string
  /** 状态: 1=有效, 0=已禁用, 2=已过期, 3=即将过期 */
  status: number
  /** 过期时间 ISO 字符串，null 表示永不 */
  expiresAt: string | null
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
}

/** API Key 状态常量 */
export const API_KEY_STATUS = {
  DISABLED: 0,
  ACTIVE: 1,
  EXPIRED: 2,
  EXPIRING: 3,
} as const

/** 将 token 前缀格式化为带遮罩的显示文本 */
export function maskToken(tokenPrefix: string): string {
  return `${tokenPrefix}••••••••••`
}

/**
 * Casbin ACL 策略项
 */
export interface APIKeyPolicyItem {
  id?: number
  apiKeyId: number
  vaultName: string
  resourceType: "note" | "file"
  action: "*" | "read" | "write" | "delete"
  effect: "allow"
  pathPrefix: string
  /** 1=有效, 0=无效 */
  status: number
}

/**
 * 前端权限树节点
 */
export interface PermissionNode {
  /** 路径，如 "daily" 或 "work/projects"（无前导斜杠） */
  path: string
  /** 显示名称 */
  name: string
  type: "folder" | "file"
  noteCount: number
  fileCount: number
  permission: "read-write" | "read-only" | "none"
  /** true=用户显式设置, false=继承自父节点 */
  isOverridden: boolean
  children: PermissionNode[]
}

// ---- Request Types ----

export interface CreateAPIKeyRequest {
  name: string
  expiresAt: string | null
  initialPermission: "read-only" | "read-write" | "none"
}

export interface UpdateAPIKeyRequest {
  id: number
  name?: string
  expiresAt?: string | null
}

export interface SavePoliciesRequest {
  apiKeyId: number
  policies: APIKeyPolicyItem[]
}

// ---- Response Types ----

export interface APIKeyListResponse {
  code: number
  message: string
  data: APIKey[]
}

export interface APIKeyCreateResponse {
  code: number
  message: string
  data: {
    id: number
    /** 完整 Token，仅创建时返回一次 */
    token: string
    tokenPrefix: string
  }
}

export interface APIKeyPolicyResponse {
  code: number
  message: string
  data: APIKeyPolicyItem[]
}

export interface APIKeyBasicResponse {
  code: number
  message: string
  data: null
}

// ---- Folder Tree Types ----

export interface FolderTreeNode {
  path: string
  name: string
  noteCount: number
  fileCount: number
  children: FolderTreeNode[]
}

export interface FolderTreeResponse {
  code: number
  message: string
  data: {
    folders: FolderTreeNode[]
    rootNoteCount: number
    rootFileCount: number
  }
}
