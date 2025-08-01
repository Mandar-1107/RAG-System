export async function POST(request: Request) {
  try {
    const { message, conversation_id } = await request.json()

    // Check if FASTAPI_URL is configured
    const fastApiUrl = process.env.FASTAPI_URL || "http://localhost:8000"

    console.log(`Attempting to connect to FastAPI at: ${fastApiUrl}`)

    // Add timeout to prevent hanging
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout

    // This connects to your FastAPI backend
    const response = await fetch(`${fastApiUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        conversation_id: conversation_id || "default",
      }),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    // Check if response is ok
    if (!response.ok) {
      const errorText = await response.text()
      console.log(`FastAPI error (${response.status}):`, errorText)

      // Return a helpful fallback response
      return Response.json({
        response: `I'm currently unable to connect to the backend service. The server responded with status ${response.status}. Please make sure the FastAPI server is running on ${fastApiUrl}`,
        sources: [],
        error: `Backend service error (${response.status})`,
      })
    }

    // Check if response is JSON
    const contentType = response.headers.get("content-type")
    if (!contentType || !contentType.includes("application/json")) {
      const responseText = await response.text()
      console.log("Non-JSON response received:", responseText.substring(0, 200))
      return Response.json({
        response: "I received an unexpected response format from the backend. Please check the server configuration.",
        sources: [],
        error: "Invalid response format",
      })
    }

    const data = await response.json()

    return Response.json({
      response: data.response || "I'm sorry, I couldn't generate a response.",
      sources: data.sources || [],
    })
  } catch (error) {
    console.log("Chat API error:", error)

    // Provide specific error messages based on error type
    let errorMessage = "I'm experiencing technical difficulties. Please try again in a moment."
    let errorType = "unknown"

    if (error instanceof Error) {
      if (error.name === "AbortError") {
        errorMessage = "The request timed out. The backend service might be slow or unavailable."
        errorType = "timeout"
      } else if (error.message.includes("fetch") || error.message.includes("Failed to fetch")) {
        errorMessage = `I'm unable to connect to the backend service at ${process.env.FASTAPI_URL || "http://localhost:8000"}. Please ensure the FastAPI server is running.`
        errorType = "connection"
      } else if (error.message.includes("JSON")) {
        errorMessage = "I received an invalid response from the backend service."
        errorType = "parsing"
      }
    }

    return Response.json({
      response: errorMessage,
      sources: [],
      error: errorType,
    })
  }
}
