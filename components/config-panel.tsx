"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Save, RefreshCw } from "lucide-react"

export function ConfigPanel() {
  const [config, setConfig] = useState({
    model: "gemini-2.0-flash-exp",
    temperature: [0.7],
    maxTokens: 1000,
    chunkSize: 500,
    chunkOverlap: 100,
    searchResults: 5,
    enableReranking: true,
    apiKey: "••••••••••••••••",
  })

  const handleSave = () => {
    // Save configuration to backend
    console.log("Saving configuration:", config)
  }

  const handleReset = () => {
    // Reset to default values
    setConfig({
      model: "gemini-2.0-flash-exp",
      temperature: [0.7],
      maxTokens: 1000,
      chunkSize: 500,
      chunkOverlap: 100,
      searchResults: 5,
      enableReranking: true,
      apiKey: "••••••••••••••••",
    })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Language Model Settings</CardTitle>
          <CardDescription>Configure the language model parameters for response generation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Select value={config.model} onValueChange={(value) => setConfig((prev) => ({ ...prev, model: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gemini-2.0-flash-exp">Gemini 2.0 Flash (Experimental)</SelectItem>
                  <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro</SelectItem>
                  <SelectItem value="gemini-1.5-flash">Gemini 1.5 Flash</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="max-tokens">Max Tokens</Label>
              <Input
                id="max-tokens"
                type="number"
                value={config.maxTokens}
                onChange={(e) => setConfig((prev) => ({ ...prev, maxTokens: Number.parseInt(e.target.value) }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Temperature: {config.temperature[0]}</Label>
            <Slider
              value={config.temperature}
              onValueChange={(value) => setConfig((prev) => ({ ...prev, temperature: value }))}
              max={2}
              min={0}
              step={0.1}
              className="w-full"
            />
            <p className="text-sm text-slate-500">
              Controls randomness in responses. Lower values are more focused, higher values are more creative.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="api-key">Google API Key</Label>
            <Input
              id="api-key"
              type="password"
              value={config.apiKey}
              onChange={(e) => setConfig((prev) => ({ ...prev, apiKey: e.target.value }))}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Document Processing</CardTitle>
          <CardDescription>Configure how documents are processed and chunked for embedding</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="chunk-size">Chunk Size</Label>
              <Input
                id="chunk-size"
                type="number"
                value={config.chunkSize}
                onChange={(e) => setConfig((prev) => ({ ...prev, chunkSize: Number.parseInt(e.target.value) }))}
              />
              <p className="text-sm text-slate-500">Number of characters per text chunk</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="chunk-overlap">Chunk Overlap</Label>
              <Input
                id="chunk-overlap"
                type="number"
                value={config.chunkOverlap}
                onChange={(e) => setConfig((prev) => ({ ...prev, chunkOverlap: Number.parseInt(e.target.value) }))}
              />
              <p className="text-sm text-slate-500">Number of overlapping characters between chunks</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Retrieval Settings</CardTitle>
          <CardDescription>Configure how relevant documents are retrieved and ranked</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="search-results">Number of Search Results</Label>
            <Input
              id="search-results"
              type="number"
              value={config.searchResults}
              onChange={(e) => setConfig((prev) => ({ ...prev, searchResults: Number.parseInt(e.target.value) }))}
            />
            <p className="text-sm text-slate-500">Number of relevant documents to retrieve for each query</p>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="reranking">Enable Reranking</Label>
              <p className="text-sm text-slate-500">Improve result relevance with additional ranking</p>
            </div>
            <Switch
              id="reranking"
              checked={config.enableReranking}
              onCheckedChange={(checked) => setConfig((prev) => ({ ...prev, enableReranking: checked }))}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={handleReset}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Reset to Defaults
        </Button>
        <Button onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" />
          Save Configuration
        </Button>
      </div>
    </div>
  )
}
