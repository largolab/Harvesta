// Local data engine: keeps the whole database in the browser (localStorage).
// It applies the same business rules as the Supabase functions in
// supabase/schema.sql, so the app behaves the same in both modes.

import { buildSeed } from './seed.js'
import { normalisePhone, todayISO } from '../lib/format.js'
import { ACTIVE_STATUSES, NEXT_STATUS } from '../lib/constants.js'

const DB_KEY = 'harvesta:db:v1'
const SESSION_KEY = 'harvesta:session:v1'

const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms))
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
const now = () => new Date().toISOString()
const clone = (x) => JSON.parse(JSON.stringify(x))

function load() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* fall through to seed */ }
  const seed = buildSeed()
  save(seed)
  return seed
}
function save(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    throw new Error('Your browser storage is full. Try a smaller photo or reset the demo data.')
  }
}
function sessionUserId() {
  try { return localStorage.getItem(SESSION_KEY) } catch { return null }
}

function requireUser(db, role) {
  const id = sessionUserId()
  const user = db.profiles.find((p) => p.id === id)
  if (!user) throw new Error('Please sign in again.')
  if (role && user.role !== role && !(Array.isArray(role) && role.includes(user.role))) {
    throw new Error('You do not have access to this action.')
  }
  return user
}
function myFarm(db, user) {
  const farm = db.farmers.find((f) => f.profile_id === user.id)
  if (!farm) throw new Error('No farm profile found for this account.')
  return farm
}

function withFarmer(db, harvest) {
  const f = db.farmers.find((x) => x.id === harvest.farmer_id)
  return { ...harvest, farmer: f ? { id: f.id, farm_name: f.farm_name, location: f.location, verification_status: f.verification_status, bio: f.bio } : null }
}

