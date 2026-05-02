function normalizeBaseUrl(value: string | undefined) {
  if (!value) {
    return "";
  }

  const trimmed = value.trim().replace(/\/+$/, "");

  if (!trimmed) {
    return "";
  }

  if (/^https?:\/\//.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

export function getAppBaseUrl() {
  return normalizeBaseUrl(process.env.APP_BASE_URL);
}
