const unavailable = "API blog tidak tersedia. Untuk lokal, buka situs melalui npm run dev atau npm run preview. Di produksi, arahkan /api/ ke server Nayora.";

export async function request(path, method = "GET", body) {
  const binary = body instanceof Blob;
  const response = await fetch(path, {
    method,
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": binary ? body.type : "application/json" }),
    },
    body: binary || body === undefined ? body : JSON.stringify(body),
  }).catch(() => {
    throw new Error(unavailable);
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (response.redirected || contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new Error(unavailable);
  }

  const value = await response.json().catch(() => {
    throw new Error("Respons JSON dari API blog tidak valid. Silakan coba lagi.");
  });
  if (!response.ok) {
    const message = typeof value?.error === "string" ? value.error : "Permintaan ke API blog gagal.";
    throw Object.assign(new Error(message), { status: response.status });
  }
  return value;
}
