export const rupees = (n) => `₹${Number(n ?? 0).toFixed(0)}`;
export const rupees2 = (n) => `₹${Number(n ?? 0).toFixed(2)}`;

export const CUISINES = [
  { label: 'Biryani', emoji: '🍛', q: 'biryani' },
  { label: 'Pizza', emoji: '🍕', q: 'pizza' },
  { label: 'Burger', emoji: '🍔', q: 'burger' },
  { label: 'South Indian', emoji: '🥘', q: 'south' },
  { label: 'Chinese', emoji: '🍜', q: 'chinese' },
  { label: 'North Indian', emoji: '🍲', q: 'north' },
  { label: 'Italian', emoji: '🍝', q: 'italian' },
  { label: 'Desserts', emoji: '🍰', q: 'dessert' },
];

export const STATUS_LABEL = {
  PLACED: 'Placed',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  READY: 'Ready',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export const errMsg = (e) =>
  e?.response?.data?.message || e?.response?.data || e?.message || 'Something went wrong';
