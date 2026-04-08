interface ESDelimiter {
  t: number;
  y: number;
};
interface ESCoeff {
  A: number;
  omega: number;
}
export interface OutValuesAtT {
  y:number;
  v:number;
  a:number;
  amp:number;
}

export class ExpSin{
  private __inputOmega:number;
  private __inputROmega:number;
  private __inputGamma:number;

  private m:number;
  private k:number;
  private b:number;

  private __initialY:number;
  private __expSinDelimiters: ESDelimiter[]; // Example: [[t0,y0],[t1,y1]] => 2 segments, [t0,t1) and [t1,\infty]
  private __expSinCoeffs: ESCoeff[]; // [A,\omega] // f(t) = x0 + A exp(-\gamma t) cos(\omega t + t_0)

  constructor(){
    this.m = 0;
    this.k = 0;
    this.b = 0;

    this.__inputOmega = 0;
    this.__inputROmega = 0;
    this.__inputGamma = 0;
    
    this.__initialY = 0;
    this.__expSinDelimiters = [];
    this.__expSinCoeffs = [];
  }

  generateOmegaGamma(m:number,k:number,b:number,initialY:number){
    this.m = m;
    this.k = k;
    this.b = b;
    this.__initialY = initialY;
    this.__expSinDelimiters = [];
    this.__expSinCoeffs = [];
    
    const gmm = b/(2*m);
    const omega0 = Math.sqrt(k/m);
    const romega = gmm/omega0; // Ratio of damping rate to angular frequency
    this.__inputROmega = romega;
    let omega;
    if(romega < 1){
      omega = omega0*Math.sqrt(1-romega*romega); 
    }else if(romega > 1){
      omega = omega0*Math.sqrt(romega*romega-1);
    }else{
      omega = 0;
    }
    this.__inputOmega = omega;
    this.__inputGamma = gmm;
  }
  
  __delimiter2t(xt:ESDelimiter):number{
    return xt.t;
  }
  
  /**
  @param a Array
  @param t target value
  @param f key function
   */
  __delimiterIndex(a:ESDelimiter[],t:number,f:(x:ESDelimiter)=>number){
    let low = 0;
    let high = a.length-1;
    while(low <= high){
      const mid = (low+high) >>> 1;
      const amid:ESDelimiter|undefined = a[mid];
      if(amid === undefined){return -1;}
      const midT = f(amid);
      if(midT < t){
	low = mid+1;
      }else if(midT > t){
	high = mid-1;
      }else{
	return mid;
      }
    }
    return -(low+1);
  }

  // https://w3e.kanazawa-it.ac.jp/math/physics/simulation/material/damped_harmonic_motion/damped_harmonic_motion.html
  /**
  @param m Mass
  @param b Propotional constant of resistance
  @param k Spring constant
  @param y0 Initial position
  @param v0 Initial velocity
   */
  __generateExpSinCoeffs(y0:number,v0:number):ESCoeff{
    let c1,c2; // Characteristic time
    const romega = this.__inputROmega;
    let omega = this.__inputOmega;
    const gmm = this.__inputGamma;
    if(romega < 1){
      const w1 = (y0*gmm+v0)/omega;
      c1 = Math.sqrt(y0*y0+w1*w1);
      c2 = Math.atan2(-w1,y0);
    }else if(romega > 1){
      const w1 = gmm+omega;
      const w2 = gmm-omega;
      c1 = 0.5*(w1*y0+v0)/omega;
      c2 = -0.5*(w2*y0+v0)/omega;
    }else{
      omega = 0;
      c1 = y0;
      c2 = y0*gmm+v0;
    }
    
    return {A:c1,omega:c2};
  }

  resetExpSins(){
    this.__expSinCoeffs.length = 0;
    this.__expSinDelimiters.length = 0;
  }

  appendExpSin(t:number,newY:number){
    var v0 = 0;
    var lastY = t;
    if(this.__expSinDelimiters.length === 0){
      v0 = 0;
      lastY = this.__initialY;
    }else{
	let idx = this.__delimiterIndex(this.__expSinDelimiters,t,this.__delimiter2t);
	if(idx < 0){
	    idx = -idx-1;
	}
	this.__expSinCoeffs.length = idx;
	this.__expSinDelimiters.length = idx;

	const yva = this.outValuesAtT(t);
	lastY = yva.y-newY;
	v0 = yva.v;
    }

    const coeffs = this.__generateExpSinCoeffs(lastY,v0);
    this.__expSinCoeffs.push(coeffs);
    this.__expSinDelimiters.push({t:t,y:newY});
  }

  get expSinCoeffs():ESCoeff[]{
    return this.__expSinCoeffs;
  }

  get expSinDelimiters(): ESDelimiter[]{
    return this.__expSinDelimiters;
  }

  get omega():number{
    return this.__inputOmega;
  }

  get romega():number{
    return this.__inputROmega;
  }

  get gmm():number{
    return this.__inputGamma;
  }
  
  outValuesAtT(t:number):OutValuesAtT|null{
    let idx = this.__delimiterIndex(this.__expSinDelimiters,t,this.__delimiter2t);
    if(idx < 0){idx = -idx-2;}
    const coeff:ESCoeff|undefined = this.__expSinCoeffs[idx];
    if(coeff === undefined){return null;}
    const delimiter:ESDelimiter|undefined = this.__expSinDelimiters[idx];
    if(delimiter === undefined){return null;}
    const t0 = delimiter.t;
    const y0 = delimiter.y;
    const romega = this.__inputROmega;
    const omega = this.__inputOmega;
    const gmm = this.__inputGamma;
    const c1 = coeff.A;
    const c2 = coeff.omega;

    t -= t0;

    let w1,w2,y,v,amp;
    if(romega < 1){
	w1 = Math.exp(-gmm*t);
	amp = c1*w1;
	w2 = Math.cos(omega*t+c2);
	y = c1*w1*w2;
	v = -c1*w1*(gmm*w2+omega*Math.sin(omega*t+c2));
    }else if(romega > 1){
	const goplus = gmm+omega;
	const gominus = gmm-omega;
	w1 = c1*Math.exp(-gominus*t);
	w2 = c2*Math.exp(-goplus*t);
	y = w1+w2;
	amp = y;
	v = -(gominus*w1+(goplus*w2));
    }else{
	w1 = Math.exp(-gmm*t);
	w2 = c1+c2*t;
	y = w1*w2;
	amp = y;
	v = w1*(c2-gmm*w2);
    }
    const m = this.m;
    const k = this.k;
    const b = this.b;
    const a = -(k*y+b*v)/m;
    return {y:y+y0,v:v,a:a,amp:amp};
  }
}
