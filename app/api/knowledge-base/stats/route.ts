export async function GET() {
  try {
    const fastApiUrl = process.env.FASTAPI_URL || "http://localhost:8000"
    const backendStatsUrl = `${fastApiUrl}/api/knowledge-base/stats`

    console.log(`Attempting to fetch knowledge base stats from backend: ${backendStatsUrl}`)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

    const response = await fetch(backendStatsUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`Backend stats endpoint responded with status ${response.status}: ${errorText}`)
      return Response.json(
        {
          error: `Backend error: ${response.status}`,
          message: `Failed to fetch knowledge base stats from backend. Status: ${response.status}`,
          details: errorText.substring(0, 200), // Limit details to avoid large responses
        },
        { status: 200 }, // Return 200 to avoid frontend fetch errors, but indicate backend issue
      )
    }

    const data = await response.json()
    return Response.json(data)
  } catch (error) {
    console.error("Error fetching knowledge base stats:", error)

    let errorMessage = "An unknown error occurred while fetching knowledge base stats."
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        errorMessage = "Request to backend timed out while fetching knowledge base stats."
      } else if (error.message.includes("fetch") || error.message.includes("Failed to fetch")) {
        errorMessage = `Could not connect to the backend service at ${process.env.FASTAPI_URL || "http://localhost:8000"}. Please ensure it is running.`
      } else if (error.message.includes("JSON")) {
        errorMessage = "Received invalid JSON response from backend while fetching knowledge base stats."
      }
    }

    return Response.json(
      {
        error: "Frontend API route error",
        message: errorMessage,
      },
      { status: 200 }, // Return 200 to avoid frontend fetch errors
    )
  }
}
