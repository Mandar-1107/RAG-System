"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, XCircle, ExternalLink, Copy, Terminal } from "lucide-react"

export function SetupGuide() {
  const [showGuide, setShowGuide] = useState(false)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const setupSteps = [
    {
      title: "Clone the Backend Repository",
      description: "Get the FastAPI backend code",
      command: "git clone <your-repo-url> rag-backend && cd rag-backend",
    },
    {
      title: "Install Python Dependencies",
      description: "Install required packages",
      command: "pip install -r requirements.txt",
    },
    {
      title: "Configure Environment",
      description: "Set up your API keys and database",
      command: "cp .env.example .env && nano .env",
    },
    {
      title: "Start the Backend Server",
      description: "Run the FastAPI server",
      command: "python main.py",
    },
  ]

  if (!showGuide) {
    return (
      <Alert>
        <XCircle className="h-4 w-4" />
        <AlertDescription className="flex items-center justify-between">
          <span>Backend service is not running. Need help setting it up?</span>
          <Button variant="outline" size="sm" onClick={() => setShowGuide(true)}>
            Show Setup Guide
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Terminal className="w-5 h-5" />
          Backend Setup Guide
        </CardTitle>
        <CardDescription>Follow these steps to set up the FastAPI backend server</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {setupSteps.map((step, index) => (
          <div key={index} className="border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline">{index + 1}</Badge>
              <h3 className="font-semibold">{step.title}</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-3">{step.description}</p>
            <div className="bg-muted rounded-md p-3 font-mono text-sm flex items-center justify-between">
              <code>{step.command}</code>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(step.command)}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ))}

        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            Once the backend is running on <code>http://localhost:8000</code>, refresh this page and the connection
            status should show as "Connected".
          </AlertDescription>
        </Alert>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowGuide(false)}>
            Hide Guide
          </Button>
          <Button asChild>
            <a href="http://localhost:8000/docs" target="_blank" rel="noopener noreferrer">
              Open API Docs <ExternalLink className="w-4 h-4 ml-1" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
