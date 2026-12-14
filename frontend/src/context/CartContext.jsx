import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AuthContext } from './AuthContext';
import * as apiFns from '../api/endpoints';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

const EMPTY = { items: [], itemCount: 0, subtotal: 0, deliveryFee: 0, taxes: 0, total: 0, restaurantId: null, restaurantName: null };

export const CartProvider = ({ children }) => {
  const { user, role } = useContext(AuthContext);
  const [cart, setCart] = useState(EMPTY);

  const refresh = useCallback(async () => {
    if (!user || role !== 'CUSTOMER') { setCart(EMPTY); return; }
    try {
      const data = await apiFns.getCart();
      setCart(data);
    } catch {
      setCart(EMPTY);
    }
  }, [user, role]);

  useEffect(() => { refresh(); }, [refresh]);

  const add = async (menuItemId, quantity = 1) => {
    const data = await apiFns.addToCart(menuItemId, quantity);
    setCart(data);
    return data;
  };
  const updateQty = async (id, quantity) => {
    const data = await apiFns.updateCartItem(id, quantity);
    setCart(data);
    return data;
  };
  const remove = async (id) => {
    const data = await apiFns.removeCartItem(id);
    setCart(data);
    return data;
  };
  const clear = async () => {
    const data = await apiFns.clearCart();
    setCart(data);
    return data;
  };

  return (
    <CartContext.Provider value={{ cart, refresh, add, updateQty, remove, clear, setCart }}>
      {children}
    </CartContext.Provider>
  );
};
