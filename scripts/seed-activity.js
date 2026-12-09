// Seeds the Firestore emulator with the group's activity, as leaders will enter
// it on their pages: leaders (as the skautIS sync imports them) and contacts,
// events with sign-ups and attendance, news, and recorded meetings of this
// school year. Dates are relative to today, so the data always has upcoming,
// open, closed and past events. Replaces `skautisPeople`, `contacts`, `events`
// (incl. posters and participants), `news`, `meetings`, `excuses`, `diets` and `packingTemplates`, and links the test
// leader accounts to their skautIS person.
// Run after `seed-members.js`. Usage: npm run seed:activity. Writes bypass security rules.

import { pragueToday, schoolYearRange } from '../functions/src/shared/schoolYear.js'
import { DEFAULT_MEETING_SCHEDULE, meetingDates } from '../functions/src/shared/meetingDays.js'

const PROJECT = process.env.VITE_FIREBASE_PROJECT_ID ?? 'demo-zareweb'
const HOST = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
const DOCS = `http://${HOST}/v1/projects/${PROJECT}/databases/(default)/documents`
const OWNER = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }

const today = pragueToday()

// today ± days as `YYYY-MM-DD`
export function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}
const day = (n) => addDays(today, n)
const daysAgo = (n) => new Date(Date.now() - n * 86400000)

// id = skautIS person id.
export const LEADERS = [
  {
    id: '800001',
    nickname: 'Ondys',
    birthDate: '1999-12-24', // private/details, from the skautIS export
    name: 'Ondřej Sýkora',
    roleTitle: 'rádce Bobrů',
    group: 'vlc',
    phone: '+420 608 117 442',
    email: 'ondys@example.cz',
  },
  {
    id: '800002',
    nickname: 'Nina',
    birthDate: '2001-03-05', // private/details, from the skautIS export
    name: 'Nina Bártová',
    roleTitle: 'zástupkyně vedoucího',
    group: 'vlc',
    phone: '+420 721 404 118',
    email: 'nina@example.cz',
  },
  {
    id: '800003',
    nickname: 'Oskar',
    name: 'Oskar Beneš',
    roleTitle: 'rádce Veverek',
    group: 'vlc',
    phone: null,
    email: 'oskar@example.cz',
  },
  {
    id: '800011',
    nickname: 'Hobit',
    birthDate: '1996-07-19', // private/details, from the skautIS export
    name: 'Theodor Mikolajek',
    roleTitle: 'vedoucí oddílu',
    group: 'ss',
    primary: true, // the contact person of the group

    phone: '+420 776 772 777',
    email: 'hobit@example.cz',
  },
  {
    id: '800012',
    nickname: 'Jasmína',
    name: 'Jasmína Kolářová',
    roleTitle: 'zástupkyně vedoucího',
    group: 'ss',
    phone: '+420 608 213 900',
    email: 'jasmina@example.cz',
  },
  {
    id: '800013',
    nickname: 'Kuba',
    name: 'Jakub Horský',
    roleTitle: 'rádce Rysů',
    group: 'ss',
    phone: '+420 776 330 128',
    email: 'kuba@example.cz',
  },
  {
    id: '800021',
    nickname: 'Elina',
    name: 'Elina Procházková',
    roleTitle: 'hospodářka, vedoucí tábora',
    group: 'other',
    phone: '+420 704 889 210',
    email: 'elina@example.cz',
  },
  {
    id: '800022',
    nickname: 'Quido',
    name: 'Quido Hanulík',
    roleTitle: 'správce klubovny',
    group: 'other',
    phone: '+420 735 305 823',
    email: 'quido@example.cz',
  },
]

// A contact outside skautIS (group „ostatní“), entered by hand in Administration.
export const MANUAL_CONTACT = {
  personId: null,
  group: 'other',
  nickname: 'Kormorán',
  name: 'Petr Vondráček',
  roleTitle: 'vedoucí střediska Šipka',
  phone: '+420 602 555 014',
  email: null,
  photoUrl: null,
  photoPath: null,
}

