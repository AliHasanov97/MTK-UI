/**
 * JSON-LD bloku. `JSON.stringify` nəticəsindəki `<` simvolu `\u003c`-yə çevrilir —
 * məzmunda `</script>` olsa belə teq vaxtından əvvəl bağlanmır.
 *
 *   <JsonLd data={faqSchema(faqs)} />
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
