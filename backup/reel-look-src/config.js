import { Vector3 } from 'three'

export const PATH = [0, 35, 70, 110].map(z => new Vector3(0, 0, -z))
export const HALF_WIDTH = 2.3     // centre line to wall, metres
export const CEILING = 4.7
export const START = 0.5
export const DOORS = 66           // the doors that close off the alley
export const GATE = 60.5          // as far as you can walk while they are shut
export const END = 88             // the end of the street behind them
export const WAKE = 8             // lanterns light this far ahead of you
