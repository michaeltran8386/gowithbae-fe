import { useEffect, useRef, useState } from 'react'
import { problemMessage } from '../api/problem.ts'
import { uploadImageFile } from './places.ts'

const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg'])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_SUPPORT_ATTACHMENTS = 5

export type QueuedAttachment = {
  key: string
  file: File
  previewUrl: string | null
}

function revokeUrl(url: string | null) {
  if (url && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url)
  }
}

/**
 * Quản lý hàng đợi ảnh đính kèm cho khung chat hỗ trợ (khách hàng & quản trị viên).
 * Giới hạn tối đa 5 ảnh PNG/JPEG, mỗi ảnh <= 5 MB theo đúng hợp đồng API.
 */
export function useSupportAttachmentQueue() {
  const [items, setItems] = useState<QueuedAttachment[]>([])
  const [error, setError] = useState<string>()
  const [uploading, setUploading] = useState(false)
  const urlsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    const urls = urlsRef.current
    return () => {
      for (const url of urls) revokeUrl(url)
      urls.clear()
    }
  }, [])

  function addFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    for (const file of incoming) {
      if (!ACCEPTED_TYPES.has(file.type)) {
        setError('Chỉ hỗ trợ ảnh PNG hoặc JPEG.')
        return
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError('Ảnh vượt quá dung lượng tối đa 5 MB.')
        return
      }
    }

    if (items.length + incoming.length > MAX_SUPPORT_ATTACHMENTS) {
      setError(`Tối đa ${MAX_SUPPORT_ATTACHMENTS} ảnh cho mỗi tin nhắn.`)
      return
    }

    const added: QueuedAttachment[] = incoming.map((file, idx) => {
      const previewUrl = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : null
      if (previewUrl) urlsRef.current.add(previewUrl)
      return {
        key: `${file.name}-${file.size}-${Date.now()}-${idx}`,
        file,
        previewUrl,
      }
    })
    setError(undefined)
    setItems((prev) => [...prev, ...added])
  }

  function removeFile(key: string) {
    setItems((prev) => {
      const target = prev.find((it) => it.key === key)
      if (target?.previewUrl) {
        revokeUrl(target.previewUrl)
        urlsRef.current.delete(target.previewUrl)
      }
      return prev.filter((it) => it.key !== key)
    })
    setError(undefined)
  }

  function clear() {
    for (const url of urlsRef.current) revokeUrl(url)
    urlsRef.current.clear()
    setItems([])
    setError(undefined)
  }

  async function uploadAll(): Promise<string[] | null> {
    if (items.length === 0) return []
    setUploading(true)
    setError(undefined)
    try {
      const uploaded = await Promise.all(items.map((item) => uploadImageFile(item.file, 'SUPPORT')))
      return uploaded.map((file) => file.id)
    } catch (err) {
      setError(problemMessage(err))
      return null
    } finally {
      setUploading(false)
    }
  }

  return { items, error, setError, uploading, addFiles, removeFile, clear, uploadAll }
}
