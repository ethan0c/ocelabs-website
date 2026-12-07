/**
 * Structured data for search engines and AI, as Next recommends: a JSON-LD
 * script in the page (node_modules/next/dist/docs/01-app/02-guides/json-ld.md).
 * `<` is escaped so no string in it can close the script early.
 */
export default function JsonLd({ graph }: { graph: object[] }) {
  const data = { '@context': 'https://schema.org', '@graph': graph };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
  );
}
