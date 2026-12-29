import { Box3, Color, DirectionalLight, HemisphereLight, PerspectiveCamera, PlaneGeometry, Scene, Vector3 } from 'three'
import { itemType } from '../content/itemTypes'
import { buildItem } from './models/items'
import type { ComicRenderer } from './renderer'
import { Parts } from './toon'

const FLOORS = ['#5fd14a', '#c9a27a', '#b9b3d6', '#ffd98a', '#8fd0e8']

/** Catalogue pictures of each kind of thing, for other people's ads. Made the first time they are needed. */
export function createItemPictures(comic: Pick<ComicRenderer, 'capture'>) {
  const made = new Map<string, string>()
  return (typeId: string): string => {
    const have = made.get(typeId)
    if (have) return have
    const scene = new Scene()
    const n = made.size
    scene.background = new Color(['#bdf0fb', '#ffe0b8', '#d8d0f0', '#ffd1e0', '#d8f5d0'][n % 5])
    const sun = new DirectionalLight('#ffffff', 2.1)
    sun.position.set(3, 5, 4)
    const model = buildItem(itemType(typeId).model)
    model.rotation.y = 0.5 - (n % 3) * 0.45
    const floor = new Parts().add(new PlaneGeometry(40, 40), FLOORS[n % 5]!, [0, 0, 0], [-Math.PI / 2, 0, 0]).build()
    scene.add(sun, new HemisphereLight('#ffffff', '#8a86a8', 1.3), model, floor)
    const box = new Box3().setFromObject(model)
    const middle = box.getCenter(new Vector3())
    const size = box.getSize(new Vector3()).length()
    const camera = new PerspectiveCamera(35, 4 / 3, 0.05, 60)
    camera.position.copy(middle).add(new Vector3(0.25, 0.42, 1).normalize().multiplyScalar(size * 1.35))
    camera.lookAt(middle)
    camera.updateMatrixWorld()
    const image = comic.capture(scene, camera, 320, 240)
    model.geometry.dispose(); floor.geometry.dispose()
    made.set(typeId, image)
    return image
  }
}
