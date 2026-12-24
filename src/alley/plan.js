// The measurements of the street, in metres. It runs along -Z and repeats every six rooms.
import rooms from '../data/rooms.json'
export const ROOMS = rooms
export const N = rooms.length
export const PITCH = 4                  // walking distance from one room to the next, which is on the other side
export const LOOP = PITCH * N
export const HALF = 2.2                 // from the middle of the street to a shopfront
export const EYE = 1.6
export const STAND = 4                  // from where you stand to the shopfront you face
export const PICTURE = [7.2, 4.05]      // size of a room's photograph where it meets the street
export const side = i => (i % 2 ? 1 : -1)
export const mod = (a, n) => ((a % n) + n) % n
