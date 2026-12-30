// Detect-only security instrumentation.
//
// Emits a structured line to the Worker log stream. Cloudflare's filesystem is read-only,
// so there is no file sink: ship these via Logpush / a log drain and feed them to the
// detector (the SCARECROW engine). Emitting an event never blocks or fails a request.
export function logSecurityEvent(
  actor: string,
  event: string,
  extra?: Record<string, unknown>
): void {
  try {
    console.log(
      'SECURITY_EVENT ' +
        JSON.stringify({ ts: new Date().toISOString(), actor, event, ...extra })
    );
  } catch {
    // logging must never break the request path
  }
}
