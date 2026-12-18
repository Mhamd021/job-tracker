import { AnalysisOutput } from "../src/analysis/analysis.schema";
import { findUnverifiedQuotes } from "../src/analysis/verify-quotes";


const sources = {
  jobText: 'We need NestJS and Redis experience',
  cvText: 'Built APIs with NestJS',
};
const validOutput: AnalysisOutput = {
    requirements: [
        { text: 'NestJS', importance: 'must', jobQuote: 'NestJS', status: 'present', cvQuote: 'Built APIs with NestJS' },
    ],
    suggestions: [
        { section: 'skills', kind: 'rephrase', change: 'Mention NestJS first', reason: 'The job asks for it', requirement: 'NestJS', cvQuote: 'Built APIs with NestJS' },
    ],
};

describe('verify quotes tests', () => {
    it('everything real=> empty list', () => {
        expect(findUnverifiedQuotes(validOutput,sources)).toEqual([]);
    });

    it('an invented quote in jobQuote => list with one problem', () => {
        const output = 
        {
            ...validOutput,
            requirements: [{ ...validOutput.requirements[0], jobQuote: 'invented quote' }],
        }
        expect(findUnverifiedQuotes(output, sources)).toEqual([
            { path: ['requirements', 0, 'jobQuote'], message: 'Quote not found in job description' },
        ]);
    });

    it('an invented quote in cvQuote => list with one problem', () => {
        const output = 
        {
            ...validOutput,
            requirements: [{ ...validOutput.requirements[0], cvQuote: 'invented quote' }],
        }
        expect(findUnverifiedQuotes(output, sources)).toEqual([
            { path: ['requirements', 0, 'cvQuote'], message: 'cvQuote must appear in the cv' },
        ]);
    });
    
    it('reports an invented quote in a suggestion', () => {
        const output = {
            ...validOutput,
            suggestions: [{ ...validOutput.suggestions[0], cvQuote: 'invented quote' }],
        };
        expect(findUnverifiedQuotes(output, sources)).toEqual([
            { path: ['suggestions', 0, 'cvQuote'], message: 'cvQuote must appear in the cv' },
        ]);
    });

    it('does not accept a cvQuote that exists only in the job text', () => {
        
        const output = {
            ...validOutput,
            requirements: [{
                ...validOutput.requirements[0],
                jobQuote: 'Redis experience',
                cvQuote: 'Redis experience',
            }],
        };

        expect(findUnverifiedQuotes(output, sources)).toEqual([
            { path: ['requirements', 0, 'cvQuote'], message: 'cvQuote must appear in the cv' },
        ]);
    });

    it('a missing requirement with a null cvQuote and no suggestions has no problems', () => {
        const output = {
            ...validOutput,
            requirements: [{
                ...validOutput.requirements[0],
                status: 'missing' as const,
                cvQuote: null,
            }],
            suggestions: [],
        };

        expect(findUnverifiedQuotes(output, sources)).toEqual([]);
    });

    it('a missing requirement with an add_if_true suggestion and null cvQuote has no problems', () => {
        const output = {
            ...validOutput,
            requirements: [{
                ...validOutput.requirements[0],
                status: 'missing' as const,
                cvQuote: null,
            }],
            suggestions: [{
                ...validOutput.suggestions[0],
                kind: 'add_if_true' as const,
                cvQuote: null,
            }],
        };

        expect(findUnverifiedQuotes(output, sources)).toEqual([]);
    });

    it('reports invented jobQuote and suggestion cvQuote problems in loop order', () => {
        const output = {
            ...validOutput,
            requirements: [{
                ...validOutput.requirements[0],
                jobQuote: 'invented job quote',
            }],
            suggestions: [{
                ...validOutput.suggestions[0],
                cvQuote: 'invented suggestion cv quote',
            }],
        };

        expect(findUnverifiedQuotes(output, sources)).toEqual([
            { path: ['requirements', 0, 'jobQuote'], message: 'Quote not found in job description' },
            { path: ['suggestions', 0, 'cvQuote'], message: 'cvQuote must appear in the cv' },
        ]);
    });

});