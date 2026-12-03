export function loadLocalArrayBuffer(url: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("GET", url, true);
    request.responseType = "arraybuffer";
    request.onload = () => {
      if (request.status === 0 || request.status === 200) resolve(request.response);
      else reject(new Error(`Could not load ${url} (status ${request.status}).`));
    };
    request.onerror = () => reject(new Error(`Could not load ${url}.`));
    request.send();
  });
}

export async function loadLocalArrayBufferWithRetry(
  url: string,
  attempts = 4,
  delayMs = 150,
): Promise<ArrayBuffer> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await loadLocalArrayBuffer(url);
    } catch (error) {
      lastError = error;
      if (attempt < attempts - 1) {
        await new Promise((resolve) => window.setTimeout(resolve, delayMs * 2 ** attempt));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Could not load ${url}.`);
}
