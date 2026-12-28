export type AssistantCitation = Readonly<{label:string;href:string}>;
export type AssistantAnswer = Readonly<{answer:string;sources:readonly AssistantCitation[];kind:'grounded'|'refusal'|'unavailable';mode?:'local'|'gemini'}>;
export const ASSISTANT_QUESTION_LIMIT=320;
export const ASSISTANT_LOG_NONE=true;
export const PUBLIC_GUIDE_QUESTIONS=['What services do you offer?','How much does a project cost?','Show me your portfolio','Can you audit my application?'] as const;
export const OWNER_GUIDE_QUESTIONS=['How many new inquiries?','Which posts need attention?','What is the concept visibility?','Where do I manage content?'] as const;
