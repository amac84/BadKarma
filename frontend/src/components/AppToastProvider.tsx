import { createContext, type ReactNode, useContext, useMemo } from 'react';
import {
  Toast,
  ToastBody,
  ToastTitle,
  Toaster,
  useId,
  useToastController,
} from '@fluentui/react-components';

type ToastIntent = 'success' | 'error' | 'info' | 'warning';
type Notify = (title: string, body?: string, intent?: ToastIntent) => void;

const ToastContext = createContext<Notify>(() => undefined);

function ToastBridge({ children, toasterId }: { children: ReactNode; toasterId: string }) {
  const { dispatchToast } = useToastController(toasterId);
  const notify = useMemo<Notify>(
    () => (title, body, intent = 'info') => {
      dispatchToast(
        <Toast>
          <ToastTitle>{title}</ToastTitle>
          {body && <ToastBody>{body}</ToastBody>}
        </Toast>,
        { intent, timeout: 5000 },
      );
    },
    [dispatchToast],
  );
  return <ToastContext.Provider value={notify}>{children}</ToastContext.Provider>;
}

export function AppToastProvider({ children }: { children: ReactNode }) {
  const toasterId = useId('app-toaster');
  return (
    <>
      <Toaster toasterId={toasterId} position="top-end" />
      <ToastBridge toasterId={toasterId}>{children}</ToastBridge>
    </>
  );
}

export const useAppToast = () => useContext(ToastContext);
