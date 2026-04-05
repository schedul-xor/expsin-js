interface ESDelimiter {
    t: number;
    y: number;
}
export declare class ExpSin {
    private inputOmega;
    private inputROmega;
    private inputGamma;
    private m;
    private k;
    private b;
    private initialY;
    private expSinDelimiters;
    private expSinCoeffs;
    constructor(m: number, k: number, b: number, initialY: number);
    __delimiter2t(xt: ESDelimiter): number;
    /**
    @param a Array
    @param t target value
    @param f key function
     */
    __delimiterIndex(a: ESDelimiter[], t: number, f: (x: ESDelimiter) => number): number;
    /**
    @param m Mass
    @param b Propotional constant of resistance
    @param k Spring constant
    @param y0 Initial position
    @param v0 Initial velocity
     */
    __generateExpSinCoeffs(y0: number, v0: number): number[];
    outValuesAtT(t: number): number[] | null;
}
export {};
//# sourceMappingURL=ExpSin.d.ts.map