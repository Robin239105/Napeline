/** The site's public address. Vercel provides it, custom domain included. */
export const siteUrl = () => {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : "http://localhost:3000";
};
