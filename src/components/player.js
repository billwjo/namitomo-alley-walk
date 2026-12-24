import { Sound } from '../sound/sound.js'
import { link } from './url.js'
/** One player for the page: the alley changes its scene, the button in the top bar turns it off. */
export const sound = new Sound({ base: link() })
