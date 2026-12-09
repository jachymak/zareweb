import { collection, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, getDoc } from './firebase'
import { fromDoc, fromQuery } from './utils'

// Food allergies and intolerances of a child (SPEC §3.1, §4.2, §4.8), id = the
// member id. Filled in by the child's parents (or the admin); leaders read them.
// No doc = not filled in yet; `none` = the child eats anything.
const diets = collection(db, 'diets')

export async function getDiet(memberId) {
  return fromDoc(await getDoc(doc(diets, memberId)))
}

// { memberId: diet } for the given members (parents: only their own children).
export async function getDietsOf(memberIds) {
  const docs = await Promise.all(memberIds.map(getDiet))
  return Object.fromEntries(memberIds.map((id, i) => [id, docs[i]]))
}

// All diets, live, as { memberId: diet } (leaders).
export function subscribeDiets(callback, onError) {
  return onSnapshot(
    diets,
    (snap) => callback(Object.fromEntries(fromQuery(snap).map((d) => [d.id, d]))),
    onError,
  )
}

// `text` = what the child can't eat; null = nothing.
export function setDiet(memberId, text) {
  const none = text === null
  return setDoc(doc(diets, memberId), {
    none,
    text: none ? '' : text.trim(),
    updatedBy: auth.currentUser.uid,
    updatedAt: serverTimestamp(),
  })
}
