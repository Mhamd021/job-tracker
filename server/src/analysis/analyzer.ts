import { AnalysisOutput } from "./analysis.schema";

export interface JobAnalyzer {
    analyze(input: { cvText: string; jobText: string }): Promise<string>;
}

export type AnalysisFailure = 'provider_failed' | 'invalid_json' | 'invalid_shape' | 'unverified_quotes';

export type AnalysisResult =
    | { ok: true; value: { output: AnalysisOutput; score: number } }
    | { ok: false; reason: AnalysisFailure };

    