export interface Calibrator {
  id: string;
  name: string;
  concentration: number;
  od1: number;
  od2: number;
  od620_1?: number;
  od620_2?: number;
}

export interface CurveParams {
  A: number; // Upper/Lower asymptote (min OD at zero concentration)
  B: number; // Hill slope
  C: number; // Inflection point (IC50 / EC50)
  D: number; // Lower/Upper asymptote (max OD at infinite concentration)
  r2: number; // Coefficient of determination R²
}

export interface CalculatorEngine {
  fit(calibrators: Calibrator[]): CurveParams;
  calculate(od: number, params: CurveParams, dilution: number): number;
}

export interface SampleResult {
  id: string;
  name: string;
  od1: number;
  od2: number;
  od620_1?: number;
  od620_2?: number;
  meanOD: number;
  dilution: number;
  concentration: number;
  status: 'ok' | 'below_limit' | 'above_limit';
  message: string;
}