// Full poster content, as the leaders' poster editor saves it (SPEC §5).
export const STREDOHORI_POSTER = {
  intro:
    'Vyrazíme na dva dny do Českého středohoří, vylezeme na <b>Milešovku</b> a přespíme na chatě.',
  destination: 'Milešov, České středohoří',
  mapUrl: 'https://mapy.cz/s/milesovka',
  meetAtPamatnik: '08:00',
  meetAtMainStation: '08:30',
  meetElsewhere: '',
  returnAtMainStation: '16:40',
  returnAtPamatnik: '17:00',
  returnElsewhere: '',
  food: 'svačina na sobotu, zbytek vaříme',
  packingTemplateId: null,
  packingItems: ['spacák', 'karimatka', 'hygienické potřeby', 'náhradní tričko', 'lahev s pitím'],
  note: 'Na chatě jsou kamna, přibalte i <b>teplé ponožky</b>. Ptejte se klidně i Evy (+420 777 123 456).',
}

// `participants`: { memberId: fields }; `poster`: poster content (default for published ones). Children: 900102 Sojka (vlc), 900201 Bobr (ss).
export const EVENTS = [
  // open for sign-up
  {
    id: 'seed-stredohori',
    title: 'Výprava do Středohoří',
    audience: 'vlc',
    startDate: day(10),
    endDate: day(11),
    organizerIds: ['800001'],
    registration: day(5),
    posterStatus: 'published',
    price: 350,
    poster: STREDOHORI_POSTER,
    participants: { 900102: { signedUp: true } },
  },
  {
    id: 'seed-kokorin',
    title: 'Podzimní výprava na Kokořín',
    audience: 'all',
    startDate: day(14),
    endDate: day(16),
    organizerIds: ['800012', '800002'],
    registration: day(8),
    posterStatus: 'missing',
  },
  // registration ended, not started yet
  {
    id: 'seed-uzly',
    title: 'Uzlovací závody',
    audience: 'ss',
    startDate: day(3),
    endDate: day(3),
    organizerIds: ['800013'],
    registration: day(-1),
    posterStatus: 'published',
  },
  // upcoming without registration
  {
    id: 'seed-okor',
    title: 'Jednodenní výprava na Okoř',
    audience: 'vlc',
    startDate: day(20),
    endDate: day(20),
    organizerIds: ['800001'],
    posterStatus: 'draft',
    cancelled: true,
  },
  {
    id: 'seed-blanik',
    title: 'Výprava na Blaník',
    audience: 'ss',
    startDate: day(30),
    endDate: day(32),
    organizerIds: ['800011'],
    posterStatus: 'draft',
    poster: { intro: 'Rozepsaný plakátek.', destination: 'Blaník', packingItems: ['spacák'] },
  },
  {
    id: 'seed-hra',
    title: 'Oddílová hra po Praze',
    audience: 'all',
    startDate: day(40),
    endDate: day(40),
    organizerIds: ['800002'],
    posterStatus: 'missing',
  },
  {
    id: 'seed-tabor',
    title: 'Letní tábor',
    audience: 'all',
    startDate: day(280),
    endDate: day(294),
    organizerIds: [],
    posterStatus: 'none',
  },
  {
    id: 'seed-smazana',
    title: 'Smazaná akce',
    audience: 'all',
    startDate: day(12),
    endDate: day(12),
    organizerIds: ['800002'],
    posterStatus: 'missing',
    deleted: true,
  },
  // past
  {
    id: 'seed-zahajovaci',
    title: 'Zahajovací výprava',
    audience: 'all',
    startDate: day(-12),
    endDate: day(-11),
    organizerIds: ['800011'],
    registration: day(-16),
    posterStatus: 'published',
    participants: {
      900102: { signedUp: true, attended: true },
      900201: { signedUp: true, attended: false },
    },
  },
  {
    id: 'seed-brdy',
    title: 'Výprava do Brd',
    audience: 'ss',
    startDate: day(-8),
    endDate: day(-7),
    organizerIds: ['800013'],
    registration: day(-11),
    posterStatus: 'published',
    participants: { 900201: { signedUp: true, attended: true } },
  },
  {
    id: 'seed-sarka',
    title: 'Hry v Šárce',
    audience: 'vlc',
    startDate: day(-5),
    endDate: day(-5),
    organizerIds: ['800001'],
    registration: day(-8),
    posterStatus: 'published',
    participants: { 900102: { signedUp: true, attended: true } },
  },
  {
    id: 'seed-odpoledne',
    title: 'Zahajovací odpoledne v klubovně',
    audience: 'all',
    startDate: day(-20),
    endDate: day(-20),
    organizerIds: ['800002'],
    posterStatus: 'none',
  },
]

