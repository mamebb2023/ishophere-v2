import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { getErrorMessage } from "@/lib/format";
import { successFeedback } from "@/lib/native";
import { setPendingCartAction } from "@/lib/pendingCart";

export function useAddToCart() {
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    async (itemId: string, itemName: string, quantity: number) => {
      if (!user) {
        setPendingCartAction(itemId, quantity);
        toast.info("Sign in to add items to your cart");
        const next = `${location.pathname}${location.search}`;
        navigate(`/auth?next=${encodeURIComponent(next)}`);
        return;
      }

      try {
        await add(itemId, quantity);
        void successFeedback();
        toast.success(`Added ${quantity} × ${itemName} to cart`);
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
    [user, add, navigate, location],
  );
}
