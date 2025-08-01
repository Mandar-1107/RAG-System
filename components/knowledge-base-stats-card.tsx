"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface KnowledgeBaseStats {
  total_documents: number
  total_embeddings: number
  collections: number
  storage_used: string
}

interface KnowledgeBaseStatsCardProps {
  refreshTrigger: number // A prop that changes to trigger a refresh
}

export function KnowledgeBaseStatsCard({ refreshTrigger }: KnowledgeBaseStatsCardProps) {
  const [stats, setStats] = useState<KnowledgeBaseStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStats = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/knowledge-base/stats")
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data: KnowledgeBaseStats = await response.json()
      setStats(data)
    } catch (err) {
      console.error("Failed to fetch knowledge base stats:", err)
      setError("Failed to load knowledge base statistics.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats, refreshTrigger]) // Re-fetch when refreshTrigger changes

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Knowledge Base Overview</CardTitle>
          <CardDescription>Loading statistics...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-lg h-24"></div>
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-lg h-24"></div>
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-lg h-24"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Knowledge Base Overview</CardTitle>
          <CardDescription className="text-red-500">{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Please ensure the backend is running and configured correctly.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Knowledge Base Overview</CardTitle>
        <CardDescription>Manage your document collection and vector embeddings</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <h3 className="font-semibold text-blue-900 dark:text-blue-100">Documents</h3>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats?.total_documents ?? 0}</p>
          </div>
          <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
            <h3 className="font-semibold text-green-900 dark:text-green-100">Embeddings</h3>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats?.total_embeddings ?? 0}</p>
          </div>
          <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
            <h3 className="font-semibold text-purple-900 dark:text-purple-100">Collections</h3>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats?.collections ?? 0}</p>
          </div>
        </div>
        {stats?.storage_used && (
          <p className="text-sm text-muted-foreground mt-4">Total storage used: {stats.storage_used}</p>
        )}
      </CardContent>
    </Card>
  )
}
