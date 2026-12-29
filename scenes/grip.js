// The clip offsets are palm-local. Apply them after hero.place has added breathing.
import {T} from '../kit.js'
const rotation=new T.Quaternion()
export function grip(hero,clip,name,object=hero.propRoot.children.find(child=>child.visible)){
 const mount=hero.meta[clip]?.attach?.[name]
 const hand=mount && hero.root.getObjectByName(mount.bone)
 if(!object||!hand)return
 hand.localToWorld(object.position.fromArray(mount.position))
 hand.getWorldQuaternion(object.quaternion).multiply(rotation.fromArray(mount.quaternion).normalize())
 return object
}
