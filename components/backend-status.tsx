"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, XCircle, Clock, Server, ExternalLink, RefreshCw } from "lucide-react"

interface BackendStatus {
  status: "healthy" | "degraded" | "checking"
  backend_url?: string
  message?: string
  timestamp?: string
}

export function BackendStatus() {
  const [status, setStatus] = useState<BackendStatus>({ status: "checking" })
  const [isRefreshing, setIsRefreshing] = useState(false)

  const checkStatus = async () => {
    try {
      setIsRefreshing(true)
      const response = await fetch("/api/health", {
        method: "GET",
        cache: "no-cache",
      })

      if (response.ok) {
        const data = await response.json()
        setStatus(data)
      } else {
        setStatus({
          status: "degraded",
          message: "Health check endpoint failed",
        })
      }
    } catch (error) {
      setStatus({
        status: "degraded",
        message: "Unable to check backend status",
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    checkStatus()

    // Check every 30 seconds
    const interval = setInterval(checkStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  const getStatusIcon = () => {
    switch (status.status) {
      case "healthy":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "degraded":
        return <XCircle className="w-4 h-4 text-red-500" />
      case "checking":
        return <Clock className="w-4 h-4 text-yellow-500 animate-spin" />
    }
  }

  const getStatusText = () => {
    switch (status.status) {
      case "healthy":
        return "Backend Connected"
      case "degraded":
        return "Backend Unavailable"
      case "checking":
        return "Checking Status..."
    }
  }

  const getStatusVariant = (): "default" | "secondary" | "destructive" => {
    switch (status.status) {
      case "healthy":
        return "default"
      case "degraded":
        return "destructive"
      case "checking":
        return "secondary"
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Server className="w-4 h-4" />
          Backend Service Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <Badge variant={getStatusVariant()} className="flex items-center gap-1">
            {getStatusIcon()}
            {getStatusText()}
          </Badge>
          <Button variant="ghost" size="sm" onClick={checkStatus} disabled={isRefreshing}>
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {status.backend_url && (
          <div className="text-xs text-muted-foreground">
            Endpoint: <code className="bg-muted px-1 rounded">{status.backend_url}</code>
          </div>
        )}

        {status.status === "degraded" && (
          <Alert>
            <XCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p>The backend service is not available. To start it:</p>
                <div className="bg-muted rounded p-2 font-mono text-xs">
                  <div>cd rag-backend</div>
                  <div>python main.py</div>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <a href="http://localhost:8000/docs" target="_blank" rel="noopener noreferrer">
                    Open API Docs <ExternalLink className="w-3 h-3 ml-1" />
                  </a>
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {status.timestamp && (
          <div className="text-xs text-muted-foreground">
            Last checked: {new Date(status.timestamp).toLocaleTimeString()}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
