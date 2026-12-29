/** Endereço público. A Vercel informa o de produção; fora dela, é esta máquina. */
export function siteUrl(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : "http://localhost:3000";
}
