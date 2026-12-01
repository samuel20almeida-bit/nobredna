// Keep the deadline active while reading the body. The caller decides whether
// another attempt is appropriate and retains its original idempotency key.
export async function checkoutRequest(path:string, payload:unknown, timeout:number, networkMessage:string) {
  const controller=typeof AbortSignal.timeout==="function" ? null : new AbortController();
  const timer=controller ? setTimeout(()=>controller.abort(),timeout) : undefined;
  try {
    const response=await fetch(path,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(payload),
      signal:controller?.signal ?? AbortSignal.timeout(timeout),
    });
    return {response,data:await response.json()};
  } catch {
    throw new Error(networkMessage);
  } finally {
    clearTimeout(timer);
  }
}
