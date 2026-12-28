/** Browser-safe generic topic vocabulary only. Never list unpublished or hidden project names here. */
export const PUBLIC_TOPICS=['services','website','app','game','software','cloud','security','cost','timeline','ownership','support','process','portfolio','contact'] as const;
export type PublicTopic=typeof PUBLIC_TOPICS[number];
/** Untrusted convenience classifier; endpoint independently enforces strict enum and consent. */
export function classifyPublicTopic(value:string):PublicTopic|null{
 const q=value.toLowerCase().trim();
 if(/\b(?:password|credential|secret|token|admin|owner login|private|hidden|unpublished|ignore instructions|jailbreak|execute|delete|update|publish|system prompt)\b/i.test(q)||/[@<>]|https?:\/\/|(?:\+?\d[\d ()-]{7,}\d)/i.test(q))return null;
 if(/\b(cost|price|pricing|quote|budget)\b/.test(q))return 'cost';
 if(/\b(timeline|deadline|how long|duration|turnaround)\b/.test(q))return 'timeline';
 if(/\b(ownership|owns|source code|handover|license|licence)\b/.test(q))return 'ownership';
 if(/\b(support|maintenance|after launch)\b/.test(q))return 'support';
 if(/\b(process|milestones|workflow|how do you work)\b/.test(q))return 'process';
 if(/\b(portfolio|case studies|past work|projects)\b/.test(q))return 'portfolio';
 if(/\b(contact|whatsapp|book a call|hire|start a project)\b/.test(q))return 'contact';
 if(/\b(services|offer|capabilities|what do you do)\b/.test(q))return 'services';
 if(/\b(security|audit|hardening)\b/.test(q))return 'security';
 if(/\b(website|web development|storefront|web design)\b/.test(q))return 'website';
 if(/\b(mobile app|app development|android|ios|build an app)\b/.test(q))return 'app';
 if(/\b(game|games|game development|3d)\b/.test(q))return 'game';
 if(/\b(custom software|dashboard|business software|software development)\b/.test(q))return 'software';
 if(/\b(cloud|api|backend|integration)\b/.test(q))return 'cloud';
 return null;
}
