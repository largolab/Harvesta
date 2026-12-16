// Supabase data engine. Same functions as localAdapter.js, backed by the
// tables, security rules and functions in supabase/schema.sql.
// Uses only the public anon key; the database rules do the protecting.

import { createClient } from '@supabase/supabase-js'
import { normalisePhone, todayISO } from '../lib/format.js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && anonKey ? createClient(url, anonKey) : null

// Supabase phone sign-in needs an SMS provider. For the hackathon we sign in
// with phone + password by mapping the phone number to an internal email.
const phoneToEmail = (phone) => `p${normalisePhone(phone)}@harvesta.example.com`

const HARVEST_SELECT = '*, farmer:farmers(id, farm_name, location, verification_status, bio)'
const ORDER_SELECT = '*, order_items(*, harvest:harvests(id, crop_name, unit, unit_size, image_url, category, harvest_date)), farm:farmers(farm_name, location), order_events(*)'

function check({ data, error }) {
  if (error) throw new Error(cleanError(error.message))
  return data
}
function cleanError(msg = '') {
  if (/Invalid login credentials/i.test(msg)) return 'Phone number or password is incorrect.'
  if (/already registered/i.test(msg)) return 'An account with this phone number already exists. Sign in instead.'
  if (/harvest_not_oversold/i.test(msg)) return 'Not enough quantity left for this reservation.'
  return msg || 'Something went wrong. Please try again.'
}
const num = (h) => h && ({ ...h, quantity_total: Number(h.quantity_total), quantity_reserved: Number(h.quantity_reserved), price_per_unit: Number(h.price_per_unit) })

function mapOrder(o) {
  const item = o.order_items?.[0]
  return {
    ...o,
    total_amount: Number(o.total_amount),
    item: item && { ...item, quantity: Number(item.quantity), unit_price: Number(item.unit_price) },
    events: (o.order_events || []).sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }
}

async function me() {
  const { data } = await supabase.auth.getUser()
  if (!data?.user) throw new Error('Please sign in again.')
  return data.user
}
async function myFarmRow() {
  const user = await me()
  const farm = check(await supabase.from('farmers').select('*').eq('profile_id', user.id).maybeSingle())
  if (!farm) throw new Error('No farm profile found for this account.')
  return farm
}
async function myBasketRow() {
  const user = await me()
  return check(await supabase.from('baskets').select('*').eq('household_id', user.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).maybeSingle())
}