// Packing list templates (managed in Administration later), id → name + items.
export const PACKING_TEMPLATES = {
  chata: {
    name: 'Věci na výpravu do chaty',
    items: [
      'spacák',
      'přezůvky',
      'hygienické potřeby',
      'baterka',
      'náhradní oblečení',
      'lahev s pitím',
    ],
  },
  jednodenni: {
    name: 'Věci na jednodenní výpravu',
    items: ['svačina', 'lahev s pitím', 'pláštěnka', 'kartička pojišťovny'],
  },
  celta: {
    name: 'Věci na výpravu pod celtou',
    items: ['spacák', 'karimatka', 'celta', 'ešus a lžíce', 'baterka', 'náhradní ponožky'],
  },
}

// Test leader accounts of `seed-users.js` linked to their skautIS person (users.personId),
// as the admin links them in „účty a párování“.
export const LEADER_ACCOUNTS = { 'vedouci@zare.test': '800001', 'spravce@zare.test': '800011' }

// Newest first as parents see them; `important` is pinned on top.
export const NEWS = [
  {
    id: 'seed-satky',
    title: 'Vlčušky mají nové šátky',
    body: 'Na schůzkách jsme rozdali nové šátky. Kdo ho ještě nemá, ať se ozve na nejbližší schůzce.',
    audience: 'vlc',
    author: 'Ondys',
    age: 2,
  },
  {
    id: 'seed-piknik',
    title: 'Piknik s rodiči v Šárce',
    body: 'V sobotu odpoledne grilujeme a hrajeme s rodiči v Divoké Šárce. Přijďte, ať se poznáme.',
    audience: 'all',
    author: 'Nina',
    age: 4,
  },
  {
    id: 'seed-zkousky',
    title: 'Skautské zkoušky na podzim',
    body: 'Starší družiny budou skládat zkoušky druhé třídy. Co se k nim učit, rozdáme na schůzce.',
    audience: 'ss',
    author: 'Jasmína',
    age: 6,
  },
  {
    id: 'seed-prispevky',
    title: 'Členské příspěvky na školní rok',
    body: 'Prosíme o zaplacení <b>1 500 Kč</b> na účet 2400123456/2010 do konce října, do zprávy napište přezdívku dítěte.\n\n<a href="https://example.cz/prispevky">platební údaje</a>',
    audience: 'all',
    author: 'Hobit',
    age: 10,
    important: true,
  },
  {
    id: 'seed-stazena',
    title: 'Stažená zpráva',
    body: 'Tuhle zprávu rodiče neuvidí.',
    audience: 'all',
    author: 'Hobit',
    age: 1,
    withdrawn: true,
  },
]

