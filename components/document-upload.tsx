"use client"

import { useState, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Upload, FileText, X, CheckCircle, AlertCircle } from "lucide-react"
import { useDropzone } from "react-dropzone"

interface UploadedFile {
  id: string
  name: string
  size: number
  status: "uploading" | "processing" | "completed" | "error"
  progress: number
  message?: string
}

interface DocumentUploadProps {
  onUploadComplete: () => void
}

export function DocumentUpload({ onUploadComplete }: DocumentUploadProps) {
  const [files, setFiles] = useState<UploadedFile[]>([])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      status: "uploading" as const,
      progress: 0,
    }))

    setFiles((prev) => [...prev, ...newFiles])

    newFiles.forEach((file) => {
      uploadFile(file.id, acceptedFiles.find((f) => f.name === file.name)!)
    })
  }, [])

  const uploadFile = async (fileId: string, file: File) => {
    setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, status: "uploading", progress: 0 } : f)))

    const formData = new FormData()
    formData.append("files", file)
    // You can add collection_name here if needed, e.g., formData.append("collection_name", "my_collection")

    try {
      // Simulate upload progress (frontend only)
      for (let p = 10; p <= 90; p += 10) {
        setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, progress: p } : f)))
        await new Promise((resolve) => setTimeout(resolve, 100))
      }

      const response = await fetch("http://localhost:8000/api/documents/upload", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (response.ok && data.files && data.files.length > 0) {
        const uploadedFileInfo = data.files[0] // Assuming single file upload for simplicity
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  status: uploadedFileInfo.status === "completed" ? "completed" : "error",
                  progress: 100,
                  message: uploadedFileInfo.message,
                }
              : f,
          ),
        )
        if (uploadedFileInfo.status === "completed") {
          onUploadComplete() // Trigger refresh of knowledge base stats
        }
      } else {
        throw new Error(data.message || "Upload failed")
      }
    } catch (error: any) {
      console.error("Upload error:", error)
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId
            ? {
                ...f,
                status: "error",
                progress: 100,
                message: error.message || "An unexpected error occurred during upload.",
              }
            : f,
        ),
      )
    }
  }

  const removeFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId))
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "text/plain": [".txt"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    multiple: true,
  })

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload Documents</CardTitle>
          <CardDescription>Upload PDF, TXT, DOC, or DOCX files to add them to your knowledge base</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive
                ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                : "border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500"
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            {isDragActive ? (
              <p className="text-blue-600 dark:text-blue-400">Drop the files here...</p>
            ) : (
              <div>
                <p className="text-slate-600 dark:text-slate-400 mb-2">
                  Drag & drop files here, or click to select files
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-500">Supports PDF, TXT, DOC, DOCX files</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {files.map((file) => (
                <div key={file.id} className="flex items-center gap-4 p-4 border rounded-lg">
                  <FileText className="w-8 h-8 text-slate-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            file.status === "completed"
                              ? "default"
                              : file.status === "error"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {file.status === "uploading" && "Uploading"}
                          {file.status === "processing" && "Processing"}
                          {file.status === "completed" && "Completed"}
                          {file.status === "error" && "Error"}
                        </Badge>
                        <Button variant="ghost" size="sm" onClick={() => removeFile(file.id)}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>{formatFileSize(file.size)}</span>
                      {file.status === "completed" && <CheckCircle className="w-4 h-4 text-green-500" />}
                      {file.status === "error" && <AlertCircle className="w-4 h-4 text-red-500" />}
                    </div>
                    {(file.status === "uploading" || file.status === "processing") && (
                      <Progress value={file.progress} className="mt-2" />
                    )}
                    {file.status === "error" && file.message && (
                      <p className="text-xs text-red-500 mt-1">{file.message}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