export const supabaseAdapter = {
  mode: 'supabase',

  async getCurrentUser() {
    const { data } = await supabase.auth.getSession()
    const user = data?.session?.user
    if (!user) return null
    const profile = check(await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle())
    if (!profile) return null
    const farm = profile.role === 'farmer' ? check(await supabase.from('farmers').select('*').eq('profile_id', user.id).maybeSingle()) : null
    return { ...profile, farm }
  },

  async signIn({ phone, password }) {
    check(await supabase.auth.signInWithPassword({ email: phoneToEmail(phone), password }))
    return this.getCurrentUser()
  },

  async signUp({ full_name, phone, password, role, location, farm_name }) {
    const res = check(await supabase.auth.signUp({
      email: phoneToEmail(phone),
      password,
      options: { data: { full_name, phone: normalisePhone(phone), role, location, farm_name } },
    }))
    if (!res.session) throw new Error('Account created, but Supabase is asking for email confirmation. Turn off "Confirm email" in Supabase Auth settings (see README).')
    return this.getCurrentUser()
  },

  async signOut() {
    await supabase.auth.signOut()
  },

  async updateMyProfile({ full_name, location }) {
    check(await supabase.rpc('update_my_profile', { p_full_name: full_name, p_location: location }))
    return this.getCurrentUser()
  },

  async listHarvests({ category = 'all', search = '', timing = 'all' } = {}) {
    let q = supabase.from('harvests').select(HARVEST_SELECT).eq('status', 'approved').order('harvest_date')
    if (category !== 'all') q = q.eq('category', category)
    if (timing === 'upcoming') q = q.gt('harvest_date', todayISO())
    if (timing === 'harvested') q = q.lte('harvest_date', todayISO())
    const rows = check(await q).map(num)
    const s = search.trim().toLowerCase()
    return s ? rows.filter((h) => `${h.crop_name} ${h.category} ${h.farmer?.farm_name} ${h.farmer?.location}`.toLowerCase().includes(s)) : rows
  },

  async getHarvest(id) {
    return num(check(await supabase.from('harvests').select(HARVEST_SELECT).eq('id', id).maybeSingle()))
  },

  async createReservation({ harvest_id, quantity, fulfilment, fulfilment_detail, note = '' }) {
    const order = check(await supabase.rpc('create_reservation', {
      p_harvest_id: harvest_id, p_quantity: Number(quantity), p_fulfilment: fulfilment, p_detail: fulfilment_detail, p_note: note,
    }))
    return this.getMyOrder(order.id)
  },

  async listMyOrders() {
    const user = await me()
    return check(await supabase.from('orders').select(ORDER_SELECT).eq('household_id', user.id).order('created_at', { ascending: false })).map(mapOrder)
  },

  async getMyOrder(id) {
    const o = check(await supabase.from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle())
    return o ? mapOrder(o) : null
  },

  async cancelOrder(id) {
    check(await supabase.rpc('cancel_order', { p_order_id: id }))
    return this.getMyOrder(id)
  },

  async getMyFarm() {
    return myFarmRow()
  },

  async updateMyFarm({ farm_name, location, bio }) {
    return check(await supabase.rpc('update_my_farm', { p_farm_name: farm_name, p_location: location, p_bio: bio || '' }))
  },

  async listMyHarvests() {
    const farm = await myFarmRow()
    return check(await supabase.from('harvests').select(HARVEST_SELECT).eq('farmer_id', farm.id).order('created_at', { ascending: false })).map(num)
  },

  async saveHarvest(data, id) {
    const fields = {
      crop_name: data.crop_name.trim(), category: data.category, unit: data.unit, unit_size: (data.unit_size || '').trim(),
      quantity_total: Number(data.quantity_total), price_per_unit: Number(data.price_per_unit), harvest_date: data.harvest_date,
      description: (data.description || '').trim(), image_url: data.image_url || '',
    }
    if (id) return num(check(await supabase.from('harvests').update(fields).eq('id', id).select(HARVEST_SELECT).single()))
    const farm = await myFarmRow()
    return num(check(await supabase.from('harvests').insert({ ...fields, farmer_id: farm.id, status: 'pending_review' }).select(HARVEST_SELECT).single()))
  },

  async uploadHarvestImage(file) {
    if (!file?.type?.startsWith('image/')) throw new Error('Choose an image file (JPG or PNG).')
    if (file.size > 5 * 1024 * 1024) throw new Error('Photo is larger than 5 MB. Choose a smaller one.')
    const user = await me()
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, '_')}`
    check(await supabase.storage.from('harvest-images').upload(path, file, { upsert: false }))
    return supabase.storage.from('harvest-images').getPublicUrl(path).data.publicUrl
  },

  async listFarmerOrders() {
    const farm = await myFarmRow()
    return check(await supabase.from('orders').select(ORDER_SELECT).eq('farmer_id', farm.id).order('created_at', { ascending: false })).map(mapOrder)
  },

  async updateOrderStatus(id, status) {
    check(await supabase.rpc('update_order_status', { p_order_id: id, p_status: status }))
    return this.getMyOrder(id)
  },

  async getMyBasket() {
    const b = await myBasketRow()
    if (!b) return null
    const items = check(await supabase.from('basket_items').select('*').eq('basket_id', b.id))
    const contributions = check(await supabase.from('basket_contributions').select('*').eq('basket_id', b.id).order('created_at', { ascending: false }))
    return {
      ...b, target_amount: Number(b.target_amount), funded_amount: Number(b.funded_amount),
      items: items.map((i) => ({ ...i, quantity: Number(i.quantity), unit_price: Number(i.unit_price) })),
      contributions: contributions.map((c) => ({ ...c, amount: Number(c.amount) })),
    }
  },

  async saveBasket({ name, target_amount }) {
    const b = await myBasketRow()
    if (b) check(await supabase.from('baskets').update({ name, target_amount: Number(target_amount) }).eq('id', b.id))
    else {
      const user = await me()
      check(await supabase.from('baskets').insert({ household_id: user.id, name, target_amount: Number(target_amount) }))
    }
    return this.getMyBasket()
  },

  async addBasketItem({ harvest_id = null, name, quantity, unit_price }) {
    const b = await myBasketRow()
    if (!b) throw new Error('Create your food plan first.')
    check(await supabase.from('basket_items').insert({ basket_id: b.id, harvest_id, name, quantity: Number(quantity), unit_price: Number(unit_price) }))
    return this.getMyBasket()
  },

  async removeBasketItem(itemId) {
    check(await supabase.from('basket_items').delete().eq('id', itemId))
    return this.getMyBasket()
  },

  async addContribution({ amount, note = '' }) {
    const b = await myBasketRow()
    if (!b) throw new Error('Create your food plan first.')
    if (!(Number(amount) > 0)) throw new Error('Enter an amount above ₦0.')
    check(await supabase.from('basket_contributions').insert({ basket_id: b.id, amount: Number(amount), note }))
    return this.getMyBasket()
  },

  async getAdminOverview() {
    const [farmers, profiles, harvests, orders] = await Promise.all([
      supabase.from('farmers').select('*'),
      supabase.from('profiles').select('id, role'),
      supabase.from('harvests').select('id, crop_name, unit, quantity_total, status, created_at, farmer_id'),
      supabase.from('orders').select('*'),
    ]).then((r) => r.map(check))
    const farmName = (id) => farmers.find((f) => f.id === id)?.farm_name
    const activity = [
      ...harvests.map((h) => ({ id: `a-${h.id}`, at: h.created_at, text: `${farmName(h.farmer_id)} listed ${h.quantity_total} ${h.unit}s of ${h.crop_name.toLowerCase()}`, tone: h.status === 'pending_review' ? 'gold' : 'green' })),
      ...farmers.filter((f) => f.verification_status === 'pending').map((f) => ({ id: `a-${f.id}`, at: f.created_at, text: `New farmer application: ${f.farm_name}, ${f.location}`, tone: 'gold' })),
      ...orders.map((o) => ({ id: `a-${o.id}`, at: o.updated_at, text: `Order ${o.code} ${o.status}, ₦${Number(o.total_amount).toLocaleString('en-NG')}`, tone: o.status === 'declined' ? 'red' : 'green' })),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)
    return {
      farmers: farmers.length,
      households: profiles.filter((p) => p.role === 'household').length,
      activeListings: harvests.filter((h) => h.status === 'approved').length,
      pendingListings: harvests.filter((h) => h.status === 'pending_review').length,
      pendingFarmers: farmers.filter((f) => f.verification_status === 'pending').length,
      orders: orders.map((o) => ({ ...o, total_amount: Number(o.total_amount) })),
      activity,
    }
  },

  async listFarmersAdmin() {
    const [farmers, profiles, harvests] = await Promise.all([
      supabase.from('farmers').select('*'),
      supabase.from('profiles').select('id, full_name, phone'),
      supabase.from('harvests').select('id, farmer_id'),
    ]).then((r) => r.map(check))
    return farmers.map((f) => {
      const p = profiles.find((x) => x.id === f.profile_id)
      return { ...f, owner_name: p?.full_name, phone: p?.phone, listings: harvests.filter((h) => h.farmer_id === f.id).length }
    }).sort((a, b) => (a.verification_status === 'pending' ? -1 : 1) - (b.verification_status === 'pending' ? -1 : 1))
  },

  async setFarmerVerification(id, status) {
    return check(await supabase.rpc('set_farmer_verification', { p_farmer_id: id, p_status: status }))
  },

  async listHarvestsAdmin() {
    const rank = { pending_review: 0, approved: 1, rejected: 2 }
    return check(await supabase.from('harvests').select(HARVEST_SELECT).order('created_at', { ascending: false })).map(num).sort((a, b) => rank[a.status] - rank[b.status])
  },

  async setHarvestStatus(id, status) {
    return check(await supabase.from('harvests').update({ status }).eq('id', id).select().single())
  },

  async resetDemoData() {
    throw new Error('Reset is only available in local demo mode. Re-run supabase/seed.sql instead.')
  },
}