// Past meeting dates of this school year per troop and weekday, oldest first.
// The 2nd meeting of each weekday was cancelled, the latest one is not recorded
// yet; a child misses every third recorded meeting.
export function buildMeetings(members) {
  const { from } = schoolYearRange(today)
  const meetings = []
  for (const troop of ['vlc', 'ss']) {
    for (const weekday of DEFAULT_MEETING_SCHEDULE[troop].days) {
      const dates = meetingDates(weekday, from, addDays(today, -1))
      const kids = members.filter((m) => m.troop === troop && m.meetingDay === weekday)
      dates.slice(0, -1).forEach((date, i) => {
        const cancelled = i === 1
        const presentIds = cancelled
          ? []
          : kids.filter((_, k) => (i + k) % 3 !== 2).map((m) => m.id)
        meetings.push({ troop, date, weekday, cancelled, presentIds, kids: kids.map((m) => m.id) })
      })
    }
  }
  return meetings
}

// Excuses on recorded meetings: every other absence excused (alternately by a
// parent with a reason and by a leader without one), plus one child excused by
// a parent who came anyway on each troop's first recorded meeting.
export function buildExcuses(meetings) {
  const excuses = []
  let n = 0
  for (const m of meetings.filter((m) => !m.cancelled)) {
    const kids = m.kids.filter((id) => !m.presentIds.includes(id))
    for (const memberId of kids) {
      if (n++ % 2) continue
      const byParent = n % 4 === 1
      excuses.push({
        troop: m.troop,
        date: m.date,
        memberId,
        reason: byParent ? 'nemoc' : '',
        by: byParent ? 'parent' : 'leader',
      })
    }
  }
  for (const troop of ['vlc', 'ss']) {
    const first = meetings.find((m) => m.troop === troop && !m.cancelled && m.presentIds.length)
    if (first) {
      excuses.push({
        troop,
        date: first.date,
        memberId: first.presentIds[0],
        reason: 'možná nepřijde',
        by: 'parent',
      })
    }
  }
  return excuses
}

// ---- Firestore REST ----

function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null }
  if (typeof v === 'string') return { stringValue: v }
  if (Number.isInteger(v)) return { integerValue: String(v) }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (v instanceof Date) return { timestampValue: v.toISOString() }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } }
  return { mapValue: { fields: toFields(v) } }
}
const toFields = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toValue(v)]))

function fromValue(v) {
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(fromValue)
  if ('nullValue' in v) return null
  return v.stringValue ?? v.booleanValue ?? v.integerValue ?? v.timestampValue
}

async function put(path, data) {
  const res = await fetch(`${DOCS}/${path}`, {
    method: 'PATCH',
    headers: OWNER,
    body: JSON.stringify({ fields: toFields(data) }),
  })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
}

async function list(path) {
  const res = await fetch(`${DOCS}/${path}?pageSize=300`, { headers: OWNER })
  return (await res.json()).documents ?? []
}

const remove = (name) => fetch(`http://${HOST}/v1/${name}`, { method: 'DELETE', headers: OWNER })

async function clear(collection, subcollections = []) {
  for (const d of await list(collection)) {
    const path = d.name.split('/documents/')[1]
    for (const sub of subcollections)
      for (const s of await list(`${path}/${sub}`)) await remove(s.name)
    await remove(d.name)
  }
}

// Food allergies filled in by parents (SPEC §3.1); Sojka (900102) is left
// unfilled, so the parent home shows the prompt.
export const DIETS = {
  900201: { none: false, text: 'bez lepku' },
  900101: { none: false, text: 'alergie na ořechy' },
  900103: { none: true, text: '' },
}

// ---- seed ----

