"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Database, Zap, Brain, CheckCircle, AlertCircle, Clock } from "lucide-react"

interface SystemStatusProps {
  status: {
    vectorStore: string
    embeddings: string
    llm: string
  }
}

export function SystemStatus({ status }: SystemStatusProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "connected":
      case "active":
      case "ready":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "updating":
      case "processing":
        return <Clock className="w-4 h-4 text-yellow-500" />
      default:
        return <AlertCircle className="w-4 h-4 text-red-500" />
    }
  }

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" => {
    switch (status) {
      case "connected":
      case "active":
      case "ready":
        return "default"
      case "updating":
      case "processing":
        return "secondary"
      default:
        return "destructive"
    }
  }

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">System Status</h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-600 dark:text-slate-400">Vector Store</span>
              {getStatusIcon(status.vectorStore)}
              <Badge variant={getStatusVariant(status.vectorStore)} className="text-xs">
                {status.vectorStore}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-600 dark:text-slate-400">Embeddings</span>
              {getStatusIcon(status.embeddings)}
              <Badge variant={getStatusVariant(status.embeddings)} className="text-xs">
                {status.embeddings}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-600 dark:text-slate-400">LLM</span>
              {getStatusIcon(status.llm)}
              <Badge variant={getStatusVariant(status.llm)} className="text-xs">
                {status.llm}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
