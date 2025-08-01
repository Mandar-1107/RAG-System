export async function GET() {
  try {
    // Check if FASTAPI_URL is configured
    const fastApiUrl = process.env.FASTAPI_URL || "http://localhost:8000"

    // Try to connect to FastAPI backend with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

    const response = await fetch(`${fastApiUrl}/health`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`Backend responded with status: ${response.status}`)
    }

    const data = await response.json()

    return Response.json({
      status: "healthy",
      backend: data,
      backend_url: fastApiUrl,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.log(
      "Backend health check failed (this is expected if backend is not running):",
      error instanceof Error ? error.message : "Unknown error",
    )

    // Return a "degraded" status instead of error when backend is not available
    return Response.json(
      {
        status: "degraded",
        message: "Backend service is not available",
        backend_url: process.env.FASTAPI_URL || "http://localhost:8000",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }, // Return 200 instead of 503 to avoid fetch errors
    )
  }
}