if (import.meta.url === `file://${process.argv[1]}`) {
  const members = (await list('members'))
    .map((d) => ({
      id: d.name.split('/').at(-1),
      ...Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, fromValue(v)])),
    }))
    .filter((m) => m.active)

  await clear('skautisPeople', ['private'])
  for (const c of [
    'contacts',
    'sharedContacts',
    'news',
    'meetings',
    'excuses',
    'diets',
    'packingTemplates',
  ])
    await clear(c)
  await clear('events', ['participants', 'poster'])

  const now = new Date()
  for (const [order, { id, group, birthDate, primary, ...person }] of LEADERS.entries()) {
    await put(`skautisPeople/${id}`, {
      ...person,
      troop: group === 'other' ? null : group,
      active: true,
      syncedAt: now,
    })
    if (birthDate) await put(`skautisPeople/${id}/private/details`, { birthDate })
    await put(`contacts/seed-${id}`, {
      personId: id,
      group,
      roleTitle: null,
      primary: !!primary,
      photoUrl: null,
      photoPath: null,
      order,
    })
  }
  await put('contacts/seed-manual', { ...MANUAL_CONTACT, order: LEADERS.length })
  // A shared contact of the leaders' directory („ostatní“, SPEC §4.10).
  await put('sharedContacts/seed-starosta', {
    name: 'Jaroslav Novotný',
    description: 'starosta, Nová Ves u tábora',
    phone: '+420 381 222 333',
    email: null,
    createdBy: 'seed',
    createdByName: 'Hobit',
    createdAt: now,
    updatedBy: 'seed',
    updatedAt: now,
  })
  console.log(`${LEADERS.length} leaders and ${LEADERS.length + 1} contacts`)

  for (const d of await list('users')) {
    const personId = LEADER_ACCOUNTS[fromValue(d.fields.email)]
    if (!personId) continue
    const res = await fetch(`http://${HOST}/v1/${d.name}?updateMask.fieldPaths=personId`, {
      method: 'PATCH',
      headers: OWNER,
      body: JSON.stringify({ fields: { personId: toValue(personId) } }),
    })
    if (!res.ok) throw new Error(`${d.name}: ${res.status} ${await res.text()}`)
  }

  for (const { id, registration, participants = {}, poster, ...event } of EVENTS) {
    await put(`events/${id}`, {
      price: null,
      cancelled: false,
      deleted: false,
      ...event,
      registrationOpen: !!registration,
      registrationDeadline: registration ?? null,
      createdBy: 'seed',
      updatedAt: now,
    })
    if (poster || event.posterStatus === 'published') {
      await put(
        `events/${id}/poster/content`,
        poster ?? {
          intro: `Pojeďte s námi — ${event.title}.`,
          packingItems: ['spacák', 'karimatka', 'pláštěnka'],
        },
      )
    }
    for (const [memberId, fields] of Object.entries(participants)) {
      await put(`events/${id}/participants/${memberId}`, {
        signedUpBy: 'seed',
        signedUpAt: now,
        attended: null,
        paid: false,
        ...fields,
      })
    }
  }
  console.log(`${EVENTS.length} events`)

  for (const [id, template] of Object.entries(PACKING_TEMPLATES)) {
    await put(`packingTemplates/seed-${id}`, template)
  }
  console.log(`${Object.keys(PACKING_TEMPLATES).length} packing list templates`)

  for (const { id, author, age, important = false, withdrawn = false, ...news } of NEWS) {
    await put(`news/${id}`, {
      ...news,
      important,
      withdrawn,
      authorUid: 'seed',
      authorName: author,
      publishedAt: daysAgo(age),
    })
  }
  console.log(`${NEWS.length} news`)

  const meetings = buildMeetings(members)
  for (const { kids, ...m } of meetings) {
    await put(`meetings/${m.troop}_${m.date}`, { ...m, updatedBy: 'seed', updatedAt: now })
  }
  console.log(`${meetings.length} recorded meetings since ${schoolYearRange(today).from}`)

  const excuses = buildExcuses(meetings)
  for (const e of excuses) {
    await put(`excuses/${e.troop}_${e.date}_${e.memberId}`, {
      ...e,
      createdBy: 'seed',
      createdAt: now,
    })
  }
  console.log(`${excuses.length} excuses`)

  for (const [memberId, diet] of Object.entries(DIETS)) {
    await put(`diets/${memberId}`, { ...diet, updatedBy: 'seed', updatedAt: now })
  }
  console.log(`${Object.keys(DIETS).length} diets`)
}
