/** Do not send or echo obvious personal information, secrets, URLs, identifiers or request payloads. */
export function containsSensitiveInput(input:string):boolean {
 return /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(input)
  || /(?:\+?\d[\d ()-]{7,}\d)/.test(input)
  || /\b(?:sk-[A-Za-z0-9_-]{12,}|AIza[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{12,}|eyJ[A-Za-z0-9_-]{12,}|[0-9a-f]{24,})\b/i.test(input)
  || /(?:https?:\/\/|mongodb(?:\+srv)?:\/\/|postgres(?:ql)?:\/\/|-----BEGIN|<[^>]+>|\b\/api\/|\b\/octo\b)/i.test(input);
}
