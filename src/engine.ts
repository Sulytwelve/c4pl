import { levenbergMarquardt } from 'ml-levenberg-marquardt';
import { Calibrator, CurveParams, CalculatorEngine, SampleResult } from './types';

export class TS4PLEngine implements CalculatorEngine {
  public fit(calibrators: Calibrator[]): CurveParams {
    if (calibrators.length < 4) {
      throw new Error('至少需要 4 个标准品数据点才能拟合四参数逻辑曲线 (4PL)');
    }
    const x = calibrators.map((c) => c.concentration);
    const y = calibrators.map((c) => {
      const od1 = c.od1 - (c.od620_1 || 0);
      const od2 = c.od2 - (c.od620_2 || 0);
      return (od1 + od2) / 2;
    });

    // 4PL Model: y = D + (A - D) / (1 + (x / C)^B)
    // A: min OD at zero conc, B: slope, C: IC50, D: max OD at inf conc
    const fourPL = ([A, B, C, D]: number[]) => {
      return (val: number) => {
        if (val === 0) return A;
        return D + (A - D) / (1.0 + Math.pow(val / C, B));
      };
    };

    // Initial guesses and bounds
    const minOD = Math.min(...y);
    const maxOD = Math.max(...y);
    const maxConc = Math.max(...x);

    const initialValues = [minOD, 1.0, maxConc / 3, maxOD * 1.1];
    const minValues = [0.0, 0.1, 0.1, maxOD * 0.9];
    const maxValues = [minOD * 2 + 0.1, 15.0, maxConc * 10, maxOD * 5.0];

    // Stage 1: Unweighted OLS to globally locate parameter basin without local minima traps
    const olsResult = levenbergMarquardt({ x, y }, fourPL, {
      initialValues,
      minValues,
      maxValues,
      maxIterations: 1000,
      errorTolerance: 1e-9,
      damping: 1e-2,
    });

    // Stage 2: Clinical 1/y^2 relative error weighting (passing y as sigma) using Stage 1 warm start
    const weights = y.map((val) => Math.max(0.0001, Math.abs(val)));
    const result = levenbergMarquardt({ x, y }, fourPL, {
      initialValues: olsResult.parameterValues,
      minValues,
      maxValues,
      weights,
      maxIterations: 1000,
      errorTolerance: 1e-9,
      damping: 1e-2,
    });

    const [A, B, C, D] = result.parameterValues;

    // Calculate R² (unweighted coefficient of determination)
    const yMean = y.reduce((sum, val) => sum + val, 0) / y.length;
    let ssTot = 0;
    let ssRes = 0;
    const func = fourPL([A, B, C, D]);
    for (let i = 0; i < y.length; i++) {
      const pred = func(x[i]);
      ssTot += Math.pow(y[i] - yMean, 2);
      ssRes += Math.pow(y[i] - pred, 2);
    }
    const r2 = ssTot === 0 ? 1 : Math.max(0, Math.min(1.0, 1.0 - ssRes / ssTot));

    return { A, B, C, D, r2 };
  }

  public calculate(od: number, params: CurveParams, dilution = 1): number {
    const { A, B, C, D } = params;
    if (od <= A) return 0.0;
    if (od >= D) return Infinity;
    const ratio = (od - A) / (D - od);
    if (ratio <= 0) return 0.0;
    return C * Math.pow(ratio, 1.0 / B) * dilution;
  }

  public evaluateSample(
    id: string,
    name: string,
    od1: number,
    od2: number,
    od620_1: number,
    od620_2: number,
    dilution: number,
    params: CurveParams,
    maxCalibratorConc: number
  ): SampleResult {
    const corr1 = od1 - (od620_1 || 0);
    const corr2 = od2 - (od620_2 || 0);
    const meanOD = (corr1 + corr2) / 2;

    const conc = this.calculate(meanOD, params, dilution);

    let status: 'ok' | 'below_limit' | 'above_limit' = 'ok';
    let message = '正常';

    // Note: dilution factor is already included in standard calibrator concentrations for 1:51 pre-dilution.
    // When checking against max calibrator concentration or LOD, we check the un-diluted (or base) calculated conc,
    // or if the sample was manually diluted further (dilution > 1), we check if the reading OD exceeds D or if base conc exceeds maxCalibratorConc.
    const baseConc = conc / dilution;

    if (baseConc > maxCalibratorConc || meanOD >= params.D || !isFinite(conc)) {
      status = 'above_limit';
      message = '超出测量范围，请稀释后重测！';
    } else if (baseConc < 30.6) {
      status = 'below_limit';
      message = '低于定量限 (< 30.6 ng/mL)';
    }

    return {
      id,
      name,
      od1,
      od2,
      od620_1,
      od620_2,
      meanOD,
      dilution,
      concentration: conc,
      status,
      message,
    };
  }

  public convertSerumToPlasma(serumConc: number): number {
    // Passing-Bablok regression: [Plasma] = 1.028 * [Serum] + 5.171
    return 1.028 * serumConc + 5.171;
  }
}