function hydrateOrder(db, order) {
  const item = db.order_items.find((i) => i.order_id === order.id)
  const harvest = item && db.harvests.find((h) => h.id === item.harvest_id)
  const farm = db.farmers.find((f) => f.id === order.farmer_id)
  return {
    ...order,
    item: item && {
      ...item,
      harvest: harvest && {
        id: harvest.id, crop_name: harvest.crop_name, unit: harvest.unit, unit_size: harvest.unit_size,
        image_url: harvest.image_url, category: harvest.category, harvest_date: harvest.harvest_date,
      },
    },
    farm: farm && { farm_name: farm.farm_name, location: farm.location },
    events: db.order_events.filter((e) => e.order_id === order.id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }
}

function profileWithFarm(db, profile) {
  if (!profile) return null
  const farm = db.farmers.find((f) => f.profile_id === profile.id) || null
  return { ...profile, farm }
}

export const localAdapter = {
  mode: 'local',

  // ---------- auth ----------
  async getCurrentUser() {
    await wait(80)
    const db = load()
    return clone(profileWithFarm(db, db.profiles.find((p) => p.id === sessionUserId())))
  },

  async signIn({ phone, password }) {
    await wait()
    const db = load()
    const cred = db.credentials[normalisePhone(phone)]
    if (!cred || cred.password !== password) throw new Error('Phone number or password is incorrect.')
    localStorage.setItem(SESSION_KEY, cred.user_id)
    return clone(profileWithFarm(db, db.profiles.find((p) => p.id === cred.user_id)))
  },

  async signUp({ full_name, phone, password, role, location, farm_name }) {
    await wait()
    const db = load()
    const key = normalisePhone(phone)
    if (db.credentials[key]) throw new Error('An account with this phone number already exists. Sign in instead.')
    const safeRole = role === 'farmer' ? 'farmer' : 'household'
    const profile = { id: uid('u'), full_name: full_name.trim(), phone: key, role: safeRole, location: location.trim(), created_at: now() }
    db.profiles.push(profile)
    if (safeRole === 'farmer') {
      db.farmers.push({ id: uid('f'), profile_id: profile.id, farm_name: (farm_name || `${full_name} Farm`).trim(), location: location.trim(), bio: '', verification_status: 'pending', created_at: now() })
    }
    db.credentials[key] = { user_id: profile.id, password }
    save(db)
    localStorage.setItem(SESSION_KEY, profile.id)
    return clone(profileWithFarm(db, profile))
  },

  async signOut() {
    localStorage.removeItem(SESSION_KEY)
  },

  async updateMyProfile({ full_name, location }) {
    await wait()
    const db = load()
    const user = requireUser(db)
    const p = db.profiles.find((x) => x.id === user.id)
    Object.assign(p, { full_name: full_name.trim(), location: location.trim() })
    save(db)
    return clone(profileWithFarm(db, p))
  },

  // ---------- marketplace ----------
  async listHarvests({ category = 'all', search = '', timing = 'all' } = {}) {
    await wait()
    const db = load()
    const q = search.trim().toLowerCase()
    const today = todayISO()
    return clone(
      db.harvests
        .filter((h) => h.status === 'approved')
        .filter((h) => category === 'all' || h.category === category)
        .filter((h) => timing === 'all' || (timing === 'upcoming' ? h.harvest_date > today : h.harvest_date <= today))
        .map((h) => withFarmer(db, h))
        .filter((h) => !q || `${h.crop_name} ${h.category} ${h.farmer?.farm_name} ${h.farmer?.location}`.toLowerCase().includes(q))
        .sort((a, b) => a.harvest_date.localeCompare(b.harvest_date)),
    )
  },

  async getHarvest(id) {
    await wait()
    const db = load()
    const h = db.harvests.find((x) => x.id === id)
    if (!h) return null
    const user = db.profiles.find((p) => p.id === sessionUserId())
    const farm = user && db.farmers.find((f) => f.profile_id === user.id)
    const canSee = h.status === 'approved' || user?.role === 'admin' || farm?.id === h.farmer_id
    return canSee ? clone(withFarmer(db, h)) : null
  },

  // ---------- household orders ----------
  async createReservation({ harvest_id, quantity, fulfilment, fulfilment_detail, note = '' }) {
    await wait(350)
    const db = load()
    const user = requireUser(db, 'household')
    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty < 1) throw new Error('Choose a quantity of at least 1.')
    const h = db.harvests.find((x) => x.id === harvest_id)
    if (!h || h.status !== 'approved') throw new Error('This harvest is no longer available.')
    const left = h.quantity_total - h.quantity_reserved
    if (qty > left) throw new Error(left === 0 ? 'This harvest is fully reserved.' : `Only ${left} left. Lower your quantity and try again.`)
    if (!['collection', 'delivery'].includes(fulfilment) || !String(fulfilment_detail || '').trim()) throw new Error('Choose a collection hub or delivery address.')

    db.seq += 1
    const id = uid('o')
    const ts = now()
    const order = {
      id, code: `HV-${db.seq}`, household_id: user.id, household_name: user.full_name, household_location: user.location,
      farmer_id: h.farmer_id, total_amount: qty * h.price_per_unit, status: 'reserved', fulfilment,
      fulfilment_detail: fulfilment_detail.trim(), note: note.trim(), created_at: ts, updated_at: ts,
    }
    db.orders.push(order)
    db.order_items.push({ id: uid('oi'), order_id: id, harvest_id: h.id, quantity: qty, unit_price: h.price_per_unit })
    db.order_events.push({ id: uid('e'), order_id: id, status: 'reserved', created_at: ts })
    db.payments.push({ id: uid('p'), order_id: id, amount: order.total_amount, status: 'not_collected_demo', provider_reference: null })
    h.quantity_reserved += qty
    save(db)
    return clone(hydrateOrder(db, order))
  },

  async listMyOrders() {
    await wait()
    const db = load()
    const user = requireUser(db, 'household')
    return clone(db.orders.filter((o) => o.household_id === user.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((o) => hydrateOrder(db, o)))
  },

  async getMyOrder(id) {
    await wait()
    const db = load()
    const user = requireUser(db)
    const o = db.orders.find((x) => x.id === id)
    if (!o) return null
    const farm = db.farmers.find((f) => f.profile_id === user.id)
    if (o.household_id !== user.id && farm?.id !== o.farmer_id && user.role !== 'admin') return null
    return clone(hydrateOrder(db, o))
  },

  async cancelOrder(id) {
    await wait()
    const db = load()
    const user = requireUser(db, 'household')
    const o = db.orders.find((x) => x.id === id && x.household_id === user.id)
    if (!o) throw new Error('Order not found.')
    if (o.status !== 'reserved') throw new Error('Only reservations the farmer has not confirmed yet can be cancelled.')
    applyStatus(db, o, 'cancelled')
    save(db)
    return clone(hydrateOrder(db, o))
  },

  // ---------- farmer ----------
  async getMyFarm() {
    await wait(120)
    const db = load()
    const user = requireUser(db, 'farmer')
    return clone(myFarm(db, user))
  },

  async updateMyFarm({ farm_name, location, bio }) {
    await wait()
    const db = load()
    const user = requireUser(db, 'farmer')
    const farm = myFarm(db, user)
    Object.assign(farm, { farm_name: farm_name.trim(), location: location.trim(), bio: (bio || '').trim() })
    save(db)
    return clone(farm)
  },

  async listMyHarvests() {
    await wait()
    const db = load()
    const farm = myFarm(db, requireUser(db, 'farmer'))
    return clone(db.harvests.filter((h) => h.farmer_id === farm.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((h) => withFarmer(db, h)))
  },

  async saveHarvest(data, id) {
    await wait(300)
    const db = load()
    const farm = myFarm(db, requireUser(db, 'farmer'))
    const fields = {
      crop_name: data.crop_name.trim(), category: data.category, unit: data.unit, unit_size: (data.unit_size || '').trim(),
      quantity_total: Number(data.quantity_total), price_per_unit: Number(data.price_per_unit), harvest_date: data.harvest_date,
      description: (data.description || '').trim(), image_url: data.image_url || '',
    }
    if (id) {
      const h = db.harvests.find((x) => x.id === id && x.farmer_id === farm.id)
      if (!h) throw new Error('Listing not found.')
      if (fields.quantity_total < h.quantity_reserved) throw new Error(`Households have already reserved ${h.quantity_reserved}. Total quantity cannot go below that.`)
      // Re-review only if it was rejected.
      Object.assign(h, fields, h.status === 'rejected' ? { status: 'pending_review' } : {})
      save(db)
      return clone(withFarmer(db, h))
    }
    const h = { id: uid('h'), farmer_id: farm.id, quantity_reserved: 0, status: 'pending_review', created_at: now(), ...fields }
    db.harvests.push(h)
    save(db)
    return clone(withFarmer(db, h))
  },

  async uploadHarvestImage(file) {
    return resizeToDataUrl(file, 900)
  },

  async listFarmerOrders() {
    await wait()
    const db = load()
    const farm = myFarm(db, requireUser(db, 'farmer'))
    return clone(db.orders.filter((o) => o.farmer_id === farm.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((o) => hydrateOrder(db, o)))
  },

  async updateOrderStatus(id, status) {
    await wait(300)
    const db = load()
    const farm = myFarm(db, requireUser(db, 'farmer'))
    const o = db.orders.find((x) => x.id === id && x.farmer_id === farm.id)
    if (!o) throw new Error('Order not found.')
    const allowed = o.status === 'reserved' ? ['confirmed', 'declined'] : NEXT_STATUS[o.status] ? [NEXT_STATUS[o.status]] : []
    if (!allowed.includes(status)) throw new Error('That status change is not allowed for this order.')
    applyStatus(db, o, status)
    save(db)
    return clone(hydrateOrder(db, o))
  },

  // ---------- food budget planner ----------
  async getMyBasket() {
    await wait()
    const db = load()
    const user = requireUser(db, 'household')
    const b = db.baskets.find((x) => x.household_id === user.id && x.status === 'active')
    if (!b) return null
    return clone({
      ...b,
      items: db.basket_items.filter((i) => i.basket_id === b.id),
      contributions: db.basket_contributions.filter((c) => c.basket_id === b.id).sort((a, c) => c.created_at.localeCompare(a.created_at)),
    })
  },

  async saveBasket({ name, target_amount }) {
    await wait()
    const db = load()
    const user = requireUser(db, 'household')
    let b = db.baskets.find((x) => x.household_id === user.id && x.status === 'active')
    if (b) Object.assign(b, { name: name.trim(), target_amount: Number(target_amount) })
    else {
      b = { id: uid('b'), household_id: user.id, name: name.trim(), target_amount: Number(target_amount), funded_amount: 0, status: 'active', created_at: now() }
      db.baskets.push(b)
    }
    save(db)
    return this.getMyBasket()
  },

  async addBasketItem({ harvest_id = null, name, quantity, unit_price }) {
    await wait()
    const db = load()
    const b = ownBasket(db)
    db.basket_items.push({ id: uid('bi'), basket_id: b.id, harvest_id, name: name.trim(), quantity: Number(quantity), unit_price: Number(unit_price) })
    save(db)
    return this.getMyBasket()
  },

  async removeBasketItem(itemId) {
    await wait(150)
    const db = load()
    const b = ownBasket(db)
    db.basket_items = db.basket_items.filter((i) => !(i.id === itemId && i.basket_id === b.id))
    save(db)
    return this.getMyBasket()
  },

  async addContribution({ amount, note = '' }) {
    await wait()
    const db = load()
    const b = ownBasket(db)
    const amt = Number(amount)
    if (!(amt > 0)) throw new Error('Enter an amount above ₦0.')
    db.basket_contributions.push({ id: uid('bc'), basket_id: b.id, amount: amt, note: note.trim(), created_at: now() })
    b.funded_amount += amt
    save(db)
    return this.getMyBasket()
  },

  // ---------- admin ----------
  async getAdminOverview() {
    await wait()
    const db = load()
    requireUser(db, 'admin')
    const activity = [
      ...db.harvests.map((h) => {
        const f = db.farmers.find((x) => x.id === h.farmer_id)
        return { id: `a-${h.id}`, at: h.created_at, text: `${f?.farm_name} listed ${h.quantity_total} ${h.unit}s of ${h.crop_name.toLowerCase()}`, tone: h.status === 'pending_review' ? 'gold' : 'green' }
      }),
      ...db.farmers.filter((f) => f.verification_status === 'pending').map((f) => ({ id: `a-${f.id}`, at: f.created_at, text: `New farmer application: ${f.farm_name}, ${f.location}`, tone: 'gold' })),
      ...db.orders.map((o) => ({ id: `a-${o.id}`, at: o.updated_at, text: `Order ${o.code} ${o.status === 'reserved' ? 'reserved' : o.status}, ₦${o.total_amount.toLocaleString('en-NG')}`, tone: o.status === 'declined' ? 'red' : 'green' })),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)
    return clone({
      farmers: db.farmers.length,
      households: db.profiles.filter((p) => p.role === 'household').length,
      activeListings: db.harvests.filter((h) => h.status === 'approved').length,
      pendingListings: db.harvests.filter((h) => h.status === 'pending_review').length,
      pendingFarmers: db.farmers.filter((f) => f.verification_status === 'pending').length,
      orders: db.orders,
      activity,
    })
  },

  async listFarmersAdmin() {
    await wait()
    const db = load()
    requireUser(db, 'admin')
    return clone(db.farmers.map((f) => {
      const p = db.profiles.find((x) => x.id === f.profile_id)
      return { ...f, owner_name: p?.full_name, phone: p?.phone, listings: db.harvests.filter((h) => h.farmer_id === f.id).length }
    }).sort((a, b) => (a.verification_status === 'pending' ? -1 : 1) - (b.verification_status === 'pending' ? -1 : 1)))
  },

  async setFarmerVerification(id, verification_status) {
    await wait()
    const db = load()
    requireUser(db, 'admin')
    const f = db.farmers.find((x) => x.id === id)
    if (!f) throw new Error('Farmer not found.')
    f.verification_status = verification_status
    save(db)
    return clone(f)
  },

  async listHarvestsAdmin() {
    await wait()
    const db = load()
    requireUser(db, 'admin')
    const rank = { pending_review: 0, approved: 1, rejected: 2 }
    return clone(db.harvests.map((h) => withFarmer(db, h)).sort((a, b) => rank[a.status] - rank[b.status] || b.created_at.localeCompare(a.created_at)))
  },

  async setHarvestStatus(id, status) {
    await wait()
    const db = load()
    requireUser(db, 'admin')
    const h = db.harvests.find((x) => x.id === id)
    if (!h) throw new Error('Listing not found.')
    h.status = status
    save(db)
    return clone(h)
  },

  async resetDemoData() {
    localStorage.removeItem(DB_KEY)
    load()
  },
}

function ownBasket(db) {
  const user = requireUser(db, 'household')
  const b = db.baskets.find((x) => x.household_id === user.id && x.status === 'active')
  if (!b) throw new Error('Create your food plan first.')
  return b
}

function applyStatus(db, order, status) {
  const wasActive = ACTIVE_STATUSES.includes(order.status)
  const nowActive = ACTIVE_STATUSES.includes(status)
  if (wasActive && !nowActive && status !== 'delivered') {
    // Declined or cancelled: give the quantity back to the listing.
    const item = db.order_items.find((i) => i.order_id === order.id)
    const h = item && db.harvests.find((x) => x.id === item.harvest_id)
    if (h) h.quantity_reserved = Math.max(0, h.quantity_reserved - item.quantity)
  }
  order.status = status
  order.updated_at = now()
  db.order_events.push({ id: uid('e'), order_id: order.id, status, created_at: order.updated_at })
}

function resizeToDataUrl(file, max) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('Choose an image file (JPG or PNG).'))
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that image.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not read that image.'))
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.78))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}
