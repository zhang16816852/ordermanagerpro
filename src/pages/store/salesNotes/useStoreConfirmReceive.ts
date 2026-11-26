import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorMessages';

export function useStoreConfirmReceive(userId: string | undefined, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await (supabase
        .from('sales_notes') as any)
        .update({
          status: 'received',
          received_at: new Date().toISOString(),
          received_by: userId,
        })
        .eq('id', noteId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['store-sales-notes'] });
      toast.success('已確認收貨');
      onSuccess?.();
    },
    onError: (error) => {
      toast.error(`確認收貨失敗：${getErrorMessage(error)}`);
    },
  });
}