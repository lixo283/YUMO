import { secured } from './http'

export const getOrders = async signal => (await secured('/orders', { signal })).data
export const getCouriers = async signal => (await secured('/admin/couriers', { signal })).data
export const createOrder = body => secured('/orders', { method: 'POST', body })
export const cancelOrder = id => secured(`/orders/${id}/cancel`, { method: 'POST', body: {} })
export const assignCourier = (id, courierId) => secured(`/admin/orders/${id}/assign`, {
  method: 'POST', body: { courier_id: courierId },
})
export const updateStatus = (id, role, status, reason) => secured(`${role === 'admin' ? '/admin' : ''}/orders/${id}/status`, {
  method: 'PATCH', body: { status, cancel_reason: reason },
})
