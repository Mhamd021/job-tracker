import { quoteAppearsIn } from "../src/analysis/quote-check";

describe('quote check tests', () => {
    it('test quote appears in function', () => {
        
const accepted = quoteAppearsIn('built apis', 'Built APIs with NestJS'); 
expect(accepted).toBe(true);
const rejected = quoteAppearsIn('built a rocket', 'Built APIs with NestJS');
expect(rejected).toBe(false);
    });
});