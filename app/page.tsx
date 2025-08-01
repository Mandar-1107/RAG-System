"use client"

import { useState } from "react"
import { ChatInterface } from "@/components/chat-interface"
import { DocumentUpload } from "@/components/document-upload"
import { SystemStatus } from "@/components/system-status"
import { ConfigPanel } from "@/components/config-panel"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Brain, MessageSquare, Upload, Settings, Database } from "lucide-react"
import { BackendStatus } from "@/components/backend-status"
import { KnowledgeBaseStatsCard } from "@/components/knowledge-base-stats-card" // Import the new component

export default function RAGSystemDashboard() {
  const [activeTab, setActiveTab] = useState("chat")
  const [systemStatus, setSystemStatus] = useState({
    vectorStore: "connected",
    embeddings: "active",
    llm: "ready",
  })
  const [knowledgeBaseRefreshKey, setKnowledgeBaseRefreshKey] = useState(0) // State to trigger refresh

  const handleUploadComplete = () => {
    setSystemStatus((prev) => ({ ...prev, vectorStore: "updating" }))
    setKnowledgeBaseRefreshKey((prev) => prev + 1) // Increment to trigger refresh
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">RAG Assistant</h1>
          </div>
          <p className="text-slate-600 dark:text-slate-400">
            Intelligent Q&A system powered by Retrieval-Augmented Generation
          </p>
          <div className="mt-4">
            <BackendStatus />
          </div>
        </div>

        {/* System Status Bar */}
        <SystemStatus status={systemStatus} />

        {/* Main Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-fit">
            <TabsTrigger value="chat" className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Chat
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Documents
            </TabsTrigger>
            <TabsTrigger value="knowledge" className="flex items-center gap-2">
              <Database className="w-4 h-4" />
              Knowledge Base
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="space-y-6">
            <ChatInterface />
          </TabsContent>

          <TabsContent value="upload" className="space-y-6">
            <DocumentUpload onUploadComplete={handleUploadComplete} />
          </TabsContent>

          <TabsContent value="knowledge" className="space-y-6">
            {/* Use the new KnowledgeBaseStatsCard here */}
            <KnowledgeBaseStatsCard refreshTrigger={knowledgeBaseRefreshKey} />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <ConfigPanel />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
