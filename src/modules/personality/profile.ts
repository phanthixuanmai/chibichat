import type { CharacterDTO } from '../../shared/character'
import type { CharacterProfile } from './prompt'

export function toProfile(c: CharacterDTO): CharacterProfile {
  return {
    name: c.name,
    age: c.age ?? undefined,
    persona: c.backstory,
    speakingStyle: c.speakingStyle,
    selfCall: c.selfCall,
    userCall: c.userCall,
    catchphrases: c.catchphrases,
    likes: c.likes,
    dislikes: c.dislikes,
    traits: c.traits
  }
}
