import { JobAnalyzer } from '../../src/analysis/analyzer';

export class FakeAnalyzer implements JobAnalyzer {
  private index = 0;
  readonly calls: Array<{ cvText: string; jobText: string }> = [];

  constructor(private readonly items: Array<string | Error>) {}

  async analyze(input: { cvText: string; jobText: string }): Promise<string> {
    this.calls.push(input);
    const item = this.items[this.index++];
    if (item instanceof Error) throw item;
    return item ?? '';
  }
}
