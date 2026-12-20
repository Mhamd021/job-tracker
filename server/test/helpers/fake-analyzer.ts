import { JobAnalyzer } from '../../src/analysis/analyzer';

export class FakeAnalyzer implements JobAnalyzer {
  private index = 0;

  constructor(private readonly items: Array<string | Error>) {}

  async analyze(): Promise<string> {
    const item = this.items[this.index++];
    if (item instanceof Error) throw item;
    return item ?? '';
  }
}
