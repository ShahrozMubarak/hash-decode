/** User-confirmed public contact details. No private account or delivery settings. */
export const PUBLIC_CONTACT_PHONES = [
  { name: "Shahroz", role: "primary", display: "03001237124", e164: "+923001237124" },
  { name: "Fawad", role: "secondary", display: "+92 327 1909909", e164: "+923271909909" },
] as const;
export const PUBLIC_WHATSAPP_PHONE = PUBLIC_CONTACT_PHONES[0];
export const telHref = (e164: string) => `tel:${e164}`;
export const whatsappHref = (e164: string) => `https://wa.me/${e164.slice(1)}`;
