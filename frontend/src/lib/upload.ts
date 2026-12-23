import { ApiError } from "./api";

/** Загружает файл в админский загрузчик (/api/v1/admin/uploads) и возвращает его URL. */
export async function uploadFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch("/api/v1/admin/uploads", {
    method: "POST",
    credentials: "include",
    body: form,
  });
  if (!response.ok) {
    let message = `Ошибка загрузки ${response.status}`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore
    }
    throw new ApiError(response.status, message);
  }
  const data = (await response.json()) as { url: string };
  return data.url;
}
