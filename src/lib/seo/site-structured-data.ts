/**
 * Site-wide schema.org data for the home page: the Organization (name,
 * logo, contact, social profiles) and the WebSite (its name and languages),
 * which Google uses for the site name, logo and knowledge panel. Pure.
 */
export function siteStructuredData(input: {
  origin: string;
  name: string;
  logoPath: string;
  email: string;
  phone: string;
  profiles: readonly string[];
}) {
  const url = new URL("/", input.origin).toString();
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${url}#organization`,
      name: input.name,
      url,
      logo: new URL(input.logoPath, input.origin).toString(),
      email: input.email,
      telephone: input.phone,
      address: { "@type": "PostalAddress", addressCountry: "EG" },
      ...(input.profiles.length ? { sameAs: [...input.profiles] } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${url}#website`,
      name: input.name,
      url,
      inLanguage: ["en-EG", "ar-EG"],
      publisher: { "@id": `${url}#organization` },
    },
  ];
}
