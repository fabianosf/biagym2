import type { AxiosError } from 'axios';

function formatResponseBody(data: unknown): string {
  if (data == null) return '';
  if (typeof data === 'string') return data.slice(0, 800);
  if (typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === 'string') return record.detail;
    if (Array.isArray(record.non_field_errors) && record.non_field_errors[0]) {
      return String(record.non_field_errors[0]);
    }
    const flat = Object.values(record as Record<string, string[]>)
      .flat()
      .filter(Boolean)
      .join(' ');
    if (flat) return flat.slice(0, 800);
    try {
      return JSON.stringify(data).slice(0, 800);
    } catch {
      return String(data);
    }
  }
  return String(data);
}

export function getApiErrorMessage(err: unknown, fallback = 'Erro inesperado. Tente novamente.'): string {
  const axiosErr = err as AxiosError<{ detail?: string; non_field_errors?: string[] }>;
  const status = axiosErr.response?.status;
  const body = formatResponseBody(axiosErr.response?.data);

  if (body) {
    return status != null ? `[${status}] ${body}` : body;
  }

  if (axiosErr.message && !/^Request failed with status code \d+$/.test(axiosErr.message)) {
    return axiosErr.message;
  }

  return status != null ? `[${status}] ${fallback}` : fallback;
}
