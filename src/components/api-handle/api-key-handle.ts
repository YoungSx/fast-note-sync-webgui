import {
    APIKeyListResponse,
    APIKeyCreateResponse,
    APIKeyPolicyResponse,
    APIKeyBasicResponse,
    FolderTreeResponse,
    CreateAPIKeyRequest,
    APIKeyPolicyItem,
} from "@/lib/types/api-key";
import { addCacheBuster } from "@/lib/utils/cache-buster";
import { buildApiHeaders } from "@/lib/utils/api-headers";
import { toast } from "@/components/common/Toast";
import { useCallback, useMemo } from "react";
import env from "@/env.ts";


export function useApiKeyHandle() {
    const token = localStorage.getItem("token")!

    const getHeaders = useCallback(() => ({
        ...buildApiHeaders({ token }),
    }), [token])

    /**
     * 获取 API Key 列表
     */
    const handleListKeys = useCallback(async (
        callback: (data: APIKeyListResponse["data"]) => void,
        failCallback?: () => void
    ) => {
        try {
            const url = addCacheBuster(`${env.API_URL}/api/api-keys`);
            const response = await fetch(url, {
                method: "GET",
                headers: getHeaders(),
            })
            if (!response.ok) {
                throw new Error("Network response was not ok")
            }
            const res: APIKeyListResponse = await response.json()
            if (res.code > 0 && res.code <= 200) {
                callback(res.data);
            } else {
                toast.error(res.message)
                if (failCallback) failCallback()
            }
        } catch (error: unknown) {
            toast.error(error instanceof Error ? error.message : String(error))
            if (failCallback) failCallback()
        }
    }, [getHeaders])

    /**
     * 创建 API Key
     */
    const handleCreateKey = useCallback(async (
        data: CreateAPIKeyRequest,
        callback: (data: APIKeyCreateResponse["data"]) => void,
        failCallback?: () => void
    ) => {
        try {
            const response = await fetch(addCacheBuster(`${env.API_URL}/api/api-keys`), {
                method: "POST",
                body: JSON.stringify(data),
                headers: getHeaders(),
            })
            if (!response.ok) {
                throw new Error("Network response was not ok")
            }
            const res: APIKeyCreateResponse = await response.json()
            if (res.code > 0 && res.code <= 200) {
                toast.success(res.message)
                callback(res.data)
            } else {
                toast.error(res.message)
                if (failCallback) failCallback()
            }
        } catch (error: unknown) {
            toast.error(error instanceof Error ? error.message : String(error))
            if (failCallback) failCallback()
        }
    }, [getHeaders])

    /**
     * 删除 API Key
     */
    const handleDeleteKey = useCallback(async (
        id: number,
        callback?: () => void,
        failCallback?: () => void
    ) => {
        try {
            const response = await fetch(addCacheBuster(`${env.API_URL}/api/api-keys`), {
                method: "DELETE",
                body: JSON.stringify({ id }),
                headers: getHeaders(),
            })
            if (!response.ok) {
                throw new Error("Network response was not ok")
            }
            const res: APIKeyBasicResponse = await response.json()
            if (res.code > 0 && res.code <= 200) {
                toast.success(res.message)
                callback?.()
            } else {
                toast.error(res.message)
                if (failCallback) failCallback()
            }
        } catch (error: unknown) {
            toast.error(error instanceof Error ? error.message : String(error))
            if (failCallback) failCallback()
        }
    }, [getHeaders])

    /**
     * 禁用/启用 API Key
     */
    const handleToggleDisable = useCallback(async (
        id: number,
        callback?: () => void,
        failCallback?: () => void
    ) => {
        try {
            const response = await fetch(addCacheBuster(`${env.API_URL}/api/api-keys/disable`), {
                method: "PATCH",
                body: JSON.stringify({ id }),
                headers: getHeaders(),
            })
            if (!response.ok) {
                throw new Error("Network response was not ok")
            }
            const res: APIKeyBasicResponse = await response.json()
            if (res.code > 0 && res.code <= 200) {
                toast.success(res.message)
                callback?.()
            } else {
                toast.error(res.message)
                if (failCallback) failCallback()
            }
        } catch (error: unknown) {
            toast.error(error instanceof Error ? error.message : String(error))
            if (failCallback) failCallback()
        }
    }, [getHeaders])

    /**
     * 获取 API Key 的权限策略列表
     */
    const handleGetPolicies = useCallback(async (
        apiKeyId: number,
        callback: (data: APIKeyPolicyResponse["data"]) => void,
        failCallback?: () => void
    ) => {
        try {
            const url = addCacheBuster(`${env.API_URL}/api/api-key-policies?apiKeyID=${encodeURIComponent(String(apiKeyId))}`);
            const response = await fetch(url, {
                method: "GET",
                headers: getHeaders(),
            })
            if (!response.ok) {
                throw new Error("Network response was not ok")
            }
            const res: APIKeyPolicyResponse = await response.json()
            if (res.code > 0 && res.code <= 200) {
                callback(res.data);
            } else {
                toast.error(res.message)
                if (failCallback) failCallback()
            }
        } catch (error: unknown) {
            toast.error(error instanceof Error ? error.message : String(error))
            if (failCallback) failCallback()
        }
    }, [getHeaders])

    /**
     * 保存 API Key 的权限策略（全量替换）
     */
    const handleSavePolicies = useCallback(async (
        apiKeyId: number,
        policies: APIKeyPolicyItem[],
        callback?: () => void,
        failCallback?: () => void
    ) => {
        try {
            const response = await fetch(addCacheBuster(`${env.API_URL}/api/api-key-policies`), {
                method: "PUT",
                body: JSON.stringify({ apiKeyId, policies }),
                headers: getHeaders(),
            })
            if (!response.ok) {
                throw new Error("Network response was not ok")
            }
            const res: APIKeyBasicResponse = await response.json()
            if (res.code > 0 && res.code <= 200) {
                toast.success(res.message)
                callback?.()
            } else {
                toast.error(res.message)
                if (failCallback) failCallback()
            }
        } catch (error: unknown) {
            toast.error(error instanceof Error ? error.message : String(error))
            if (failCallback) failCallback()
        }
    }, [getHeaders])

    /**
     * 获取文件夹树
     */
    const handleGetFolderTree = useCallback(async (
        vault: string,
        callback: (data: FolderTreeResponse["data"]) => void,
        failCallback?: () => void,
        depth: number = 3
    ) => {
        try {
            const url = addCacheBuster(`${env.API_URL}/api/folder/tree?vault=${encodeURIComponent(vault)}&depth=${depth}`);
            const response = await fetch(url, {
                method: "GET",
                headers: getHeaders(),
            })
            if (!response.ok) {
                throw new Error("Network response was not ok")
            }
            const res: FolderTreeResponse = await response.json()
            if (res.code > 0 && res.code <= 200) {
                callback(res.data);
            } else {
                toast.error(res.message)
                if (failCallback) failCallback()
            }
        } catch (error: unknown) {
            toast.error(error instanceof Error ? error.message : String(error))
            if (failCallback) failCallback()
        }
    }, [getHeaders])

    return useMemo(() => ({
        handleListKeys,
        handleCreateKey,
        handleDeleteKey,
        handleToggleDisable,
        handleGetPolicies,
        handleSavePolicies,
        handleGetFolderTree,
    }), [handleListKeys, handleCreateKey, handleDeleteKey, handleToggleDisable, handleGetPolicies, handleSavePolicies, handleGetFolderTree])
}
