import { create } from 'zustand';

const useCartStore = create((set) => ({
  itemCount: 0,
  setItemCount: (count) => set({ itemCount: count }),
}));

export default useCartStore;
