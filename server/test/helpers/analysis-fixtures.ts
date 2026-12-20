import { AnalysisOutput } from "../../src/analysis/analysis.schema";

export const sources = {
  jobText: 'We need NestJS and Redis experience',
  cvText: 'Built APIs with NestJS',
};
export const validOutput: AnalysisOutput = {
    requirements: [
        { text: 'NestJS', importance: 'must', jobQuote: 'NestJS', status: 'present', cvQuote: 'Built APIs with NestJS' },
    ],
    suggestions: [
        { section: 'skills', kind: 'rephrase', change: 'Mention NestJS first', reason: 'The job asks for it', requirement: 'NestJS', cvQuote: 'Built APIs with NestJS' },
    ],
};