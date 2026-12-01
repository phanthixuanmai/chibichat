import { Container, Sprite, Texture } from 'pixi.js'
import type { AssetManifestItem } from './layer-manifest'

/** Layer renderer used by the creator. Files can be dropped in and mapped by the manifest. */
export class ChibiPixiRenderer {
  readonly root = new Container()

  setLayers(items: AssetManifestItem[], sources: Record<string, string>): void {
    this.root.removeChildren()
    for (const item of [...items].sort((a, b) => a.zIndex - b.zIndex)) {
      const source = sources[item.id] ?? item.file
      const sprite = Sprite.from(Texture.from(source))
      sprite.x = item.anchor.x
      sprite.y = item.anchor.y
      if (item.color && item.tintable) sprite.tint = item.color
      sprite.zIndex = item.zIndex
      this.root.addChild(sprite)
    }
    this.root.sortableChildren = true
  }
}
