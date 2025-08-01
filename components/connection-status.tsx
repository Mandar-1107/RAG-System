"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, Clock } from "lucide-react"

export function ConnectionStatus() {
  const [status, setStatus] = useState<"checking" | "connected" | "disconnected">("checking")
  const [lastCheck, setLastCheck] = useState<Date>(new Date())

  const checkConnection = async () => {
    try {
      setStatus("checking")
      const response = await fetch("/api/health", {
        method: "GET",
        cache: "no-cache",
      })

      // Always expect a 200 response now
      if (response.ok) {
        const data = await response.json()

        // Check the actual status in the response body
        if (data.status === "healthy") {
          setStatus("connected")
        } else {
          setStatus("disconnected")
        }
      } else {
        setStatus("disconnected")
      }
    } catch (error) {
      console.log("Connection check failed:", error)
      setStatus("disconnected")
    }
    setLastCheck(new Date())
  }

  useEffect(() => {
    checkConnection()

    // Check connection every 30 seconds
    const interval = setInterval(checkConnection, 30000)

    return () => clearInterval(interval)
  }, [])

  const getStatusIcon = () => {
    switch (status) {
      case "connected":
        return <CheckCircle className="w-3 h-3 text-green-500" />
      case "disconnected":
        return <XCircle className="w-3 h-3 text-red-500" />
      case "checking":
        return <Clock className="w-3 h-3 text-yellow-500 animate-spin" />
    }
  }

  const getStatusText = () => {
    switch (status) {
      case "connected":
        return "Backend Connected"
      case "disconnected":
        return "Backend Disconnected"
      case "checking":
        return "Checking Connection..."
    }
  }

  const getStatusVariant = (): "default" | "secondary" | "destructive" => {
    switch (status) {
      case "connected":
        return "default"
      case "disconnected":
        return "destructive"
      case "checking":
        return "secondary"
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant={getStatusVariant()} className="flex items-center gap-1">
        {getStatusIcon()}
        {getStatusText()}
      </Badge>
      <span className="text-xs text-muted-foreground">Last check: {lastCheck.toLocaleTimeString()}</span>
    </div>
  )
}
