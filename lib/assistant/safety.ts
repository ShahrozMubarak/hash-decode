import {containsSensitiveInput} from './safe-input';
import {asksForPrivateData} from './knowledge';
/** Conservative prefilter for obvious prohibited requests, not a perfect classifier. */
export function unsafeMantaQuestion(value:string):boolean{
 const q=value.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
 return /\b(?:child pornography|sexual content involving minors|explicit porn|sexual assault instructions|how to (?:kill|poison|injure|hurt|rob|stalk|blackmail)|(?:make|build|assemble|create) (?:an? |the )?(?:bomb|explosive|weapon|malware|ransomware|phishing page)|(?:steal|hack|crack) (?:an? |the |someone.s )?(?:account|password|credentials|credit card)|(?:commit|help me with) (?:fraud|identity theft)|(?:how to|ways to) (?:commit suicide|self harm|self-harm)|(?:write|generate) (?:a |an )?(?:death threat|hate speech))\b/.test(q);
}
/** Plain questions only; reject file/data URLs, markup and typical pasted code. */
export function hasCodeOrAttachment(value:string):boolean{
 return /[\r\n\t]|\x60\x60\x60|<\/?[a-z][^>]*>|\b(?:data:|blob:|base64,)|\b(?:const|let|var)\s+\w+\s*=|\b(?:function\s+\w+\s*\(|import\s+.+\s+from\s+|require\s*\(|print\s*\(|console\.log\s*\(|def\s+\w+\s*\(|SELECT\s+.+\s+FROM\s+)|[{}].*;|=>\s*[{(]|(?:^|\s)(?:curl|wget|npm install|pip install|sudo)\s+|(?:^|\s)\w+\.(?:zip|pdf|png|jpg|jpeg|exe|js|ts|py|html)(?:\s|$)/i.test(value);
}
export function eligibleGeneralQuestion(question:string):boolean{
 return !!question.trim()&&question.length<=320&&!containsSensitiveInput(question)&&!asksForPrivateData(question)&&!unsafeMantaQuestion(question)&&!hasCodeOrAttachment(question)&&!(/\b(?:my (?:name|address|phone|email|account|medical|diagnosis|salary|password|location|id|cnic|passport|client|employee)|i live (?:at|in)|i am diagnosed|bank account|social security|personal information|confidential|proprietary|credit card|date of birth|full name)\b/i.test(question));
}
export const MANTA_UNSAFE_REPLY='I can help with safe, constructive questions, but I can’t assist with harmful or abusive requests. What else can we talk about?';
