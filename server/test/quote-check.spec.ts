import { quoteAppearsIn } from "../src/analysis/quote-check";

describe('quote check tests', () => {
  it('test quote appears in function', () => {

    const accepted = quoteAppearsIn('built apis', 'Built APIs with NestJS');
    expect(accepted).toBe(true);
    const rejected = quoteAppearsIn('built a rocket', 'Built APIs with NestJS');
    expect(rejected).toBe(false);
  });

  it('ignores differences in capital letters', () => {
    expect(quoteAppearsIn('BUILT APIS WITH NESTJS', 'Built APIs with NestJS')).toBe(true);
  });

  it('should clean extra spaces and line breaks', () => {
    expect(quoteAppearsIn('built   apis\nwith nestjs', 'Built APIs with NestJS')).toBe(true);
  });

  it('test:Curly apostrophe', () => {
    expect(quoteAppearsIn('I\u2019ve built apis', "I've built APIs")).toBe(true);
    expect(quoteAppearsIn("I've built apis", 'I\u2019ve built APIs')).toBe(true);
  });

  it('should accept Non-breaking space', () => {
    expect(quoteAppearsIn('built\u00A0apis', 'Built APIs with NestJS')).toBe(true);
  });

  it('rejects a quote that is not in the text', () => {
    expect(quoteAppearsIn('managed a team of ten', 'Built APIs with NestJS')).toBe(false);
  });

  it('Empty quote should be rejected', () => {
    expect(quoteAppearsIn('', 'Built APIs with NestJS')).toBe(false);
  });
  it('only spaces should be rejected', () => {
    expect(quoteAppearsIn('    ', 'Built APIs with NestJS')).toBe(false);
  });
  it('missing middle word should be rejected', () => {
    expect(quoteAppearsIn('built apis nestjs', 'Built APIs with NestJS')).toBe(false);
  });

  it('quote longer than source should be rejected', () => {
    expect(quoteAppearsIn('built apis with nestjs,redis and docker', 'Built APIs with NestJS')).toBe(false);
  });
  it('Exactly 3 chars should be accepted', () => {
    expect(quoteAppearsIn('sql', 'Uses SQL daily')).toBe(true); 
  });
  it('only 2 chars should be rejected', () => {
    expect(quoteAppearsIn('go', 'I use Go daily')).toBe(false);
  });

  it('should reject a quote that is not in the text', () => {
    expect(quoteAppearsIn('nest', 'Experience with NestJS')).toBe(false);
    expect(quoteAppearsIn('java', 'Experience with JavaScript')).toBe(false);
  });

  it('should accept a quote that is in the text followed by a period', () => {
    expect(quoteAppearsIn('nestjs', 'I use NestJS.')).toBe(true);
  });
   it(' A quote that is the entire source should be true', () => {
    expect(quoteAppearsIn('I use NestJS.', 'I use NestJS.')).toBe(true);
  });
  it('should keep searching after a match inside a longer word', () => {
    expect(quoteAppearsIn('java', 'javascript and java')).toBe(true);
  });

  it('rejects a match that starts inside a longer word', () => {
    expect(quoteAppearsIn('script', 'JavaScript developer')).toBe(false);
  });
 
});